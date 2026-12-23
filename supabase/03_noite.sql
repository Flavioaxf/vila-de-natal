-- =====================================================================
-- VILA DE NATAL · 03 · as etapas da noite
-- Rode depois do 01 e do 02. Pode rodar de novo sem perder dados.
-- (Se um dia rodar o 02 de novo, rode este em seguida.)
--
-- A noite é UMA linha na tabela "noite". O apresentador muda essa linha, e
-- cada navegador pergunta ao banco "em que pé estamos?". O aviso que corre
-- entre os navegadores diz só "mudou, vá olhar": segredo nenhum passa por ele.
-- =====================================================================

create table if not exists public.noite (
  id              int primary key default 1 check (id = 1),
  versao          int not null default 0,       -- sobe a cada ação
  etapa           text not null default 'chegada'
                  check (etapa in ('chegada','premiacao','sorteio','embrulho','abertura','festa')),
  termina_em      timestamptz,                  -- cronômetro da hora de embrulhar
  premio_ordem    int,                          -- null = telão ainda na abertura
  premio_revelado boolean not null default false,
  sorteio_n       int not null default 0,       -- número do sorteio: muda = anime de novo
  vez_id          int references public.participantes(id) on delete set null, -- quem está entregando
  vez_aberta      boolean not null default false
);
insert into public.noite (id) values (1) on conflict do nothing;

create table if not exists public.premios (
  ordem     int primary key,
  categoria text not null check (char_length(categoria) between 1 and 120),
  vencedor  text check (char_length(vencedor) between 1 and 80)
);

-- indicados: [{ "nome": "...", "imagem": "data:image/webp;base64,..." ou null }]
-- vencedores: nomes de indicados. Mais de um = empate, e todos levam. Vazio
-- enquanto a votação não fecha. ("vencedor" é o primeiro deles: vem da versão
-- em que só podia haver um, e serve para aproveitar o que já estava marcado.)
alter table public.premios add column if not exists indicados jsonb not null default '[]';
alter table public.premios alter column vencedor drop not null;
alter table public.premios add column if not exists vencedores jsonb not null default '[]';
update public.premios set vencedores = jsonb_build_array(vencedor) where vencedor is not null and vencedores = '[]';
drop function if exists public.salvar_premios(uuid, jsonb); -- versão antiga

-- Modo teste: bonecos completam o sorteio, e os vencedores são inventados na
-- hora (assim ninguém descobre os de verdade testando).
alter table public.participantes add column if not exists teste boolean not null default false;
alter table public.noite add column if not exists teste boolean not null default false;
alter table public.noite drop column if exists vencedor_teste; -- versão antiga
alter table public.noite add column if not exists vencedores_teste jsonb not null default '[]';

-- Igual à do 01, mas os bonecos não aparecem na entrada nem ganham casa.
create or replace function public.listar_participantes()
returns table (id int, nome text, lote int)
language sql stable security definer set search_path = ''
as $$
  select p.id, p.nome, p.lote from public.participantes p where not p.teste order by p.nome;
$$;

alter table public.sorteio add column if not exists revelado boolean not null default false;

alter table public.noite   enable row level security;
alter table public.premios enable row level security;
revoke all on public.noite, public.premios from anon, authenticated;

-- ---------- O que todos podem perguntar ----------

-- O retrato da noite para QUEM pergunta. Quem venceu só vai junto depois de
-- revelado, e a lista de quem falta embrulhar só vai para organizadores.
create or replace function public.noite_estado(p_token uuid)
returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  v_eu int := public._quem(p_token);
  n public.noite;
  v_org boolean;
  v_nomes jsonb := '[]';
  v_venc jsonb;
