-- =====================================================================
-- VILA DE NATAL · 04 · moedas e loja
-- Rode depois do 02. Pode rodar de novo sem perder dados.
--
-- O saldo NÃO é guardado: é sempre "o que a pessoa achou" menos "o que ela
-- gastou". Sem um número de saldo salvo, não há o que adulterar nem o que
-- ficar errado se a conexão cair no meio de uma compra.
-- =====================================================================

-- Preços. O site mostra, mas quem decide é o banco.
create table if not exists public.itens (
  id     text primary key,
  preco  int not null check (preco > 0)
);
insert into public.itens (id, preco) values
  ('confete', 8), ('corneta', 10), ('mao', 12),
  ('amor', 6), ('chorar', 6), ('cambalhota', 8), ('cochilar', 5)
on conflict (id) do update set preco = excluded.preco;

-- Cada moeda do mapa tem um número. A chave dupla (pessoa, moeda) é o que
-- impede pegar a mesma moeda duas vezes.
create table if not exists public.coletas (
  participante_id int not null references public.participantes(id) on delete cascade,
  moeda           int not null check (moeda between 1 and 45),
  primary key (participante_id, moeda)
);

-- "preco" é copiado na hora da compra: mudar a tabela de preços depois não
-- mexe no saldo de quem já comprou.
create table if not exists public.compras (
  participante_id int not null references public.participantes(id) on delete cascade,
  item            text not null references public.itens(id),
  preco           int not null,
  primary key (participante_id, item)
);

alter table public.itens   enable row level security;
alter table public.coletas enable row level security;
alter table public.compras enable row level security;
revoke all on public.itens, public.coletas, public.compras from anon, authenticated;

-- As moedas 1 a 40 valem 1. As 41 a 45 são as estrelas escondidas e valem 5.
create or replace function public._saldo(p_id int)
returns int language sql stable security definer set search_path = ''
as $$
  select coalesce((select sum(case when moeda > 40 then 5 else 1 end) from public.coletas where participante_id = p_id), 0)::int
       - coalesce((select sum(preco) from public.compras where participante_id = p_id), 0)::int;
$$;

create or replace function public.minha_carteira(p_token uuid)
returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare v_eu int := public._quem(p_token);
begin
  if v_eu is null then return jsonb_build_object('ok', false, 'erro', 'sessao'); end if;
  return jsonb_build_object('ok', true, 'saldo', public._saldo(v_eu),
    'moedas', (select coalesce(jsonb_agg(moeda), '[]'::jsonb) from public.coletas where participante_id = v_eu),
    'itens',  (select coalesce(jsonb_agg(item), '[]'::jsonb) from public.compras where participante_id = v_eu),
    'precos', (select jsonb_object_agg(id, preco) from public.itens));
end $$;

create or replace function public.pegar_moeda(p_token uuid, p_moeda int)
returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare v_eu int := public._quem(p_token);
begin
  if v_eu is null then return jsonb_build_object('ok', false, 'erro', 'sessao'); end if;
  if p_moeda is null or p_moeda not between 1 and 45 then return jsonb_build_object('ok', false, 'erro', 'moeda'); end if;
  insert into public.coletas (participante_id, moeda) values (v_eu, p_moeda) on conflict do nothing;
  return jsonb_build_object('ok', true, 'saldo', public._saldo(v_eu));
end $$;

create or replace function public.comprar(p_token uuid, p_item text)
returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare v_eu int := public._quem(p_token); v_preco int;
begin
  if v_eu is null then return jsonb_build_object('ok', false, 'erro', 'sessao'); end if;
  -- "for update" põe duas compras simultâneas da mesma pessoa em fila: sem
  -- isso, dois cliques rápidos poderiam gastar o mesmo dinheiro duas vezes
  perform 1 from public.participantes where id = v_eu for update;
  select preco into v_preco from public.itens where id = p_item;
  if v_preco is null then return jsonb_build_object('ok', false, 'erro', 'item'); end if;
  if exists (select 1 from public.compras where participante_id = v_eu and item = p_item) then
    return jsonb_build_object('ok', true, 'saldo', public._saldo(v_eu)); -- já era dele: não cobra outra vez
  end if;
  if public._saldo(v_eu) < v_preco then return jsonb_build_object('ok', false, 'erro', 'saldo'); end if;
  insert into public.compras (participante_id, item, preco) values (v_eu, p_item, v_preco);
  return jsonb_build_object('ok', true, 'saldo', public._saldo(v_eu));
end $$;

-- Só organizador, no SQL Editor. Apaga moedas e compras de TODO MUNDO: serve
-- para limpar os testes antes da festa.
create or replace function public.zerar_loja()
returns text
language plpgsql security definer set search_path = ''
as $$
begin
  delete from public.compras where true;
  delete from public.coletas where true;
  return 'Loja zerada: todos voltam a ter 0 moedas.';
end $$;

revoke execute on function
  public._saldo(int), public.minha_carteira(uuid), public.pegar_moeda(uuid, int),
  public.comprar(uuid, text), public.zerar_loja()
from public, anon, authenticated;
grant execute on function
  public.minha_carteira(uuid), public.pegar_moeda(uuid, int), public.comprar(uuid, text)
to anon, authenticated;
