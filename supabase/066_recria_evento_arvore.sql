-- Recria a live "Árvore de Natal com Raízes" (5/12, 14h30), excluída por engano no Painel em 6/12.
-- Ao excluir o evento, as inscrições dele também foram apagadas. Este script:
--   1. recria o evento com os mesmos dados do original (supabase/012), já como destaque e com a imagem;
--   2. inscreve de novo todas as pessoas que têm o produto da Árvore (compraram, ganharam ou se inscreveram).
-- Quem se inscreveu na live só pelo botão da Agenda, sem ter o produto, não dá para recuperar daqui.
-- Os links da live e da gravação você coloca depois no Painel → Agenda.
-- Pode rodar mais de uma vez: não duplica.

insert into public.eventos (titulo, descricao, tipo, inicio, duracao_min, publico, inscricoes_abertas, ativo, produto_id, destaque, imagem)
select 'Árvore de Natal com Raízes', 'Live com a equipe do Entre Estrelas e o Ritual de Renovação.', 'live',
       '2026-12-05 14:30:00-03', 90, 'cadastro', false, true, p.id, true, 'natal-2026'
from public.produtos p
where p.slug = 'natal-2026'
  and not exists (select 1 from public.eventos e where e.produto_id = p.id and e.titulo = 'Árvore de Natal com Raízes');

insert into public.inscricoes_eventos (cliente_id, evento_id)
select distinct i.cliente_id, e.id
from public.inscricoes i
join public.produtos p on p.id = i.produto_id and p.slug = 'natal-2026'
join public.eventos e on e.produto_id = p.id and e.titulo = 'Árvore de Natal com Raízes'
on conflict (cliente_id, evento_id) do nothing;

-- Confere: o evento e quantas pessoas voltaram a ficar inscritas
select e.titulo, e.inicio, count(ie.id) as inscritos
from public.eventos e
left join public.inscricoes_eventos ie on ie.evento_id = e.id
where e.titulo = 'Árvore de Natal com Raízes'
group by e.id, e.titulo, e.inicio;
