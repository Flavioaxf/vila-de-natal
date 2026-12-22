-- =====================================================================
-- VILA DE NATAL · 01 · entrada, avatares e sala (item 1)
-- Rode inteiro no Supabase: SQL Editor > New query > colar > Run.
-- Pode rodar de novo sem perder dados.
--
-- IDEIA CENTRAL DE SEGURANÇA
-- A chave que vai no site é pública: qualquer pessoa consegue vê-la.
-- Por isso NENHUMA tabela pode ser lida ou escrita direto pelo site.
-- Tudo passa por funções ("RPC") que conferem o código ou o token antes.
-- =====================================================================

create extension if not exists pgcrypto with schema extensions;

-- ---------- Tabelas ----------

create table if not exists public.participantes (
  id            int generated always as identity primary key,
  nome          text not null unique check (char_length(nome) between 1 and 24),
  codigo_hash   text not null,               -- nunca guardamos o código em si
  lote          int  not null unique,        -- qual terreno da vila é o dele (0, 1, 2...)
  organizador   boolean not null default false,
  avatar        jsonb,                       -- null = ainda não montou o armário
  erros         int not null default 0,      -- tentativas erradas seguidas
  bloqueado_ate timestamptz,
  criado_em     timestamptz not null default now()
);

-- Um token por aparelho conectado. Ele substitui o código depois da entrada.
create table if not exists public.sessoes (
  token           uuid primary key default gen_random_uuid(),
  participante_id int not null references public.participantes(id) on delete cascade,
  criado_em       timestamptz not null default now()
);

-- O nome do canal do Realtime é sorteado e só é revelado a quem entrou.
create table if not exists public.configuracao (
  chave text primary key,
  valor text not null
);
insert into public.configuracao (chave, valor)
values ('canal', 'vila-' || gen_random_uuid())
on conflict (chave) do nothing;

-- RLS ligado e sem nenhuma política = porta fechada para o site.
alter table public.participantes enable row level security;
alter table public.sessoes       enable row level security;
alter table public.configuracao  enable row level security;
revoke all on public.participantes, public.sessoes, public.configuracao from anon, authenticated;

-- ---------- Funções usadas pelo site ----------
-- "security definer" = roda com o poder do dono do banco, então a própria
-- função é responsável por conferir quem está chamando.

-- Lista para a tela de entrada e para desenhar as casas. Nada secreto aqui.
create or replace function public.listar_participantes()
returns table (id int, nome text, lote int)
language sql stable security definer set search_path = ''
as $$
  select p.id, p.nome, p.lote from public.participantes p order by p.nome;
$$;

-- Monta a resposta comum a "entrar" e "retomar".
create or replace function public._dados_da_sessao(p_token uuid)
returns jsonb
language sql stable security definer set search_path = ''
as $$
  select jsonb_build_object(
    'ok', true, 'token', s.token,
    'canal', (select c.valor from public.configuracao c where c.chave = 'canal'),
    'eu', jsonb_build_object('id', p.id, 'nome', p.nome, 'lote', p.lote,
                             'organizador', p.organizador, 'avatar', p.avatar))
  from public.sessoes s join public.participantes p on p.id = s.participante_id
  where s.token = p_token;
$$;

-- Troca nome + código por um token. Com só 10 mil códigos possíveis, o
-- bloqueio de 2 minutos a cada 5 erros é o que impede tentar todos.
-- Repare que erros são DEVOLVIDOS, não lançados com "raise": uma exceção
-- desfaria a transação e, com ela, a contagem de tentativas.
create or replace function public.entrar(p_id int, p_codigo text)
returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v public.participantes;
  v_token uuid;
