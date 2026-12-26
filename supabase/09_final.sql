-- =====================================================================
-- VILA DE NATAL · 09 · ajustes para o dia da festa
-- Rode depois de todos os outros. Pode rodar de novo sem perder dados.
-- (Se um dia rodar o 03, o 04 ou o 06 de novo, rode este em seguida.)
--
--   1. a noite ganha a etapa "creditos", entre a premiação e a festa
--   2. o tabuleiro paga moedas para as lojas da vila
--   3. no tabuleiro, as primeiras rodadas podem ser uma pessoa por vez
-- =====================================================================

-- ---------- 1. Os créditos ----------
alter table public.noite drop constraint if exists noite_etapa_check;
alter table public.noite add constraint noite_etapa_check
  check (etapa in ('chegada','sorteio','embrulho','abertura','premiacao','creditos','festa'));

-- Quem venceu cada categoria, para passar nos créditos. Fica separado do retrato
-- da noite, e só responde na hora deles e com TODAS as categorias já reveladas:
-- pular para os créditos por engano não entrega ninguém.
create or replace function public.creditos_da_noite(p_token uuid)
returns jsonb
language sql stable security definer set search_path = ''
as $$
  select case when n.teste then (select coalesce(jsonb_agg(jsonb_build_object('categoria', categoria, 'nomes', '["Vencedor de teste"]'::jsonb) order by ordem), '[]') from public.premios)
              when n.premio_revelado and n.premio_ordem = (select max(ordem) from public.premios)
              then (select coalesce(jsonb_agg(jsonb_build_object('categoria', categoria, 'nomes', vencedores) order by ordem), '[]') from public.premios)
              else '[]'::jsonb end
  from public.noite n where n.id = 1 and n.etapa = 'creditos' and public._quem(p_token) is not null;
$$;

-- ---------- 2. Moedas para quem jogou o tabuleiro ----------
-- Cada partida terminada paga uma vez. "n" é o número da partida.
create table if not exists public.bonus (
  participante_id int not null references public.participantes(id) on delete cascade,
  n               int not null,
  moedas          int not null check (moedas > 0),
  primary key (participante_id, n)
);
alter table public.bonus enable row level security;
revoke all on public.bonus from anon, authenticated;

alter table public.tabuleiro add column if not exists pago int not null default 0; -- a última partida que já pagou

-- Igual à do 04, mais o que veio do tabuleiro.
create or replace function public._saldo(p_id int)
returns int language sql stable security definer set search_path = ''
as $$
  select coalesce((select sum(case when moeda between 41 and 45 or moeda > 75 then 5 else 1 end) from public.coletas where participante_id = p_id), 0)::int
       + coalesce((select sum(moedas) from public.bonus where participante_id = p_id), 0)::int
       - coalesce((select sum(preco) from public.compras where participante_id = p_id), 0)::int;
$$;

-- p_lugares: { "id": lugar }. Os navegadores sabem a classificação; quanto vale
-- cada lugar quem diz é o banco. Empatou, os dois recebem o mesmo.
create or replace function public.tabuleiro_premiar(p_token uuid, p_n int, p_lugares jsonb)
returns boolean
language plpgsql security definer set search_path = ''
as $$
declare v_eu int := public._quem(p_token); t public.tabuleiro;
begin
  select * into t from public.tabuleiro where id = 1 for update; -- fila: se doze avisarem juntos, só o primeiro paga
  if v_eu is null or t.n <> p_n or t.fase <> 'final' or t.pago = t.n or not v_eu = any(t.jogam) then return false; end if;
  if jsonb_typeof(p_lugares) is distinct from 'object' or not exists (select 1 from jsonb_each_text(p_lugares) where value = '1') then return false; end if;
  insert into public.bonus (participante_id, n, moedas)
    select x, t.n, case p_lugares->>x::text when '1' then 150 when '2' then 100 when '3' then 75 else 50 end from unnest(t.jogam) x
    on conflict do nothing;
  update public.tabuleiro set pago = n where id = 1;
  return true;
end $$;

