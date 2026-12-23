-- =====================================================================
-- VILA DE NATAL · 04 · moedas e lojas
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
  ('amor', 6), ('chorar', 6), ('cambalhota', 8), ('cochilar', 5),
  -- poses da Dona Cômoda (ver js/poses.js)
  ('pose-t', 4), ('pose-ninja', 6), ('pose-apontar', 8), ('pose-dramatica', 8), ('pose-envergar', 8),
  ('pose-voar', 10), ('pose-pouso', 10), ('pose-teia', 10), ('pose-energia', 12), ('pose-poder', 12),
  -- adereços do Seu Cabideiro. O id é "parte-valor", igual ao avatar: assim o
  -- salvar_avatar (lá embaixo) sabe conferir se a peça foi mesmo comprada.
  ('gorro-aureola', 6), ('gorro-unicornio', 8), ('gorro-pirata', 8),
  ('gorro-mago', 10), ('gorro-pinheirinho', 10), ('gorro-astronauta', 14),
  ('acessorio-perolas', 6), ('acessorio-monoculo', 6), ('acessorio-faixa', 8),
  ('acessorio-capa', 12), ('acessorio-asas', 14),
  -- segunda leva
  ('madeira-metal', 14), ('madeira-gelo', 16), ('madeira-fogo', 20), ('madeira-terra', 14),
  ('gorro-capitao', 8), ('gorro-quepe', 10), ('gorro-pinguim', 8), ('gorro-embrulho', 6),
  ('gorro-iglu', 10), ('gorro-seta', 10), ('acessorio-torcida', 8), ('acessorio-relogio', 12),
  ('acessorio-esqui', 8), ('acessorio-bolas', 6), ('acessorio-mascara', 14), ('acessorio-meia', 6),
  ('gorro-boina', 8), ('acessorio-coracao', 8), ('acessorio-galante', 10),
  ('gorro-roqueiro', 10), ('gorro-doutora', 8), ('acessorio-granada', 12), ('acessorio-manopla', 16),
  -- roupas (ver js/roupas.js)
  ('roupa-paleto', 10), ('roupa-couro', 10), ('roupa-noel', 12), ('roupa-vestido', 10), ('roupa-jaleco', 8),
  ('roupa-camisa10', 8), ('roupa-quimono', 12), ('roupa-nuvens', 14), ('roupa-colegial', 14), ('roupa-heroi', 12),
  -- coisas para casa, da Tia Poltrona (também "parte-valor"; ver js/decoracao.js)
  ('parede-noite', 8), ('parede-bengala', 6), ('parede-floral', 8), ('piso-xadrez', 8),
  ('piso-carpete', 6), ('piso-gelo', 10), ('tapete-estrela', 6), ('tapete-biscoito', 8),
  ('tapete-persa', 8), ('sofa-florido', 10), ('sofa-balanco', 8), ('sofa-pufes', 6),
  ('canto-piano', 14), ('canto-aquario', 10), ('canto-fliperama', 14), ('quadro-retrato', 6),
  ('quadro-cuco', 8), ('luz-pisca', 6), ('luz-globo', 14),
  -- a ala geek da Tia Poltrona (ver js/geek.js)
  ('parede-quadrinho', 8), ('parede-codigo', 8), ('parede-blocos', 10),
  ('piso-tatame', 6), ('piso-grama', 8), ('piso-nave', 10),
  ('tapete-controle', 8), ('tapete-radar', 8), ('tapete-circulo', 10),
  ('sofa-kotatsu', 10), ('sofa-gamer', 12), ('sofa-trono', 14),
  ('canto-espadao', 10), ('canto-estante', 12), ('canto-setup', 14), ('canto-portal', 16),
  ('quadro-procurado', 6), ('quadro-vidas', 6), ('quadro-katanas', 8),
  ('luz-lanternas', 8), ('luz-neon', 10), ('luz-esferas', 14)
on conflict (id) do update set preco = excluded.preco;

-- Cada moeda do mapa tem um número. A chave dupla (pessoa, moeda) é o que
-- impede pegar a mesma moeda duas vezes.
create table if not exists public.coletas (
  participante_id int not null references public.participantes(id) on delete cascade,
  moeda           int not null,
  primary key (participante_id, moeda)
);

-- O mapa tem 80 moedas. (Refeito a cada vez, para bancos criados quando eram 45.)
alter table public.coletas drop constraint if exists coletas_moeda_check;
alter table public.coletas add constraint coletas_moeda_check check (moeda between 1 and 80);

-- "preco" é copiado na hora da compra: mudar a tabela de preços depois não
-- mexe no saldo de quem já comprou.
create table if not exists public.compras (
  participante_id int not null references public.participantes(id) on delete cascade,
  item            text not null references public.itens(id),
  preco           int not null,
  primary key (participante_id, item)
);

