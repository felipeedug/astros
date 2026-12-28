-- 126 · Página da Mara: a foto do alto passa a ser a mesma do Quem somos
-- (a de campanha, images/especialistas/mara.jpg, segue no convite dela e no card do WhatsApp).
-- Pode rodar mais de uma vez.
update public.paginas_especialistas set foto_capa = null where endereco = 'mara';

-- Conferência: deve aparecer Participante-Mara.jpeg
select p.foto_url from public.paginas_especialistas e join public.perfis_publicos p on p.cliente_id = e.cliente_id
 where e.endereco = 'mara' and e.foto_capa is null;