-- Igual à do 04, mas apaga também o que veio do tabuleiro.
create or replace function public.zerar_loja()
returns text
language plpgsql security definer set search_path = ''
as $$
begin
  delete from public.compras where true;
  delete from public.coletas where true;
  delete from public.bonus where true;
  delete from public.casas where true;
  -- quem vestia uma peça comprada fica sem ela
  update public.participantes p set avatar = p.avatar || (
    select jsonb_object_agg(a.key, case a.key when 'madeira' then 'carvalho' else 'nenhum' end) from jsonb_each_text(p.avatar) a join public.itens i on i.id = a.key || '-' || a.value)
  where jsonb_typeof(p.avatar) = 'object'
    and exists (select 1 from jsonb_each_text(p.avatar) a join public.itens i on i.id = a.key || '-' || a.value);
  return 'Loja zerada: todos voltam a ter 0 moedas.';
end $$;

-- ---------- 3. Uma pessoa por vez ----------
-- "turnos" = até que rodada se joga em fila. 1 = só a saída da largada.
-- A vez é de quem vem primeiro em "jogam" e ainda não jogou. Quem passa do tempo
-- vai para "pulados": a fila anda, e o boneco dessa pessoa sai no fim da rodada.
alter table public.tabuleiro add column if not exists turnos int not null default 0;
alter table public.tabuleiro add column if not exists vez_desde timestamptz not null default now();
alter table public.tabuleiro add column if not exists pulados int[] not null default '{}';

create or replace function public._tabuleiro_vez(t public.tabuleiro)
returns int language sql immutable set search_path = ''
as $$
  select x from unnest(t.jogam) with ordinality u(x, i)
  where t.fase = 'dado' and t.rodada <= t.turnos and not x = any(t.ausentes) and not x = any(t.pulados) and not t.jogaram ? x::text
  order by i limit 1;
$$;

-- Todos os esperados já jogaram? Se todos sumiram, um só não encerra a rodada.
create or replace function public._tabuleiro_fechou(t public.tabuleiro)
returns boolean language sql immutable set search_path = ''
as $$
  select exists (select 1 from unnest(t.jogam) x where not x = any(t.ausentes))
     and not exists (select 1 from unnest(t.jogam) x where not x = any(t.ausentes) and not x = any(t.pulados) and not t.jogaram ? x::text);
$$;

-- Passa a vez de quem demorou.
create or replace function public._tabuleiro_pular_vez()
returns void
language plpgsql security definer set search_path = ''
as $$
declare t public.tabuleiro;
begin
  select * into t from public.tabuleiro where id = 1;
  update public.tabuleiro set pulados = pulados || public._tabuleiro_vez(t), vez_desde = clock_timestamp() where id = 1 returning * into t;
  if public._tabuleiro_fechou(t) then perform public._tabuleiro_etapa('andar'); end if;
end $$;

create or replace function public._tabuleiro_dado(p_rodada int)
returns void
language plpgsql security definer set search_path = ''
as $$
begin
  -- a primeira rodada usa a semente do convite: o Armando já aparece na casa certa
  update public.tabuleiro set rodada = p_rodada, semente = case when p_rodada = 1 then semente else floor(random() * 1000000000)::int end, jogaram = '{}', pulados = '{}', vez_desde = clock_timestamp() where id = 1;
  perform public._tabuleiro_etapa('dado');
end $$;

