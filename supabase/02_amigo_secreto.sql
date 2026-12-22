-- =====================================================================
-- VILA DE NATAL · 02 · amigo secreto e presentes
-- Rode depois do 01_vila.sql. Pode rodar de novo sem perder dados.
--
-- O presente é feito na bancada de casa DEPOIS do sorteio, já para quem a
-- pessoa tirou. Se o amigo dela mudar, o presente é desfeito e ela faz outro.
--
-- ATENÇÃO, ORGANIZADORES: não abram a tabela "sorteio" no painel. Ela mostra
-- quem tirou quem. As funções abaixo nunca mostram os pares.
-- =====================================================================

create table if not exists public.presentes (
  autor_id  int primary key references public.participantes(id) on delete cascade,
  embrulho  jsonb not null,
  mensagem  text check (char_length(mensagem) <= 400)
);
-- "add column if not exists": quem já rodou a primeira versão ganha as colunas novas.
alter table public.presentes add column if not exists imagem text;                       -- data:image/... (até ~150 KB)
alter table public.presentes add column if not exists na_arvore boolean not null default false; -- false = guardado no armário

create table if not exists public.sorteio (
  de_id    int primary key references public.participantes(id) on delete cascade,
  para_id  int not null unique references public.participantes(id) on delete cascade,
  visto    boolean not null default false,  -- a pessoa já viu quem tirou?
  mudou    boolean not null default false,  -- o amigo dela mudou depois do sorteio?
  check (de_id <> para_id)
);

alter table public.presentes enable row level security;
alter table public.sorteio   enable row level security;
revoke all on public.presentes, public.sorteio from anon, authenticated;

-- ---------- Funções usadas pelo site ----------

create or replace function public._quem(p_token uuid)
returns int language sql stable security definer set search_path = ''
as $$ select participante_id from public.sessoes where token = p_token; $$;

create or replace function public.meu_presente(p_token uuid)
returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare v_eu int := public._quem(p_token);
begin
  if v_eu is null then return jsonb_build_object('ok', false, 'erro', 'sessao'); end if;
  update public.sorteio set visto = true where de_id = v_eu and not visto;
  return jsonb_build_object('ok', true,
    'embrulho', (select embrulho from public.presentes where autor_id = v_eu),
    'mensagem', (select mensagem from public.presentes where autor_id = v_eu),
    'imagem',   (select imagem from public.presentes where autor_id = v_eu),
    'mudou',    coalesce((select mudou from public.sorteio where de_id = v_eu), false),
    'houve_sorteio', exists (select 1 from public.sorteio),
    'para',     (select jsonb_build_object('id', p.id, 'nome', p.nome)
                 from public.sorteio s join public.participantes p on p.id = s.para_id where s.de_id = v_eu));
end $$;

-- O que há dentro do meu armário. Separada da de cima porque roda toda vez que
-- a vila abre, e abrir a vila não conta como "ver quem tirou".
create or replace function public.meu_inventario(p_token uuid)
returns jsonb
language sql stable security definer set search_path = ''
as $$
  select jsonb_build_object('embrulho', embrulho, 'na_arvore', na_arvore)
  from public.presentes where autor_id = public._quem(p_token);
$$;

-- A primeira versão desta função tinha um parâmetro a menos.
drop function if exists public.salvar_presente(uuid, jsonb, text, int);

-- p_para é quem a tela mostrava ao montar. Se o sorteio mudou nesse meio
-- tempo, recusa: senão o presente iria para a pessoa errada.
create or replace function public.salvar_presente(p_token uuid, p_embrulho jsonb, p_mensagem text, p_imagem text, p_para int)
returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v_eu int := public._quem(p_token);
  v_para int;
  v_mensagem text := nullif(trim(p_mensagem), '');
begin
  if v_eu is null then return jsonb_build_object('ok', false, 'erro', 'sessao'); end if;
  if p_embrulho is null or jsonb_typeof(p_embrulho) <> 'object' or length(p_embrulho::text) > 500
     or char_length(v_mensagem) > 400 or (v_mensagem is null and p_imagem is null)
     or length(p_imagem) > 200000
     or p_imagem !~ '^data:image/(png|webp);base64,[A-Za-z0-9+/]+=*$' then
    return jsonb_build_object('ok', false, 'erro', 'invalido');
  end if;
  select para_id into v_para from public.sorteio where de_id = v_eu for update;
  if v_para is null or v_para is distinct from p_para then return jsonb_build_object('ok', false, 'erro', 'mudou'); end if;

  insert into public.presentes (autor_id, embrulho, mensagem, imagem, na_arvore)
  values (v_eu, p_embrulho, v_mensagem, p_imagem, false)
  on conflict (autor_id) do update set embrulho = excluded.embrulho, mensagem = excluded.mensagem,
                                       imagem = excluded.imagem, na_arvore = false;
  update public.sorteio set mudou = false, visto = true where de_id = v_eu;
  return jsonb_build_object('ok', true);
end $$;

-- Põe o presente embaixo da árvore (true) ou busca de volta (false).
create or replace function public.por_na_arvore(p_token uuid, p_sim boolean)
returns boolean
language plpgsql security definer set search_path = ''
as $$
begin
  update public.presentes set na_arvore = coalesce(p_sim, false) where autor_id = public._quem(p_token);
  return found;
end $$;

-- Só os embrulhos, em ordem embaralhada: dá para ver a pilha embaixo da
-- árvore, mas não de quem é cada um.
create or replace function public.presentes_da_arvore(p_token uuid)
returns jsonb
language sql stable security definer set search_path = ''
as $$
  select coalesce(jsonb_agg(p.embrulho order by md5(p.autor_id || c.valor)), '[]'::jsonb)
  from public.presentes p, public.configuracao c
  where c.chave = 'canal' and p.na_arvore and public._quem(p_token) is not null;
