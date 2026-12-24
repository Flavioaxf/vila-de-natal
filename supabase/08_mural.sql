-- =====================================================================
-- VILA DE NATAL · 08 · mural de recordações
-- Rode depois do 03. Pode rodar de novo sem perder as fotos.
--
-- As fotos ficam aqui, e não no site, porque o site é público. Só recebe
-- quem entrou com o código; só organizador põe e tira.
-- O zerar_para_a_festa() não mexe no mural.
-- =====================================================================

create table if not exists public.mural (
  id      int generated always as identity primary key,
  mini    text not null,           -- a que aparece no quadro
  foto    text not null,           -- a grande, baixada só no clique
  largura int not null check (largura between 1 and 10000),
  altura  int not null check (altura between 1 and 10000)
);
create unique index if not exists mural_sem_repetir on public.mural (md5(foto));
alter table public.mural enable row level security;
revoke all on public.mural from anon, authenticated;

-- A lista é leve: só número e formato de cada foto.
create or replace function public.mural_lista(p_token uuid)
returns jsonb language sql stable security definer set search_path = ''
as $$
  select case when public._quem(p_token) is not null then
    (select coalesce(jsonb_agg(jsonb_build_object('id', id, 'l', largura, 'a', altura) order by id), '[]'::jsonb) from public.mural) end;
$$;

-- As miniaturas pedidas, até 12 por vez.
create or replace function public.mural_minis(p_token uuid, p_ids int[])
returns jsonb language sql stable security definer set search_path = ''
as $$
  select case when public._quem(p_token) is not null then
    (select coalesce(jsonb_agg(jsonb_build_object('id', id, 'mini', mini) order by id), '[]'::jsonb) from public.mural where id = any (p_ids[1:12])) end;
$$;

create or replace function public.mural_foto(p_token uuid, p_id int)
returns text language sql stable security definer set search_path = ''
as $$ select foto from public.mural where id = p_id and public._quem(p_token) is not null; $$;

create or replace function public.mural_por(p_token uuid, p_mini text, p_foto text, p_largura int, p_altura int)
returns jsonb language plpgsql security definer set search_path = ''
as $$
declare
  v_forma constant text := '^data:image/(png|webp|jpeg);base64,[A-Za-z0-9+/]+=*$';
  v_id int;
begin
  if not public._organizador(p_token) then return jsonb_build_object('ok', false, 'erro', 'Só os organizadores mexem no mural'); end if;
  if p_mini is null or p_foto is null or length(p_mini) > 120000 or length(p_foto) > 900000 or p_mini !~ v_forma or p_foto !~ v_forma
     or p_largura is null or p_altura is null or p_largura not between 1 and 10000 or p_altura not between 1 and 10000 then
    return jsonb_build_object('ok', false, 'erro', 'Uma das fotos não serve para o mural');
  end if;
  if (select count(*) from public.mural) >= 150 then return jsonb_build_object('ok', false, 'erro', 'O mural está cheio: cabem 150 fotos'); end if;
  insert into public.mural (mini, foto, largura, altura) values (p_mini, p_foto, p_largura, p_altura)
    on conflict (md5(foto)) do nothing returning id into v_id;
  return jsonb_build_object('ok', true, 'repetida', v_id is null);
end $$;

create or replace function public.mural_tirar(p_token uuid, p_id int)
returns jsonb language plpgsql security definer set search_path = ''
as $$
begin
  if not public._organizador(p_token) then return jsonb_build_object('ok', false, 'erro', 'Só os organizadores mexem no mural'); end if;
  delete from public.mural where id = p_id;
  return jsonb_build_object('ok', true);
end $$;

-- ---------- Permissões ----------
revoke execute on function public.mural_lista(uuid), public.mural_minis(uuid, int[]), public.mural_foto(uuid, int),
  public.mural_por(uuid, text, text, int, int), public.mural_tirar(uuid, int) from public, anon, authenticated;
grant execute on function public.mural_lista(uuid), public.mural_minis(uuid, int[]), public.mural_foto(uuid, int),
  public.mural_por(uuid, text, text, int, int), public.mural_tirar(uuid, int) to anon, authenticated;
