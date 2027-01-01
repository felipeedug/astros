-- 149: NOVA, o jornal do Entre Estrelas, no catálogo (Felipe, 01/01/2027).
-- Entra em O que oferecemos → Comece agora: aberta a todos, sem login, logo depois do Sintonia.
-- Pode rodar de novo.

insert into public.produtos (slug, nome, descricao, slogan, link_acesso, ativo, ordem, nivel, icone, status, tipo, pagina)
values (
  'nova',
  'NOVA, o jornal do Entre Estrelas',
  'Artigos e vídeos para ajudar você a se conhecer melhor, escritos e gravados pelas pessoas do Entre Estrelas.',
  'Notícias de dentro de você.',
  'nova.html',
  true,
  11,
  'aberto',
  'estrela',
  'disponivel',
  'ferramenta',
  $md$## O que é

Nova é a estrela que, de repente, começa a brilhar mais. NOVA é também o nosso jornal: um lugar para ler, assistir e se conhecer melhor.

Pegue o seu café, escolha um assunto e fique à vontade.

## O que você encontra

- **Artigos** sobre emoções, relacionamentos, metas, ciclos do ano e cultura
- **Vídeos curtos**: um convite para olhar para dentro ou um passo para fazer agora
- **A coluna Hoje**: como o dia tende a estar e quando é melhor fazer uma pausa
- **Um espaço para cada colunista**, com o jeito de cada um

## Como funciona

- É aberta a todos: não precisa de cadastro para ler
- O mais novo aparece sempre no alto da página
- Gostou de um artigo? Dá para compartilhar com quem você gosta
- Quem entra no site também pode comentar$md$
)
on conflict (slug) do update set
  nome = excluded.nome, descricao = excluded.descricao, slogan = excluded.slogan, link_acesso = excluded.link_acesso,
  ativo = excluded.ativo, ordem = excluded.ordem, nivel = excluded.nivel, icone = excluded.icone,
  status = excluded.status, tipo = excluded.tipo, pagina = excluded.pagina;

notify pgrst, 'reload schema';

-- Conferência: deve aparecer 1 linha, com a NOVA
select slug, nome, nivel, tipo, ordem, ativo from public.produtos where slug = 'nova';
