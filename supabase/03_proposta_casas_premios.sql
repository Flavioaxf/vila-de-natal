-- =====================================================================
-- VILA DE NATAL · 03 · PROPOSTA para casas e premiações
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

-- Item 3: a votação é no Google Forms, então não existe tabela de votos.
-- O vencedor só é entregue ao site depois de "revelada_em" ser preenchido,
-- senão alguém curioso acharia o resultado antes da hora.
create table if not exists public.premiacoes (
  id           int generated always as identity primary key,
  ordem        int not null unique,
  categoria    text not null,
  vencedor_id  int references public.participantes(id) on delete set null,
  revelada_em  timestamptz
);

alter table public.casas      enable row level security;
alter table public.recados    enable row level security;
alter table public.premiacoes enable row level security;
revoke all on public.casas, public.recados, public.premiacoes from anon, authenticated;
