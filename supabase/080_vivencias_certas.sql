-- 080 · Vivências certas no "O que oferecemos"
-- Vivências, por enquanto: Árvore de Natal, Santa Ceia, Noites Santas e Talismã.
-- Reflexão de Natal, Oração do Mapa da Vida e Tema do Ano de 2027 passam a ser análises.

update public.produtos
   set tipo = 'produto'
 where slug in ('reflexao-de-natal', 'oracao-do-mapa', 'tema-do-ano-2027')
   and tipo = 'vivencia';

-- Conferência: devem aparecer só as 4 vivências
select slug, nome, tipo
  from public.produtos
 where tipo in ('vivencia', 'live', 'aula')
 order by nome;