begin
  -- "for update" faz tentativas simultâneas entrarem em fila
  select * into v from public.participantes where id = p_id for update;
  if not found then
    return jsonb_build_object('ok', false, 'erro', 'codigo');
  end if;
  if v.bloqueado_ate > now() then
    return jsonb_build_object('ok', false, 'erro', 'bloqueado');
  end if;

  if p_codigo is null or v.codigo_hash <> extensions.crypt(p_codigo, v.codigo_hash) then
    update public.participantes set
      erros         = case when erros >= 4 then 0 else erros + 1 end,
      bloqueado_ate = case when erros >= 4 then now() + interval '2 minutes' end
    where id = p_id;
    return jsonb_build_object('ok', false, 'erro', 'codigo');
  end if;

  update public.participantes set erros = 0, bloqueado_ate = null where id = p_id;
  insert into public.sessoes (participante_id) values (p_id) returning token into v_token;
  return public._dados_da_sessao(v_token);
end $$;

-- Quem já entrou neste aparelho volta sem digitar o código.
create or replace function public.retomar(p_token uuid)
returns jsonb
language sql stable security definer set search_path = ''
as $$
  select coalesce(public._dados_da_sessao(p_token),
                  jsonb_build_object('ok', false, 'erro', 'sessao'));
$$;

create or replace function public.sair(p_token uuid)
returns void
language sql security definer set search_path = ''
as $$ delete from public.sessoes where token = p_token; $$;

create or replace function public.salvar_avatar(p_token uuid, p_avatar jsonb)
returns boolean
language plpgsql security definer set search_path = ''
as $$
begin
  if p_avatar is null or jsonb_typeof(p_avatar) <> 'object' or length(p_avatar::text) > 500 then
    return false;
  end if;
  update public.participantes p set avatar = p_avatar
  from public.sessoes s where s.token = p_token and p.id = s.participante_id;
  return found;
end $$;

-- ---------- Funções só do organizador (rodar no SQL Editor) ----------

create or replace function public._sortear_codigo()
returns text language sql volatile set search_path = ''
as $$
  select lpad((('x' || encode(extensions.gen_random_bytes(3), 'hex'))::bit(24)::int % 10000)::text, 4, '0');
$$;

-- Cadastra quem ainda não existe e mostra o código de cada um UMA vez.
-- Quem já estava cadastrado é ignorado, então dá para ir acrescentando gente.
create or replace function public.cadastrar(p_nomes text[])
returns table (nome_cadastrado text, codigo text)
language plpgsql security definer set search_path = ''
as $$
declare v_nome text;
begin
  foreach v_nome in array p_nomes loop
    v_nome := trim(v_nome);
    continue when exists (select 1 from public.participantes p where p.nome = v_nome);
    codigo := public._sortear_codigo();
    insert into public.participantes (nome, codigo_hash, lote)
    values (v_nome, extensions.crypt(codigo, extensions.gen_salt('bf')),
            (select coalesce(max(p.lote) + 1, 0) from public.participantes p));
    nome_cadastrado := v_nome;
    return next;
  end loop;
end $$;

-- Para quem perdeu o código: sorteia outro e desconecta os aparelhos antigos.
create or replace function public.trocar_codigo(p_nome text)
returns text
language plpgsql security definer set search_path = ''
as $$
declare v_codigo text := public._sortear_codigo(); v_id int;
begin
  update public.participantes
     set codigo_hash = extensions.crypt(v_codigo, extensions.gen_salt('bf')), erros = 0, bloqueado_ate = null
   where nome = p_nome returning id into v_id;
  if v_id is null then raise exception 'Não achei ninguém chamado %', p_nome; end if;
  delete from public.sessoes where participante_id = v_id;
  return v_codigo;
end $$;

-- ---------- Permissões ----------
-- O Postgres libera toda função nova para todo mundo; fechamos e abrimos
-- só as cinco que o site usa.
revoke execute on function
  public.listar_participantes(), public._dados_da_sessao(uuid), public.entrar(int, text),
  public.retomar(uuid), public.sair(uuid), public.salvar_avatar(uuid, jsonb),
  public._sortear_codigo(), public.cadastrar(text[]), public.trocar_codigo(text)
from public, anon, authenticated;

grant execute on function
  public.listar_participantes(), public.entrar(int, text), public.retomar(uuid),
  public.sair(uuid), public.salvar_avatar(uuid, jsonb)
to anon, authenticated;
