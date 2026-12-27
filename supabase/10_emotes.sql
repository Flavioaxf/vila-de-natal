-- =====================================================================
-- VILA DE NATAL · 10 · emotes novos na loja da Dona Cômoda
-- Rode depois do 04. Pode rodar de novo sem perder dados: só mexe nos preços
-- destes quinze itens. Moedas, compras e todo o resto ficam como estão.
-- =====================================================================
insert into public.itens (id, preco) values
  ('dedo', 8), ('nivel', 8), ('travar', 6), ('fimdejogo', 8), ('decepcao', 5), ('pipoca', 6), ('quadril', 6),
  -- em dupla e em trio (ver js/juntos.js): só quem chama precisa comprar
  ('toca', 5), ('abraco', 5), ('maos', 6), ('duelo', 12), ('fusao', 12),
  ('esquadrao', 12), ('piramide', 8), ('ensaio', 10)
on conflict (id) do update set preco = excluded.preco;

-- Confere: tem de aparecer 15.
select count(*) as emotes_na_loja from public.itens
where id in ('dedo','nivel','travar','fimdejogo','decepcao','pipoca','quadril',
             'toca','abraco','maos','duelo','fusao','esquadrao','piramide','ensaio');