begin
  if v_eu is null then return null; end if;
  select * into n from public.noite where id = 1;
  select organizador into v_org from public.participantes where id = v_eu;
  if n.premio_revelado then
    v_nomes := case when n.teste then n.vencedores_teste else (select vencedores from public.premios where ordem = n.premio_ordem) end;
  end if;
  -- cada vencedor com o seu armário: pelo apelido do indicado ou, sem ele, pelo nome
  select coalesce(jsonb_agg(jsonb_build_object('nome', v.nome, 'avatar', (
           select p.avatar from public.participantes p where lower(p.nome) = lower(coalesce(
             (select x->>'apelido' from public.premios pr, jsonb_array_elements(pr.indicados) x where pr.ordem = n.premio_ordem and x->>'nome' = v.nome), v.nome)))) order by v.i), '[]'::jsonb)
    into v_venc from jsonb_array_elements_text(v_nomes) with ordinality as v(nome, i);
  return jsonb_build_object(
    'versao', n.versao, 'etapa', n.etapa, 'organizador', v_org, 'teste', n.teste,
    -- horários em milissegundos; "agora" corrige celulares com relógio errado
    'agora', floor(extract(epoch from clock_timestamp()) * 1000),
    'termina', floor(extract(epoch from n.termina_em) * 1000),
    'premio', (select jsonb_build_object('n', pr.ordem, 'categoria', pr.categoria, 'v', md5(pr.indicados::text), 'revelado', n.premio_revelado,
                 'vencedores', v_venc,
                 'vencedor', v_venc->0->'nome', 'avatar', v_venc->0->'avatar') -- para quem ainda está com o site antigo aberto
               from public.premios pr where pr.ordem = n.premio_ordem),
    'premios', (select count(*) from public.premios),
    'sorteio_n', n.sorteio_n,
    'sorteados', (select count(*) from public.sorteio),
    'participo', exists (select 1 from public.sorteio where de_id = v_eu),
    'mudou', coalesce((select mudou from public.sorteio where de_id = v_eu), false),
    'na_arvore', (select count(*) from public.presentes p join public.sorteio s on s.de_id = p.autor_id where p.na_arvore),
    'abertos', (select count(*) from public.sorteio where revelado),
    'vez', (select jsonb_build_object('id', p.id, 'nome', p.nome, 'avatar', p.avatar, 'aberta', n.vez_aberta,
              'embrulho', (select embrulho from public.presentes where autor_id = p.id))
            from public.participantes p where p.id = n.vez_id),
    'pessoas', case when v_org then (
        select jsonb_agg(jsonb_build_object('id', p.id, 'nome', p.nome, 'feito', pr.autor_id is not null, 'na_arvore', coalesce(pr.na_arvore, false)) order by p.nome)
        from public.sorteio s join public.participantes p on p.id = s.de_id left join public.presentes pr on pr.autor_id = p.id) end
  );
end $$;

-- Os indicados da categoria que está no palco, com as imagens. NÃO diz quem
-- venceu. Fica separado do retrato porque pesa: cada navegador baixa uma vez.
create or replace function public.premio_indicados(p_token uuid)
returns jsonb
language sql stable security definer set search_path = ''
as $$
  select jsonb_build_object('v', md5(pr.indicados::text), 'lista', (
    select coalesce(jsonb_agg(x || jsonb_build_object('avatar', (select p.avatar from public.participantes p where lower(p.nome) = lower(coalesce(x->>'apelido', x->>'nome')))) order by i), '[]'::jsonb)
    from jsonb_array_elements(pr.indicados) with ordinality as t(x, i)))
  from public.noite n join public.premios pr on pr.ordem = n.premio_ordem
  where n.id = 1 and n.etapa = 'premiacao' and public._quem(p_token) is not null;
$$;

-- O conteúdo do presente que está no palco, só depois de aberto. Fica separado
-- do retrato porque a imagem é pesada e basta baixar uma vez.
create or replace function public.presente_aberto(p_token uuid)
returns jsonb
language sql stable security definer set search_path = ''
as $$
  select jsonb_build_object('de', s.de_id, 'nome', p.nome, 'avatar', p.avatar, 'imagem', pr.imagem, 'mensagem', pr.mensagem)
  from public.noite n
  join public.sorteio s on s.de_id = n.vez_id
  join public.participantes p on p.id = s.para_id
  left join public.presentes pr on pr.autor_id = s.de_id
  where n.vez_aberta and public._quem(p_token) is not null;
$$;

