-- =====================================================================
-- VILA DE NATAL · 04 · PROPOSTA para decorar casas e deixar recados
-- Ainda não precisa rodar: o site não usa estas tabelas. As funções que
-- leem e escrevem nelas entram junto com cada funcionalidade.
-- =====================================================================

-- Item 2: uma casa por participante (o terreno já está em participantes.lote)
create table if not exists public.casas (
  dono_id    int primary key references public.participantes(id) on delete cascade,
  fachada    jsonb not null default '{}',   -- cor da parede, telhado, luzinhas...
  decoracao  jsonb not null default '[]'    -- lista de {item, x, y}
);

create table if not exists public.recados (
  id        bigint generated always as identity primary key,
  casa_id   int not null references public.casas(dono_id) on delete cascade,
  autor_id  int not null references public.participantes(id) on delete cascade,
  texto     text not null check (char_length(texto) between 1 and 200),
  criado_em timestamptz not null default now()
);
create index if not exists recados_por_casa on public.recados (casa_id, criado_em desc);

alter table public.casas      enable row level security;
alter table public.recados    enable row level security;
revoke all on public.casas, public.recados from anon, authenticated;
