-- =====================================================================
-- VILA DE NATAL · 06 · tabuleiro
-- Rode depois do 05. Pode rodar de novo sem perder dados.
--
-- A partida é UMA linha na tabela "tabuleiro". O banco não conhece as regras
-- (casas, estrelas, Mamulengo): elas estão em js/trilha.js. Aqui fica só o que
-- precisa ser igual para todos: a etapa, a semente da rodada, quem já jogou o
-- dado e o placar.
--
--   nada -> convite -> dado -> andar -> jogo -> dado -> ... -> final -> nada
--
-- Quem faz a conta da rodada são os navegadores, e todos chegam ao mesmo
-- resultado. O primeiro que entrega vale: "passo" sobe a cada mudança, e quem
-- chega com um passo velho é ignorado. Assim, doze entregas viram uma só.
-- =====================================================================

create table if not exists public.tabuleiro (
  id       int primary key default 1 check (id = 1),
  n        int not null default 0,            -- número da partida
  passo    int not null default 0,            -- sobe a cada mudança de etapa
  fase     text not null default 'nada' check (fase in ('nada','convite','dado','andar','jogo','final')),
  rodada   int not null default 0,
  rodadas  int not null default 6,
  semente  int not null default 0,            -- nova a cada rodada: ninguém espia o dado seguinte
  desde    timestamptz not null default now(),-- quando esta etapa começou
  jogam    int[] not null default '{}',       -- em ordem de chegada: ela decide a porta de cada um
  prontos  int[] not null default '{}',
  chegando int[] not null default '{}',       -- chegaram no meio; entram na próxima rodada
  jogaram  jsonb not null default '{}',       -- { id: as escolhas da jogada }
  faltaram int[] not null default '{}',       -- não jogaram a rodada passada
  ausentes int[] not null default '{}',       -- faltaram duas seguidas: ninguém espera por eles
  estado   jsonb not null default '{}',       -- posições, biscoitos e estrelas
  jogo_n   int not null default 0             -- o minijogo desta rodada (public.jogo.n)
);
insert into public.tabuleiro (id) values (1) on conflict do nothing;
alter table public.tabuleiro enable row level security;
revoke all on public.tabuleiro from anon, authenticated;

-- ---------- O retrato da partida ----------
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
    'jogo_fase', (select case when j.n = t.jogo_n then j.fase else 'nada' end from public.jogo j where j.id = 1),
    'ganhos', (select coalesce(jsonb_object_agg(r.participante_id::text, r.biscoitos), '{}') from public.jogo_resultados r where t.jogo_n > 0 and r.n = t.jogo_n and r.biscoitos > 0)
  );
end $$;

-- Começa uma etapa nova. Toda mudança de fase passa por aqui.
create or replace function public._tabuleiro_etapa(p_fase text)
returns void
language sql security definer set search_path = ''
as $$ update public.tabuleiro set fase = p_fase, passo = passo + 1, desde = clock_timestamp() where id = 1; $$;

create or replace function public._tabuleiro_dado(p_rodada int)
returns void
language plpgsql security definer set search_path = ''
as $$
begin
  update public.tabuleiro set rodada = p_rodada, semente = floor(random() * 1000000000)::int, jogaram = '{}' where id = 1;
  perform public._tabuleiro_etapa('dado');
end $$;

-- "Estou pronto", ou "cheguei agora e quero entrar".
create or replace function public.tabuleiro_entrar(p_token uuid, p_n int)
returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare v_eu int := public._quem(p_token); t public.tabuleiro;
begin
  if v_eu is null then return jsonb_build_object('ok', false); end if;
  select * into t from public.tabuleiro where id = 1 for update;
  if t.n <> p_n or t.fase in ('nada', 'final') then return jsonb_build_object('ok', false); end if;
  if t.fase = 'convite' then
    update public.tabuleiro set jogam = case when v_eu = any(jogam) then jogam else jogam || v_eu end,
      prontos = case when v_eu = any(prontos) then prontos else prontos || v_eu end where id = 1 returning * into t;
    if t.jogam <@ t.prontos then perform public._tabuleiro_dado(1); return jsonb_build_object('ok', true, 'mudou', true); end if;
  elsif not v_eu = any(t.jogam) then
    if not v_eu = any(t.chegando) then update public.tabuleiro set chegando = chegando || v_eu where id = 1; end if;
    return jsonb_build_object('ok', true, 'mudou', true);
  end if;
  return jsonb_build_object('ok', true, 'mudou', false);