-- Igual à do 02, mas o presente já aberto sai da pilha.
create or replace function public.presentes_da_arvore(p_token uuid)
returns jsonb
language sql stable security definer set search_path = ''
as $$
  select coalesce(jsonb_agg(p.embrulho order by md5(p.autor_id || c.valor)), '[]'::jsonb)
  from public.presentes p, public.configuracao c
  where c.chave = 'canal' and p.na_arvore and public._quem(p_token) is not null
    and not exists (select 1 from public.sorteio s where s.de_id = p.autor_id and s.revelado);
$$;

-- ---------- O que só organizadores podem fazer ----------

create or replace function public._organizador(p_token uuid)
returns boolean language sql stable security definer set search_path = ''
as $$ select coalesce((select organizador from public.participantes where id = public._quem(p_token)), false); $$;

create or replace function public.listar_premios(p_token uuid)
returns jsonb
language sql stable security definer set search_path = ''
as $$
  select case when public._organizador(p_token) then
    (select coalesce(jsonb_agg(jsonb_build_object('categoria', categoria, 'vencedor', vencedor, 'vencedores', vencedores, 'indicados', indicados) order by ordem), '[]'::jsonb) from public.premios) end;
$$;

-- Salva UMA categoria: { categoria, vencedores: [nomes], indicados: [{ nome, imagem, apelido }] }.
-- (O site antigo manda "vencedor", um só: também serve.)
-- "apelido" é opcional: liga o indicado ao armário de quem tem esse nome na vila.
-- Uma por vez, para os dois organizadores poderem editar sem atropelar um ao outro.
-- p_premio null apaga a categoria e as seguintes andam uma posição.
create or replace function public.salvar_premio(p_token uuid, p_ordem int, p_premio jsonb)
returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v_ind jsonb := coalesce(p_premio->'indicados', '[]'::jsonb);
  v_venc jsonb := case when jsonb_typeof(p_premio->'vencedores') = 'array' then p_premio->'vencedores'
                       when trim(p_premio->>'vencedor') <> '' then jsonb_build_array(trim(p_premio->>'vencedor')) else '[]' end;
  v_limpo jsonb; v_total int; n public.noite;
begin
  if not public._organizador(p_token) then return jsonb_build_object('ok', false, 'erro', 'Só organizadores'); end if;
  select * into n from public.noite where id = 1 for update; -- fila: um salvamento por vez
  select count(*) into v_total from public.premios;
  if p_ordem is null or p_ordem < 1 or p_ordem > least(v_total + 1, 60) then return jsonb_build_object('ok', false, 'erro', 'Categoria fora da lista'); end if;

  if p_premio is null or jsonb_typeof(p_premio) = 'null' then
    delete from public.premios where ordem = p_ordem;
    -- em dois passos, porque a posição não pode se repetir nem por um instante
    update public.premios set ordem = -ordem where ordem > p_ordem;
    update public.premios set ordem = -ordem - 1 where ordem < 0;
    if n.premio_ordem >= p_ordem then update public.noite set premio_ordem = null, premio_revelado = false where id = 1; end if;
  else
    if coalesce(char_length(trim(p_premio->>'categoria')), 0) not between 1 and 120 then return jsonb_build_object('ok', false, 'erro', 'Escreva o nome da categoria (até 120 letras)'); end if;
    if jsonb_typeof(v_ind) <> 'array' or jsonb_array_length(v_ind) > 15 then return jsonb_build_object('ok', false, 'erro', 'São no máximo 15 indicados'); end if;
    if exists (select 1 from jsonb_array_elements(v_ind) x where coalesce(char_length(trim(x->>'nome')), 0) not between 1 and 60) then
      return jsonb_build_object('ok', false, 'erro', 'Todo indicado precisa de nome (até 60 letras)');
    end if;
    if exists (select 1 from jsonb_array_elements(v_ind) x where x->>'imagem' is not null
               and (char_length(x->>'imagem') > 200000 or x->>'imagem' !~ '^data:image/(png|webp);base64,[A-Za-z0-9+/=]+$')) then
      return jsonb_build_object('ok', false, 'erro', 'Uma das imagens não serve');
    end if;
    select coalesce(jsonb_agg(jsonb_build_object('nome', trim(x->>'nome'), 'imagem', x->>'imagem', 'apelido', left(x->>'apelido', 24)) order by i), '[]'::jsonb)
      into v_limpo from jsonb_array_elements(v_ind) with ordinality as t(x, i);
    if (select count(distinct lower(x->>'nome')) from jsonb_array_elements(v_limpo) x) < jsonb_array_length(v_limpo) then
      return jsonb_build_object('ok', false, 'erro', 'Há dois indicados com o mesmo nome');
    end if;
    if exists (select 1 from jsonb_array_elements_text(v_venc) v where not exists (select 1 from jsonb_array_elements(v_limpo) x where x->>'nome' = trim(v))) then
      return jsonb_build_object('ok', false, 'erro', 'Quem vence precisa ser um dos indicados');
    end if;
    -- sem repetição e na ordem dos indicados
    select coalesce(jsonb_agg(x->>'nome' order by i), '[]'::jsonb) into v_venc
      from jsonb_array_elements(v_limpo) with ordinality as t(x, i) where x->>'nome' in (select trim(v) from jsonb_array_elements_text(v_venc) v);
    insert into public.premios (ordem, categoria, vencedor, vencedores, indicados) values (p_ordem, trim(p_premio->>'categoria'), v_venc->>0, v_venc, v_limpo)
      on conflict (ordem) do update set categoria = excluded.categoria, vencedor = excluded.vencedor, vencedores = excluded.vencedores, indicados = excluded.indicados;
    if v_venc = '[]' and n.premio_ordem = p_ordem then update public.noite set premio_revelado = false where id = 1; end if;
  end if;
  update public.noite set versao = versao + 1 where id = 1;
  return jsonb_build_object('ok', true);
