-- =====================================================================
-- VILA DE NATAL · 05 · minijogos
-- Rode depois do 03. Pode rodar de novo sem perder dados.
--
-- A partida é UMA linha na tabela "jogo", como a noite. O banco só guarda o
-- que precisa ser igual para todos: qual jogo, a semente (o número que gera os
-- mesmos obstáculos em todos os navegadores) e a hora exata da largada.
-- Os movimentos correm direto entre os navegadores e nunca passam por aqui.
--
--   nada -> regras -> jogando -> [apurando] -> placar -> nada
--
-- "apurando" só existe na pintura: cada um entrega o caminho que fez, e a
-- conta de quem pintou o quê é feita com os caminhos de todos na mão.
-- =====================================================================

create table if not exists public.jogo (
  id        int primary key default 1 check (id = 1),
  n         int not null default 0,          -- número da partida: muda = partida nova
  jogo      text,
  semente   int not null default 0,
  fase      text not null default 'nada' check (fase in ('nada','regras','jogando','apurando','placar')),
  comeca_em timestamptz,
  dura_ms   int not null default 60000,
  apura     boolean not null default false,
  jogam     int[] not null default '{}',
  prontos   int[] not null default '{}'
);
insert into public.jogo (id) values (1) on conflict do nothing;

-- biscoitos: o prêmio pela colocação. A soma deles é o placar da noite.
create table if not exists public.jogo_resultados (
  n               int not null,
  participante_id int not null references public.participantes(id) on delete cascade,
  jogo            text not null,
  pontos          int not null default 0,
  biscoitos       int not null default 0,
  dados           text check (char_length(dados) <= 6000),
  primary key (n, participante_id)
);

alter table public.jogo            enable row level security;
alter table public.jogo_resultados enable row level security;
revoke all on public.jogo, public.jogo_resultados from anon, authenticated;

-- ---------- O retrato da partida ----------
create or replace function public.jogo_estado(p_token uuid)
returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare v_eu int := public._quem(p_token); j public.jogo;
begin
  if v_eu is null then return null; end if;
  select * into j from public.jogo where id = 1;
  return jsonb_build_object(
    'n', j.n, 'jogo', j.jogo, 'semente', j.semente, 'fase', j.fase, 'dura', j.dura_ms,
    'agora', floor(extract(epoch from clock_timestamp()) * 1000),
    'comeca', floor(extract(epoch from j.comeca_em) * 1000),
    'organizador', (select organizador from public.participantes where id = v_eu),
    'entreguei', exists (select 1 from public.jogo_resultados where n = j.n and participante_id = v_eu),
    'jogam', (select coalesce(jsonb_agg(jsonb_build_object('id', p.id, 'nome', p.nome, 'avatar', p.avatar, 'pronto', p.id = any(j.prontos)) order by p.id), '[]')
              from public.participantes p where p.id = any(j.jogam)),
    'resultados', case when j.fase in ('apurando','placar') then (
        select coalesce(jsonb_agg(jsonb_build_object('id', r.participante_id, 'pontos', r.pontos, 'biscoitos', r.biscoitos,
                 'dados', case when j.apura then r.dados end) order by r.pontos desc, r.participante_id), '[]')
        from public.jogo_resultados r where r.n = j.n) end,
    'noite', case when j.fase in ('regras','placar') then (
        select coalesce(jsonb_agg(jsonb_build_object('id', p.id, 'nome', p.nome, 'avatar', p.avatar, 'biscoitos', s.total) order by s.total desc, p.nome), '[]')
        from (select participante_id, sum(biscoitos) as total from public.jogo_resultados group by 1) s
        join public.participantes p on p.id = s.participante_id) end
  );
end $$;

-- 1º lugar leva 10; do 11º em diante, 1. Empatou, os dois levam o maior.
create or replace function public._premiar(p_n int)
returns void
language sql security definer set search_path = ''
as $$
  update public.jogo_resultados r set biscoitos = coalesce((array[10,8,7,6,5,4,3,3,2,2])[c.lugar], 1)
  from (select participante_id, rank() over (order by pontos desc)::int as lugar from public.jogo_resultados where n = p_n) c
  where r.n = p_n and r.participante_id = c.participante_id;
$$;

-- Acabou de verdade? Todos entregaram, ou o tempo e a tolerância passaram.
create or replace function public._encerrar_jogo()
returns boolean
language plpgsql security definer set search_path = ''
as $$
declare j public.jogo; v_faltam int;
begin
  select * into j from public.jogo where id = 1 for update;
  if j.fase <> 'jogando' then return false; end if;
  select count(*) into v_faltam from unnest(j.jogam) x where not exists (select 1 from public.jogo_resultados r where r.n = j.n and r.participante_id = x);
  if v_faltam > 0 and clock_timestamp() < j.comeca_em + make_interval(secs => j.dura_ms / 1000.0 + 7) then return false; end if;
  if j.apura and exists (select 1 from public.jogo_resultados where n = j.n) then
    update public.jogo set fase = 'apurando' where id = 1;
  else
    perform public._premiar(j.n);
    update public.jogo set fase = 'placar' where id = 1;
  end if;
  return true;
end $$;

