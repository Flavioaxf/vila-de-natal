-- Copie para "participantes.sql" (que o Git ignora), troque os nomes e rode
-- no SQL Editor DEPOIS do 01_vila.sql. O resultado mostra o código de cada
-- pessoa uma única vez: copie na hora e mande no privado.
select * from public.cadastrar(array['Flávio', 'Ian', 'Fulana', 'Beltrano']);

-- Marca os organizadores:
update public.participantes set organizador = true where nome in ('Flávio', 'Ian');

-- Alguém perdeu o código?  select public.trocar_codigo('Fulana');