-- O paletó era acessório e virou roupa: quem já tinha comprado continua com ele.
insert into public.compras (participante_id, item, preco)
  select participante_id, 'roupa-paleto', preco from public.compras where item = 'acessorio-paleto' on conflict do nothing;
delete from public.compras where item = 'acessorio-paleto';
delete from public.itens   where id   = 'acessorio-paleto';
update public.participantes set avatar = avatar || '{"acessorio": "nenhum", "roupa": "paleto"}'
where avatar ->> 'acessorio' = 'paleto';

-- A decoração da casa de cada um: { "piso": "gelo", "tapete": "estrela", ... }
create table if not exists public.casas (
  participante_id int primary key references public.participantes(id) on delete cascade,
  decoracao       jsonb not null
);

alter table public.casas   enable row level security;
alter table public.itens   enable row level security;
alter table public.coletas enable row level security;
alter table public.compras enable row level security;
revoke all on public.itens, public.coletas, public.compras, public.casas from anon, authenticated;

-- As estrelas escondidas (41 a 45 e 76 a 80) valem 5. As outras valem 1.
create or replace function public._saldo(p_id int)
returns int language sql stable security definer set search_path = ''
as $$
  select coalesce((select sum(case when moeda between 41 and 45 or moeda > 75 then 5 else 1 end) from public.coletas where participante_id = p_id), 0)::int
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
  if p_moeda is null or p_moeda not between 1 and 80 then return jsonb_build_object('ok', false, 'erro', 'moeda'); end if;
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

-- Mesma função do 01, agora conferindo se as peças à venda foram compradas.
-- (Se um dia rodar o 01 de novo, rode este em seguida.)
create or replace function public.salvar_avatar(p_token uuid, p_avatar jsonb)
returns boolean
language plpgsql security definer set search_path = ''
as $$
declare v_eu int := public._quem(p_token);
begin
  if v_eu is null or p_avatar is null or jsonb_typeof(p_avatar) <> 'object' or length(p_avatar::text) > 500 then
    return false;
  end if;
  if exists (
    select 1 from jsonb_each_text(p_avatar) a
    join public.itens i on i.id = a.key || '-' || a.value
    where not exists (select 1 from public.compras c where c.participante_id = v_eu and c.item = i.id)
  ) then return false; end if;
  update public.participantes set avatar = p_avatar where id = v_eu;
  return found;
end $$;

-- Guarda a decoração, conferindo se cada peça à venda foi mesmo comprada.
create or replace function public.salvar_casa(p_token uuid, p_decoracao jsonb)
returns boolean
language plpgsql security definer set search_path = ''
as $$
declare v_eu int := public._quem(p_token);
begin
  if v_eu is null or p_decoracao is null or jsonb_typeof(p_decoracao) <> 'object' or length(p_decoracao::text) > 500 then
    return false;
  end if;
  if exists (
    select 1 from jsonb_each_text(p_decoracao) d
    join public.itens i on i.id = d.key || '-' || d.value
    where not exists (select 1 from public.compras c where c.participante_id = v_eu and c.item = i.id)
  ) then return false; end if;
  insert into public.casas (participante_id, decoracao) values (v_eu, p_decoracao)
  on conflict (participante_id) do update set decoracao = excluded.decoracao;
  return true;
end $$;

-- As casas de todo mundo de uma vez: { "1": {...}, "7": {...} }. Assim, entrar
-- na casa de alguém não precisa esperar o banco.
create or replace function public.casas_decoradas(p_token uuid)
returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
begin
  if public._quem(p_token) is null then return null; end if;
  return (select coalesce(jsonb_object_agg(participante_id, decoracao), '{}'::jsonb) from public.casas);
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
  delete from public.casas where true;
  -- quem vestia uma peça comprada fica sem ela
  update public.participantes p set avatar = p.avatar || (
    select jsonb_object_agg(a.key, case a.key when 'madeira' then 'carvalho' else 'nenhum' end) from jsonb_each_text(p.avatar) a join public.itens i on i.id = a.key || '-' || a.value)
  where jsonb_typeof(p.avatar) = 'object'
    and exists (select 1 from jsonb_each_text(p.avatar) a join public.itens i on i.id = a.key || '-' || a.value);
  return 'Loja zerada: todos voltam a ter 0 moedas.';
end $$;

revoke execute on function
  public._saldo(int), public.minha_carteira(uuid), public.pegar_moeda(uuid, int),
  public.comprar(uuid, text), public.salvar_casa(uuid, jsonb), public.casas_decoradas(uuid), public.zerar_loja()
from public, anon, authenticated;
grant execute on function
  public.minha_carteira(uuid), public.pegar_moeda(uuid, int), public.comprar(uuid, text),
  public.salvar_casa(uuid, jsonb), public.casas_decoradas(uuid)
to anon, authenticated;
