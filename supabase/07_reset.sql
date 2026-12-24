-- VILA DE NATAL · 07 · deixar tudo novo para a festa
--
-- Rodar este arquivo NÃO apaga nada: ele só cria o comando. Para apagar de
-- verdade, depois do último teste e com todo mundo fora da vila:
--
--     select public.zerar_para_a_festa();
--
-- VOLTA AO ZERO: personagens (cada um monta o seu ao entrar), moedas, compras,
-- decoração das casas, sorteio, presentes, biscoitos, tabuleiro, modo teste e
-- os aparelhos conectados (todos digitam o código de novo, inclusive vocês).
-- FICA COMO ESTÁ: nomes, códigos, organizadores, categorias da premiação com
-- indicados e vencedores, e os preços das lojas.

create or replace function public.zerar_para_a_festa()
returns text
language plpgsql security definer set search_path = ''
as $$
declare v_pessoas int;
begin
  -- Tudo acontece junto: se um passo falhar, o banco desfaz os outros.
  perform public.zerar_loja();                       -- moedas, compras e casas (04)

  delete from public.sorteio where true;
  delete from public.presentes where true;
  update public.noite set versao = versao + 1, etapa = 'chegada', termina_em = null, premio_ordem = null, premio_revelado = false,
    sorteio_n = sorteio_n + 1, vez_id = null, vez_aberta = false, teste = false, vencedores_teste = '[]' where id = 1;

  delete from public.jogo_resultados where true;
  update public.jogo set n = n + 1, fase = 'nada', comeca_em = null, jogam = '{}', prontos = '{}' where id = 1;
  update public.tabuleiro set n = n + 1, passo = passo + 1, fase = 'nada', rodada = 0, estado = '{}', jogaram = '{}', jogo_n = 0,
    jogam = '{}', prontos = '{}', chegando = '{}', faltaram = '{}', ausentes = '{}', desde = clock_timestamp() where id = 1;

  delete from public.participantes where teste;      -- os bonecos do modo teste
  delete from public.sessoes where true;
  update public.participantes set avatar = null, erros = 0, bloqueado_ate = null where true;

  select count(*) into v_pessoas from public.participantes;
  return 'Tudo novo! ' || v_pessoas || ' pessoas cadastradas, ninguém montou o personagem ainda. Os códigos continuam os mesmos.';
end $$;

-- Só pelo SQL Editor: o site não consegue chamar este comando.
revoke execute on function public.zerar_para_a_festa() from public, anon, authenticated;