end $$;

-- Joguei o dado. O número sai da semente; o que vem aqui são as escolhas, um
-- algarismo para cada uma: usar o item, por onde ir, o que comprar. O que cada
-- algarismo quer dizer está em caminhar(), no js/trilha.js. Quando o último
-- esperado joga, a rodada fecha.
create or replace function public.tabuleiro_jogar(p_token uuid, p_n int, p_rodada int, p_rumo text)
returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare v_eu int := public._quem(p_token); t public.tabuleiro;
begin
  if v_eu is null then return jsonb_build_object('ok', false); end if;
  select * into t from public.tabuleiro where id = 1 for update;
  if t.n <> p_n or t.fase <> 'dado' or t.rodada <> p_rodada or not v_eu = any(t.jogam) then return jsonb_build_object('ok', false); end if;
  if not t.jogaram ? v_eu::text then
    t.jogaram := t.jogaram || jsonb_build_object(v_eu::text, coalesce(substring(p_rumo from '^[0-9]{1,24}$'), ''));
    update public.tabuleiro set jogaram = t.jogaram where id = 1;
  end if;
  -- se todos os outros sumiram, um só não encerra a rodada: vale o relógio
  if exists (select 1 from unnest(t.jogam) x where not x = any(t.ausentes))
     and not exists (select 1 from unnest(t.jogam) x where not x = any(t.ausentes) and not t.jogaram ? x::text) then
    perform public._tabuleiro_etapa('andar'); return jsonb_build_object('ok', true, 'mudou', true);
  end if;
  return jsonb_build_object('ok', true, 'mudou', false);
end $$;

-- O relógio venceu? Qualquer um pode avisar; quem decide é a hora do banco.
--   dado: 45 s para jogar, andar e comprar. Quem não jogou anda assim mesmo, sem parar em nada.
--   jogo: 40 s lendo as regras; depois começa com quem está pronto. Ninguém
--         pronto em 90 s: a rodada fica sem minijogo.
create or replace function public.tabuleiro_conferir(p_token uuid)
returns boolean
language plpgsql security definer set search_path = ''
as $$
declare t public.tabuleiro; j public.jogo; v_passou interval;
begin
  if public._quem(p_token) is null then return false; end if;
  select * into t from public.tabuleiro where id = 1 for update;
  v_passou := clock_timestamp() - t.desde;
  if t.fase = 'dado' and v_passou > interval '45 seconds' then perform public._tabuleiro_etapa('andar'); return true; end if;
  if t.fase <> 'jogo' then return false; end if;
  select * into j from public.jogo where id = 1 for update;
  if j.n <> t.jogo_n or j.fase <> 'regras' then return false; end if;
  if v_passou > interval '40 seconds' and cardinality(j.prontos) > 0 then
    update public.jogo set jogam = prontos, fase = 'jogando', comeca_em = clock_timestamp() + interval '5 seconds' where id = 1; return true;
  elsif v_passou > interval '90 seconds' then update public.jogo set fase = 'nada' where id = 1; return true; end if;
  return false;
end $$;