$$;

-- ---------- Funções só do organizador (rodar no SQL Editor) ----------

-- Sorteia uma RODA: A tira B, B tira C ... e o último tira A. Ninguém tira a
-- si mesmo, e na hora de revelar quem recebeu é sempre o próximo a entregar.
--   select public.sortear_amigo_secreto();
--   select public.sortear_amigo_secreto(p_fora => array['Fulana']);  -- quem não quer participar
create or replace function public.sortear_amigo_secreto(p_fora text[] default '{}', p_refazer boolean default false)
returns text
language plpgsql security definer set search_path = ''
as $$
declare v_ids int[]; n int; v_errado text;
begin
  if exists (select 1 from public.sorteio) and not p_refazer then
    raise exception 'O sorteio já foi feito. Para gente nova use incluir_no_sorteio. Para jogar tudo fora e sortear de novo: sortear_amigo_secreto(p_refazer => true)';
  end if;
  select f into v_errado from unnest(p_fora) f where not exists (select 1 from public.participantes where nome = f) limit 1;
  if v_errado is not null then raise exception 'Não achei ninguém chamado %', v_errado; end if;

  select array_agg(id order by gen_random_uuid()) into v_ids
    from public.participantes where nome <> all (p_fora);
  n := coalesce(array_length(v_ids, 1), 0);
  if n < 3 then raise exception 'Precisa de pelo menos 3 pessoas (há %)', n; end if;

  delete from public.sorteio where true;
  delete from public.presentes where true;  -- eram para outras pessoas
  insert into public.sorteio (de_id, para_id)
    select v_ids[i], v_ids[i % n + 1] from generate_series(1, n) i;
  return format('Sorteio feito com %s pessoas', n);
end $$;

-- Chegou alguém depois: entra no meio da roda. Só UMA pessoa troca de amigo,
-- de preferência alguém que ainda não viu quem tirou nem fez o presente.
create or replace function public.incluir_no_sorteio(p_nome text)
returns text
language plpgsql security definer set search_path = ''
as $$
declare v_novo int; v_de int; v_para int; v_visto boolean;
begin
  select id into v_novo from public.participantes where nome = p_nome;
  if v_novo is null then raise exception 'Não achei ninguém chamado %. Cadastre primeiro.', p_nome; end if;
  if exists (select 1 from public.sorteio where de_id = v_novo) then return p_nome || ' já estava no sorteio'; end if;

  select s.de_id, s.para_id, s.visto into v_de, v_para, v_visto
    from public.sorteio s left join public.presentes p on p.autor_id = s.de_id
   order by p.autor_id is not null, s.visto, gen_random_uuid() limit 1;
  if v_de is null then raise exception 'O sorteio ainda não foi feito'; end if;

  update public.sorteio set para_id = v_novo, mudou = v_visto where de_id = v_de;
  insert into public.sorteio (de_id, para_id) values (v_novo, v_para);
  delete from public.presentes where autor_id = v_de;
  return p_nome || ' entrou no sorteio' || case when v_visto then '. Uma pessoa trocou de amigo: peça para todos conferirem' else '' end;
end $$;

-- Alguém desistiu: a roda se fecha sem a pessoa.
create or replace function public.tirar_do_sorteio(p_nome text)
returns text
language plpgsql security definer set search_path = ''
as $$
declare v_sai int; v_de int; v_para int; v_visto boolean;
begin
  select p.id, s.para_id into v_sai, v_para
    from public.participantes p join public.sorteio s on s.de_id = p.id where p.nome = p_nome;
  if v_sai is null then raise exception '% não está no sorteio', p_nome; end if;
  if (select count(*) from public.sorteio) <= 3 then raise exception 'Ficariam menos de 3 pessoas no sorteio'; end if;
  select de_id, visto into v_de, v_visto from public.sorteio where para_id = v_sai;

  delete from public.sorteio where de_id = v_sai;
  delete from public.presentes where autor_id = v_sai;
  update public.sorteio set para_id = v_para, mudou = v_visto where de_id = v_de;
  delete from public.presentes where autor_id = v_de;
  return p_nome || ' saiu do sorteio' || case when v_visto then '. Uma pessoa trocou de amigo: peça para todos conferirem' else '' end;
end $$;

-- Quem ainda não fez o presente (sem revelar para quem seria).
create or replace function public.quem_falta_presente()
returns table (nome text)
language sql stable security definer set search_path = ''
as $$
  select pa.nome from public.sorteio s join public.participantes pa on pa.id = s.de_id
  left join public.presentes p on p.autor_id = s.de_id where p.autor_id is null order by 1;
$$;

-- ---------- Permissões ----------
revoke execute on function
  public._quem(uuid), public.meu_presente(uuid), public.meu_inventario(uuid),
  public.salvar_presente(uuid, jsonb, text, text, int), public.por_na_arvore(uuid, boolean),
  public.presentes_da_arvore(uuid), public.sortear_amigo_secreto(text[], boolean),
  public.incluir_no_sorteio(text), public.tirar_do_sorteio(text), public.quem_falta_presente()
from public, anon, authenticated;

grant execute on function
  public.meu_presente(uuid), public.meu_inventario(uuid), public.salvar_presente(uuid, jsonb, text, text, int),
  public.por_na_arvore(uuid, boolean), public.presentes_da_arvore(uuid)
to anon, authenticated;