end $$;

-- Todos entregaram? Então a abertura começa sozinha.
create or replace function public._todos_entregaram()
returns boolean language sql stable security definer set search_path = ''
as $$
  select exists (select 1 from public.sorteio)
     and not exists (select 1 from public.sorteio s left join public.presentes p on p.autor_id = s.de_id where not coalesce(p.na_arvore, false));
$$;

-- Igual à do 02, mais o começo automático. O "for update" faz os dois últimos
-- presentes, se chegarem juntos, passarem um de cada vez.
create or replace function public.por_na_arvore(p_token uuid, p_sim boolean)
returns boolean
language plpgsql security definer set search_path = ''
as $$
declare v_etapa text; v_achou boolean;
begin
  select etapa into v_etapa from public.noite where id = 1 for update;
  update public.presentes set na_arvore = coalesce(p_sim, false) where autor_id = public._quem(p_token);
  v_achou := found;
  if v_achou and p_sim and v_etapa = 'embrulho' and public._todos_entregaram() then
    update public.noite set etapa = 'abertura', versao = versao + 1 where id = 1;
  end if;
  return v_achou;
end $$;

-- Faz a RODA do 02 com estas pessoas (e os bonecos, se houver): cada um tira o
-- próximo, e o último tira o primeiro. Os bonecos já entregam o presente.
create or replace function public._fazer_sorteio(p_ids jsonb)
returns void
language plpgsql security definer set search_path = ''
as $$
declare v_ids int[]; v_total int;
begin
  select array_agg(p.id order by gen_random_uuid()) into v_ids from public.participantes p
    where p.teste or p.id in (select x::int from jsonb_array_elements_text(coalesce(p_ids, '[]'::jsonb)) x);
  v_total := coalesce(array_length(v_ids, 1), 0);
  if v_total < 3 then raise exception 'Precisa de pelo menos 3 pessoas'; end if;
  delete from public.sorteio where true;
  delete from public.presentes where true;
  insert into public.sorteio (de_id, para_id) select v_ids[i], v_ids[i % v_total + 1] from generate_series(1, v_total) i;
  insert into public.presentes (autor_id, embrulho, mensagem, na_arvore)
    select p.id, jsonb_build_object('formato', (array['cubo','larga','alta','armario'])[1 + p.id % 4], 'papel', (array['azul','rosa','verde','roxo','creme'])[1 + p.id % 5],
             'estampa', (array['bolinhas','listras','flocos','xadrez'])[1 + p.id % 4], 'fita', (array['dourada','vermelha','branca'])[1 + p.id % 3]),
           'Presente de teste do ' || p.nome || '. Feliz Natal!', true
    from public.participantes p where p.teste;
