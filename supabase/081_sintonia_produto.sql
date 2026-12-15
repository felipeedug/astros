-- 081 · Sintonia vira produto da trilha "Comece agora" (O que oferecemos)
-- Avaliação de autoconhecimento aberta a todos, sem login: entreestrelas.com/sintonia
-- tipo 'ferramenta' + nivel 'aberto' = aparece em Comece agora.
-- A ilustração entra depois (images/ofertas/sintonia.webp); até lá aparece o ícone de estrela.

insert into public.produtos (slug, nome, descricao, slogan, link_acesso, ativo, ordem, nivel, icone, status, tipo, pagina)
values (
  'sintonia',
  'Sintonia',
  'A nossa avaliação de autoconhecimento: 12 situações do dia a dia e, no final, o seu Índice de Sintonia.',
  'O quanto você se escuta?',
  'sintonia/',
  true,
  10,
  'aberto',
  'estrela',
  'disponivel',
  'ferramenta',
  $md$## O que é

O Sintonia é a avaliação de autoconhecimento do Entre Estrelas. São 12 situações do dia a dia, como uma conversa difícil, uma decisão no trabalho ou um dia corrido, e você escolhe o que mais combina com você.

Não existe resposta certa: vale a que é a sua cara.

## O que você recebe

- O seu **Índice de Sintonia**, em percentual
- As áreas da sua vida que você ainda pode explorar
- O resultado também no seu e-mail

## Como funciona

- Leva poucos minutos
- Não precisa de cadastro: é só começar
- Daqui a 3 meses, refaça e veja o quanto você evoluiu

No final, dá para desafiar alguém no WhatsApp a fazer também.$md$
)
on conflict (slug) do update set
  nome = excluded.nome, descricao = excluded.descricao, slogan = excluded.slogan,
  link_acesso = excluded.link_acesso, ativo = true, ordem = excluded.ordem, nivel = excluded.nivel,
  icone = excluded.icone, status = excluded.status, tipo = excluded.tipo, pagina = excluded.pagina;

-- Conferir
select slug, nome, tipo, nivel, status, ordem, link_acesso from public.produtos
where nivel in ('aberto', 'cadastro') and tipo <> 'formacao' order by ordem;
