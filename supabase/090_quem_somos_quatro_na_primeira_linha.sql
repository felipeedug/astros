-- =====================================================================
-- 090 · Quem somos: Felipe, Mara, Ana Lia e Jussara na linha de cima
-- • Ordem fixa: 1 = Felipe, 2 = Mara, 3 = Ana Lia, 4 = Jussara.
--   Os quatro primeiros ficam lado a lado na primeira linha do Quem somos.
-- • Todo o resto fica com 100 e sai embaixo, em ordem alfabética pelo nome.
--   Quem entrar depois já cai no lugar certo.
-- Rode no SQL Editor depois do 088. Pode rodar de novo.
-- =====================================================================

update public.perfis_publicos set ordem = 100, atualizado_em = now() where ordem <> 100;
update public.perfis_publicos set ordem = 1, atualizado_em = now() where nome = 'Felipe Gonçalves';
update public.perfis_publicos set ordem = 2, atualizado_em = now() where nome = 'Mara Muniz';
update public.perfis_publicos set ordem = 3, atualizado_em = now() where nome = 'Ana Lia Vandoni';
update public.perfis_publicos set ordem = 4, atualizado_em = now() where nome = 'Jussara Macedo';

-- A agenda das especialistas segue a mesma ordem
select public.copiar_perfil_para_especialista(cliente_id) from public.perfis_publicos;

-- Conferir: a ordem em que aparecem no Quem somos
select nome from public.perfis_do_quem_somos();