-- As quatro abaixo são as do 06, com a fila e o pagamento.
create or replace function public.tabuleiro_estado(p_token uuid)
returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare v_eu int := public._quem(p_token); t public.tabuleiro;
begin
  if v_eu is null then return null; end if;
  select * into t from public.tabuleiro where id = 1;
  return jsonb_build_object(
    'n', t.n, 'passo', t.passo, 'fase', t.fase, 'rodada', t.rodada, 'rodadas', t.rodadas, 'semente', t.semente,
    'agora', floor(extract(epoch from clock_timestamp()) * 1000), 'desde', floor(extract(epoch from t.desde) * 1000),
    'organizador', (select organizador from public.participantes where id = v_eu),
    'jogam', (select coalesce(jsonb_agg(jsonb_build_object('id', p.id, 'nome', p.nome, 'avatar', p.avatar, 'pronto', p.id = any(t.prontos)) order by p.id), '[]')
              from public.participantes p where p.id = any(t.jogam)),
    'ordem', to_jsonb(t.jogam), 'chegando', v_eu = any(t.chegando), 'jogaram', t.jogaram, 'ausentes', to_jsonb(t.ausentes), 'estado', t.estado, 'jogo_n', t.jogo_n,
    'turnos', t.turnos, 'pulados', to_jsonb(t.pulados), 'vez_desde', floor(extract(epoch from t.vez_desde) * 1000), 'pago', t.pago = t.n,
    'jogo_fase', (select case when j.n = t.jogo_n then j.fase else 'nada' end from public.jogo j where j.id = 1),
    'ganhos', (select coalesce(jsonb_object_agg(r.participante_id::text, r.biscoitos), '{}') from public.jogo_resultados r where t.jogo_n > 0 and r.n = t.jogo_n and r.biscoitos > 0)
  );
end $$;

create or replace function public.tabuleiro_jogar(p_token uuid, p_n int, p_rodada int, p_rumo text)
returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare v_eu int := public._quem(p_token); t public.tabuleiro;
begin
  if v_eu is null then return jsonb_build_object('ok', false); end if;
  select * into t from public.tabuleiro where id = 1 for update;
  if t.n <> p_n or t.fase <> 'dado' or t.rodada <> p_rodada or not v_eu = any(t.jogam) then return jsonb_build_object('ok', false); end if;
  if public._tabuleiro_vez(t) <> v_eu and not t.jogaram ? v_eu::text and not v_eu = any(t.ausentes) and not v_eu = any(t.pulados) then
    return jsonb_build_object('ok', false, 'erro', 'vez');
  end if;
  if not t.jogaram ? v_eu::text then
    update public.tabuleiro set jogaram = jogaram || jsonb_build_object(v_eu::text, coalesce(substring(p_rumo from '^[0-9]{1,24}$'), '')),
      vez_desde = case when public._tabuleiro_vez(t) = v_eu then clock_timestamp() else vez_desde end where id = 1 returning * into t;
  end if;
  if public._tabuleiro_fechou(t) then perform public._tabuleiro_etapa('andar'); return jsonb_build_object('ok', true, 'mudou', true); end if;
  return jsonb_build_object('ok', true, 'mudou', false);
end $$;

-- Na fila, são 35 s para cada um. Sem fila, 45 s para todos.
create or replace function public.tabuleiro_conferir(p_token uuid)
returns boolean
language plpgsql security definer set search_path = ''
as $$
declare t public.tabuleiro; j public.jogo; v_passou interval;
begin
  if public._quem(p_token) is null then return false; end if;
  select * into t from public.tabuleiro where id = 1 for update;
  v_passou := clock_timestamp() - t.desde;
  if public._tabuleiro_vez(t) is not null then
    if clock_timestamp() - t.vez_desde > interval '35 seconds' then perform public._tabuleiro_pular_vez(); return true; end if;
    return false;
  end if;
  if t.fase = 'dado' and v_passou > interval '45 seconds' then perform public._tabuleiro_etapa('andar'); return true; end if;
  if t.fase <> 'jogo' then return false; end if;
  select * into j from public.jogo where id = 1 for update;
  if j.n <> t.jogo_n or j.fase <> 'regras' then return false; end if;
  if v_passou > interval '40 seconds' and cardinality(j.prontos) > 0 then
    update public.jogo set jogam = prontos, fase = 'jogando', comeca_em = clock_timestamp() + interval '5 seconds' where id = 1; return true;
  elsif v_passou > interval '90 seconds' then update public.jogo set fase = 'nada' where id = 1; return true; end if;
  return false;
end $$;

