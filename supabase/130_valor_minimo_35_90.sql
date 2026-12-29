-- 130 · Valor mínimo de qualquer produto: R$ 35,90 (Felipe, 29/12/2026), o mesmo de um mês da comunidade.
-- Ajusta o que ainda está à venda abaixo disso: Tema do Ano de 2027 (era R$ 26,90).
-- Reflexão de Natal e Noites Santas já passaram ou estão no fim: ficam como estão. Pode rodar de novo.
update public.produtos set preco_centavos = 3590
 where slug = 'tema-do-ano-2027' and preco_centavos < 3590;
notify pgrst, 'reload schema';
select slug, nome, preco_centavos / 100.0 as preco, preco_presente_membro_centavos / 100.0 as membro_presenteia
  from public.produtos where ativo and (preco_centavos < 3590 or preco_presente_membro_centavos < 3590 or slug = 'tema-do-ano-2027') order by nome;