-- "Estou pronto". Quem chegou depois da abertura também entra por aqui.
-- Quando o último fica pronto, a largada é marcada para daqui a pouco.
create or replace function public.jogo_pronto(p_token uuid, p_n int)
returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare v_eu int := public._quem(p_token); j public.jogo;
begin
  if v_eu is null then return jsonb_build_object('ok', false); end if;
  select * into j from public.jogo where id = 1 for update;
  if j.n <> p_n or j.fase <> 'regras' then return jsonb_build_object('ok', false); end if;
  if not v_eu = any(j.jogam)   then j.jogam   := j.jogam || v_eu;   end if;
  if not v_eu = any(j.prontos) then j.prontos := j.prontos || v_eu; end if;
  if j.jogam <@ j.prontos then j.fase := 'jogando'; j.comeca_em := clock_timestamp() + interval '5 seconds'; end if;
  update public.jogo set jogam = j.jogam, prontos = j.prontos, fase = j.fase, comeca_em = j.comeca_em where id = 1;
  return jsonb_build_object('ok', true, 'comecou', j.fase = 'jogando');
end $$;

-- Cada um entrega o próprio resultado, uma vez só.
create or replace function public.jogo_resultado(p_token uuid, p_n int, p_pontos int, p_dados text default null)
returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare v_eu int := public._quem(p_token); j public.jogo;
begin
  if v_eu is null then return jsonb_build_object('ok', false); end if;
  select * into j from public.jogo where id = 1 for update;
  if j.n <> p_n or j.fase <> 'jogando' or not v_eu = any(j.jogam) then return jsonb_build_object('ok', false); end if;
  insert into public.jogo_resultados (n, participante_id, jogo, pontos, dados)
    values (j.n, v_eu, j.jogo, least(greatest(coalesce(p_pontos, 0), 0), 100000), left(p_dados, 6000)) on conflict do nothing;
  return jsonb_build_object('ok', true, 'acabou', public._encerrar_jogo());
end $$;

-- Alguém saiu no meio e nunca vai entregar: passado o prazo, qualquer um fecha.
create or replace function public.jogo_conferir(p_token uuid)
returns boolean
language sql security definer set search_path = ''
as $$ select case when public._quem(p_token) is null then false else public._encerrar_jogo() end; $$;

-- A conta da pintura. Todos fazem a mesma conta; vale a primeira que chegar.
create or replace function public.jogo_apurar(p_token uuid, p_n int, p_pontos jsonb)
returns boolean
language plpgsql security definer set search_path = ''
as $$
declare v_eu int := public._quem(p_token); j public.jogo;
begin
  select * into j from public.jogo where id = 1 for update;
  if v_eu is null or j.n <> p_n or j.fase <> 'apurando' or not v_eu = any(j.jogam) then return false; end if;
  update public.jogo_resultados r set pontos = least(greatest(coalesce((p_pontos->>(r.participante_id::text))::int, 0), 0), 100000) where r.n = j.n;
  perform public._premiar(j.n);
  update public.jogo set fase = 'placar' where id = 1;
  return true;
end $$;

-- ---------- O moderador ----------
create or replace function public.jogo_acao(p_token uuid, p_acao text, p_dados jsonb default '{}')
returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare j public.jogo;
begin
  if not public._organizador(p_token) then return jsonb_build_object('ok', false, 'erro', 'Só organizadores'); end if;
  select * into j from public.jogo where id = 1 for update;
  case p_acao
  when 'abrir' then
    if j.fase not in ('nada', 'placar') then raise exception 'Já existe um jogo aberto. Encerre ele antes.'; end if;
    j.n := j.n + 1; j.jogo := left(p_dados->>'jogo', 20); j.fase := 'regras'; j.comeca_em := null; j.prontos := '{}';
    j.semente := floor(random() * 1000000000)::int;
    j.dura_ms := least(greatest((p_dados->>'dura')::int, 10000), 300000);
    j.apura := coalesce((p_dados->>'apura')::boolean, false);
    j.jogam := array(select p.id from public.participantes p where not p.teste and p.id in (select value::int from jsonb_array_elements_text(p_dados->'ids')));
  when 'comecar' then -- não espera quem não apertou "Estou pronto"
    if j.fase <> 'regras' then raise exception 'Este jogo já começou'; end if;
    if cardinality(j.prontos) = 0 then raise exception 'Ninguém está pronto ainda'; end if;
    j.jogam := j.prontos; j.fase := 'jogando'; j.comeca_em := clock_timestamp() + interval '5 seconds';
  when 'encerrar' then
    if j.fase <> 'placar' then delete from public.jogo_resultados where n = j.n; end if; -- partida interrompida não vale
    j.fase := 'nada';
  when 'zerar' then
    delete from public.jogo_resultados where true; j.fase := 'nada';
  else raise exception 'Ação desconhecida';
  end case;
  update public.jogo set n = j.n, jogo = j.jogo, semente = j.semente, fase = j.fase, comeca_em = j.comeca_em, dura_ms = j.dura_ms,
    apura = j.apura, jogam = j.jogam, prontos = j.prontos where id = 1;
  return jsonb_build_object('ok', true);
exception when raise_exception then return jsonb_build_object('ok', false, 'erro', sqlerrm);
end $$;

-- ---------- Permissões ----------
revoke execute on function public._premiar(int), public._encerrar_jogo(), public.jogo_estado(uuid), public.jogo_pronto(uuid, int),
  public.jogo_resultado(uuid, int, int, text), public.jogo_conferir(uuid), public.jogo_apurar(uuid, int, jsonb), public.jogo_acao(uuid, text, jsonb)
from public, anon, authenticated;
grant execute on function public.jogo_estado(uuid), public.jogo_pronto(uuid, int), public.jogo_resultado(uuid, int, int, text),
  public.jogo_conferir(uuid), public.jogo_apurar(uuid, int, jsonb), public.jogo_acao(uuid, text, jsonb)
to anon, authenticated;
