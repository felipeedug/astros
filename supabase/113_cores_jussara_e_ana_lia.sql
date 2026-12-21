-- =====================================================================
-- 113 · Páginas da Jussara e da Ana Lia: cada uma com a sua cor
--
-- Jussara = terracota, Ana Lia = azul-petróleo claro (escolha do Felipe, 20/12/2026).
-- Antes, sem cor própria, as duas usavam o marrom de reserva do modelo.
-- Só muda a cor. Não muda a situação da página (em preparação ou no ar)
-- nem os textos. Rode no SQL Editor depois do 105. Pode rodar de novo.
-- =====================================================================
update public.paginas_especialistas e
   set tema = v.tema
  from (values ('Jussara Macedo', 'terracota'), ('Ana Lia Vandoni', 'petroleo-claro')) as v(nome, tema)
  join public.perfis_publicos p on p.nome = v.nome
 where e.cliente_id = p.cliente_id;

-- Conferência: as duas linhas com a cor nova (Jussara terracota, Ana Lia petroleo-claro)
select p.nome, e.endereco, e.situacao, e.tema
  from public.paginas_especialistas e
  join public.perfis_publicos p on p.cliente_id = e.cliente_id
 where p.nome in ('Jussara Macedo', 'Ana Lia Vandoni');