create or replace function public.tabuleiro_acao(p_token uuid, p_acao text, p_dados jsonb default '{}')
returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare t public.tabuleiro; j public.jogo;
begin
  if not public._organizador(p_token) then return jsonb_build_object('ok', false, 'erro', 'Só organizadores'); end if;
  select * into t from public.tabuleiro where id = 1 for update;
  select * into j from public.jogo where id = 1 for update;
  case p_acao
  when 'abrir' then
    if t.fase not in ('nada', 'final') then raise exception 'O tabuleiro já está aberto.'; end if;
    if j.fase not in ('nada', 'placar') then raise exception 'Há um minijogo aberto. Encerre ele antes.'; end if;
    update public.jogo set fase = 'nada' where id = 1;
    update public.tabuleiro set n = n + 1, rodada = 0, semente = floor(random() * 1000000000)::int, rodadas = least(greatest(coalesce((p_dados->>'rodadas')::int, 6), 1), 12), estado = '{}', jogaram = '{}', jogo_n = 0,
      turnos = least(greatest(coalesce((p_dados->>'turnos')::int, 0), 0), 12), pulados = '{}',
      prontos = '{}', chegando = '{}', faltaram = '{}', ausentes = '{}',
      jogam = array(select p.id from public.participantes p where not p.teste and p.id in (select value::int from jsonb_array_elements_text(p_dados->'ids')) order by random()) where id = 1; -- a fila é sorteada
    perform public._tabuleiro_etapa('convite');
  when 'comecar' then
    if t.fase <> 'convite' then raise exception 'O tabuleiro já começou'; end if;
    if cardinality(t.prontos) = 0 then raise exception 'Ninguém está pronto ainda'; end if;
    update public.tabuleiro set jogam = prontos where id = 1; perform public._tabuleiro_dado(1);
  when 'pular' then -- não espera mais ninguém nesta etapa (na fila: só passa a vez)
    if public._tabuleiro_vez(t) is not null then perform public._tabuleiro_pular_vez();
    elsif t.fase = 'dado' then perform public._tabuleiro_etapa('andar');
    elsif t.fase = 'jogo' and j.n = t.jogo_n and j.fase = 'regras' and cardinality(j.prontos) > 0 then
      update public.jogo set jogam = prontos, fase = 'jogando', comeca_em = clock_timestamp() + interval '5 seconds' where id = 1;
    elsif t.fase = 'jogo' and j.n = t.jogo_n and j.fase <> 'placar' then
      delete from public.jogo_resultados where n = j.n; update public.jogo set fase = 'nada' where id = 1;
    else raise exception 'Não há ninguém para esperar agora'; end if;
  when 'encerrar' then
    if t.fase = 'jogo' and j.n = t.jogo_n then
      if j.fase <> 'placar' then delete from public.jogo_resultados where n = j.n; end if;
      update public.jogo set fase = 'nada' where id = 1;
    end if;
    perform public._tabuleiro_etapa('nada');
  else raise exception 'Ação desconhecida';
  end case;
  return jsonb_build_object('ok', true);
exception when raise_exception then return jsonb_build_object('ok', false, 'erro', sqlerrm);
end $$;

-- ---------- Permissões ----------
revoke execute on function public.creditos_da_noite(uuid), public._saldo(int), public.zerar_loja(), public.tabuleiro_premiar(uuid, int, jsonb),
  public._tabuleiro_vez(public.tabuleiro), public._tabuleiro_fechou(public.tabuleiro), public._tabuleiro_pular_vez(), public._tabuleiro_dado(int),
  public.tabuleiro_estado(uuid), public.tabuleiro_jogar(uuid, int, int, text), public.tabuleiro_conferir(uuid), public.tabuleiro_acao(uuid, text, jsonb)
from public, anon, authenticated;
grant execute on function public.creditos_da_noite(uuid), public.tabuleiro_premiar(uuid, int, jsonb),
  public.tabuleiro_estado(uuid), public.tabuleiro_jogar(uuid, int, int, text), public.tabuleiro_conferir(uuid), public.tabuleiro_acao(uuid, text, jsonb)
to anon, authenticated;