end $$;

-- Todos os botões do apresentador passam por aqui. "p_versao" é a versão que a
-- tela dele mostrava: se já mudou (clique duplo, ou os dois organizadores
-- apertando juntos), a ação é recusada em vez de pular uma categoria.
create or replace function public.noite_acao(p_token uuid, p_versao int, p_acao text, p_dados jsonb default '{}')
returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  n public.noite;
  v_prox int; v_nome text;
begin
  if not public._organizador(p_token) then return jsonb_build_object('ok', false, 'erro', 'Só organizadores'); end if;
  select * into n from public.noite where id = 1 for update;
  if n.versao is distinct from p_versao then return jsonb_build_object('ok', false, 'erro', 'desatualizado'); end if;

  case p_acao
  when 'etapa' then
    if p_dados->>'etapa' in ('embrulho', 'abertura') and not exists (select 1 from public.sorteio) then
      if not n.teste then raise exception 'Faça o sorteio primeiro'; end if;
      perform public._fazer_sorteio(p_dados->'ids'); -- no teste dá para pular direto
      n.sorteio_n := n.sorteio_n + 1;
    end if;
    if n.teste then -- pular para uma fase recomeça ela do zero
      if p_dados->>'etapa' = 'premiacao' then n.premio_ordem := null; n.premio_revelado := false; end if;
      if p_dados->>'etapa' = 'abertura' then n.vez_id := null; n.vez_aberta := false; update public.sorteio set revelado = false where true; end if;
      if p_dados->>'etapa' = 'embrulho' then n.termina_em := null; end if;
      if p_dados->>'etapa' = 'sorteio' then
        delete from public.sorteio where true; delete from public.presentes where true;
        n.sorteio_n := n.sorteio_n + 1; n.vez_id := null; n.vez_aberta := false;
      end if;
    end if;
    n.etapa := p_dados->>'etapa';
    if n.etapa = 'embrulho' and (n.termina_em is null or n.termina_em < now()) then n.termina_em := now() + interval '15 minutes'; end if;

  when 'premio_proximo' then
    if n.premio_ordem is not null and not n.premio_revelado then raise exception 'Revele esta categoria antes'; end if;
    select min(ordem) into v_prox from public.premios where ordem > coalesce(n.premio_ordem, 0);
    if v_prox is null then raise exception 'Não há mais categorias'; end if;
    n.premio_ordem := v_prox; n.premio_revelado := false;
  when 'premio_revelar' then
    if n.premio_ordem is null then raise exception 'Mostre uma categoria antes'; end if;
    if n.teste then
      -- de cada três sorteios de teste, mais ou menos um dá empate
      select coalesce(jsonb_agg(s.nome), '["Vencedor de teste"]') into n.vencedores_teste from (
        select x->>'nome' as nome from public.premios pr, jsonb_array_elements(pr.indicados) x where pr.ordem = n.premio_ordem
        order by gen_random_uuid() limit (case when random() < 0.35 then 2 else 1 end)) s;
    elsif (select vencedores from public.premios where ordem = n.premio_ordem) = '[]' then raise exception 'Marque o vencedor desta categoria no Moderador'; end if;
    n.premio_revelado := true;
  when 'premio_voltar' then -- um passo atrás, para desfazer um clique errado
    if n.premio_revelado then n.premio_revelado := false;
    else
      select max(ordem) into n.premio_ordem from public.premios where ordem < n.premio_ordem;
      n.premio_revelado := n.premio_ordem is not null;
    end if;

  when 'sortear' then
    if exists (select 1 from public.sorteio) and not coalesce((p_dados->>'refazer')::boolean, false) then raise exception 'O sorteio já foi feito'; end if;
    perform public._fazer_sorteio(p_dados->'ids');
    n.etapa := 'sorteio'; n.sorteio_n := n.sorteio_n + 1; n.vez_id := null; n.vez_aberta := false; n.termina_em := null;

  when 'incluir', 'tirar' then
    if exists (select 1 from public.sorteio where revelado) then raise exception 'Os presentes já começaram a ser abertos'; end if;
    select nome into v_nome from public.participantes where id = (p_dados->>'id')::int;
    if p_acao = 'incluir' then perform public.incluir_no_sorteio(v_nome); else perform public.tirar_do_sorteio(v_nome); end if;
    if p_acao = 'tirar' and n.vez_id = (p_dados->>'id')::int then n.vez_id := null; end if;
    if p_acao = 'tirar' and n.etapa = 'embrulho' and public._todos_entregaram() then n.etapa := 'abertura'; end if; -- só faltava essa pessoa

  when 'mais_tempo' then
    n.termina_em := greatest(coalesce(n.termina_em, now()), now()) + interval '5 minutes';

  when 'vez_proxima' then
    if n.vez_id is not null and not n.vez_aberta then raise exception 'Abra este presente antes'; end if;
    -- quem acabou de receber é o próximo a entregar
    select s.para_id into v_prox from public.sorteio s join public.sorteio x on x.de_id = s.para_id and not x.revelado where s.de_id = n.vez_id;
    if v_prox is null then select de_id into v_prox from public.sorteio where not revelado order by gen_random_uuid() limit 1; end if;
    n.vez_id := v_prox; n.vez_aberta := false;
  when 'vez_abrir' then
    if n.vez_id is null then raise exception 'Chame alguém antes'; end if;
    update public.sorteio set revelado = true where de_id = n.vez_id;
    n.vez_aberta := true;

  when 'zerar', 'teste' then
    -- some o sorteio e os presentes; ficam categorias, vencedores e cadastros
    delete from public.sorteio where true;
    delete from public.presentes where true;
    n.etapa := 'chegada'; n.termina_em := null; n.premio_ordem := null; n.premio_revelado := false; n.vencedores_teste := '[]';
    n.sorteio_n := n.sorteio_n + 1; n.vez_id := null; n.vez_aberta := false;
    if p_acao = 'teste' then
      n.teste := coalesce((p_dados->>'ligar')::boolean, false);
      delete from public.participantes where teste;
      if n.teste then -- lote negativo: não ocupa terreno na vila. O código é impossível de digitar.
        insert into public.participantes (nome, codigo_hash, lote, teste, avatar)
          select 'Boneco ' || i, extensions.crypt(gen_random_uuid()::text, extensions.gen_salt('bf', 4)), -i, true,
            jsonb_build_object('madeira', (array['azul','rosa','verde','branco','pinho'])[i], 'gorro', (array['rena','cartola','estrela','verde','azul'])[i], 'acessorio', (array['gravata','oculos','luzinhas','guirlanda','cachecol'])[i])
          from generate_series(1, 5) i;
      end if;
    end if;
  else
    raise exception 'Ação desconhecida';
  end case;

  update public.noite set versao = n.versao + 1, etapa = n.etapa, termina_em = n.termina_em, premio_ordem = n.premio_ordem,
    premio_revelado = n.premio_revelado, sorteio_n = n.sorteio_n, vez_id = n.vez_id, vez_aberta = n.vez_aberta,
    teste = n.teste, vencedores_teste = n.vencedores_teste where id = 1;
  return jsonb_build_object('ok', true);
exception
  when raise_exception then return jsonb_build_object('ok', false, 'erro', sqlerrm);
  when check_violation then return jsonb_build_object('ok', false, 'erro', 'Etapa inválida');
end $$;

-- ---------- Permissões ----------
revoke execute on function
  public.noite_estado(uuid), public.presente_aberto(uuid), public.presentes_da_arvore(uuid), public._organizador(uuid),
  public._todos_entregaram(), public._fazer_sorteio(jsonb), public.premio_indicados(uuid), public.por_na_arvore(uuid, boolean),
  public.listar_premios(uuid), public.salvar_premio(uuid, int, jsonb), public.noite_acao(uuid, int, text, jsonb)
from public, anon, authenticated;

grant execute on function
  public.noite_estado(uuid), public.presente_aberto(uuid), public.presentes_da_arvore(uuid), public.premio_indicados(uuid), public.por_na_arvore(uuid, boolean),
  public.listar_premios(uuid), public.salvar_premio(uuid, int, jsonb), public.noite_acao(uuid, int, text, jsonb)
to anon, authenticated;