-- Entrega a conta da rodada e segue para a próxima etapa.
--   de "andar" para "jogo": p_estado depois de todos andarem; p_jogo diz qual minijogo abrir
--   de "jogo" para "dado" (ou "final"): p_estado já com os biscoitos do minijogo
create or replace function public.tabuleiro_passar(p_token uuid, p_n int, p_passo int, p_estado jsonb, p_jogo jsonb default null)
returns boolean
language plpgsql security definer set search_path = ''
as $$
declare v_eu int := public._quem(p_token); t public.tabuleiro; j public.jogo; v_ids int[]; v_faltou int[];
begin
  select * into t from public.tabuleiro where id = 1 for update;
  if v_eu is null or t.n <> p_n or t.passo <> p_passo or not v_eu = any(t.jogam) then return false; end if;
  if jsonb_typeof(p_estado->'gente') is distinct from 'object' or length(p_estado::text) > 12000 then return false; end if;
  select * into j from public.jogo where id = 1 for update;

  if t.fase = 'andar' then
    if clock_timestamp() < t.desde + interval '2 seconds' or p_jogo->>'jogo' is null then return false; end if;
    v_ids := array(select x from unnest(t.jogam) x where x in (select value::int from jsonb_array_elements_text(p_jogo->'ids')));
    if cardinality(v_ids) = 0 then v_ids := t.jogam; end if;
    update public.jogo set n = j.n + 1, jogo = left(p_jogo->>'jogo', 20), fase = 'regras', comeca_em = null, prontos = '{}', jogam = v_ids,
      semente = floor(random() * 1000000000)::int, dura_ms = least(greatest((p_jogo->>'dura')::int, 10000), 300000), apura = coalesce((p_jogo->>'apura')::boolean, false) where id = 1;
    update public.tabuleiro set estado = p_estado, jogo_n = j.n + 1 where id = 1;
    perform public._tabuleiro_etapa('jogo'); return true;

  elsif t.fase = 'jogo' then
    if j.n = t.jogo_n and j.fase not in ('placar', 'nada') then return false; end if;
    if j.n = t.jogo_n then update public.jogo set fase = 'nada' where id = 1; end if;
    v_faltou := array(select x from unnest(t.jogam) x where not t.jogaram ? x::text);
    update public.tabuleiro set estado = p_estado, ausentes = array(select x from unnest(v_faltou) x where x = any(t.faltaram)), faltaram = v_faltou,
      jogam = t.jogam || t.chegando, chegando = '{}' where id = 1;
    if t.rodada >= t.rodadas then
      update public.tabuleiro set semente = floor(random() * 1000000000)::int where id = 1; perform public._tabuleiro_etapa('final');
    else perform public._tabuleiro_dado(t.rodada + 1); end if;
    return true;
  end if;
  return false;
end $$;

-- ---------- O moderador ----------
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
    update public.tabuleiro set n = n + 1, rodada = 0, rodadas = least(greatest(coalesce((p_dados->>'rodadas')::int, 6), 1), 12), estado = '{}', jogaram = '{}', jogo_n = 0,
      prontos = '{}', chegando = '{}', faltaram = '{}', ausentes = '{}',
      jogam = array(select p.id from public.participantes p where not p.teste and p.id in (select value::int from jsonb_array_elements_text(p_dados->'ids'))) where id = 1;
    perform public._tabuleiro_etapa('convite');
  when 'comecar' then
    if t.fase <> 'convite' then raise exception 'O tabuleiro já começou'; end if;
    if cardinality(t.prontos) = 0 then raise exception 'Ninguém está pronto ainda'; end if;
    update public.tabuleiro set jogam = prontos where id = 1; perform public._tabuleiro_dado(1);
  when 'pular' then -- não espera mais ninguém nesta etapa
    if t.fase = 'dado' then perform public._tabuleiro_etapa('andar');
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
revoke execute on function public._tabuleiro_etapa(text), public._tabuleiro_dado(int), public.tabuleiro_estado(uuid), public.tabuleiro_entrar(uuid, int),
  public.tabuleiro_jogar(uuid, int, int, text), public.tabuleiro_conferir(uuid), public.tabuleiro_passar(uuid, int, int, jsonb, jsonb), public.tabuleiro_acao(uuid, text, jsonb)
from public, anon, authenticated;
grant execute on function public.tabuleiro_estado(uuid), public.tabuleiro_entrar(uuid, int), public.tabuleiro_jogar(uuid, int, int, text),
  public.tabuleiro_conferir(uuid), public.tabuleiro_passar(uuid, int, int, jsonb, jsonb), public.tabuleiro_acao(uuid, text, jsonb)
to anon, authenticated;
