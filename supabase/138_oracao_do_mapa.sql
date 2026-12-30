-- 138 · Oração do Mapa da Vida: guia no site (guia.html?g=oracao-do-mapa) com o vídeo da Mara. Rodar depois do 131.
-- O vídeo é do YouTube, "não listado": a administração cola o link na própria página do guia, e ele só chega para quem tem acesso.
-- O texto do guia não fica aqui (este arquivo é público): é a entrega paga, em conteudo/produtos/oracao-do-mapa/.
-- Pode rodar de novo. Se rodar o 131 outra vez, rode este em seguida (os dois criam a função meu_guia).
alter table public.guias add column if not exists video text check (video is null or video ~ '^[A-Za-z0-9_-]{11}$');

create or replace function public.meu_guia(p_slug text)
returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object('nome', p.nome, 'para_todos', g.para_todos, 'para_astrologia', g.para_astrologia,
                            'grupo', g.grupo_whatsapp, 'video', g.video, 'admin', public.sou_admin())
    from public.guias g join public.produtos p on p.id = g.produto_id
   where g.slug = p_slug and (public.sou_admin() or public.posso_acessar_produto(p.id));
$$;
revoke execute on function public.meu_guia(text) from public, anon;
grant  execute on function public.meu_guia(text) to authenticated;

create or replace function public.definir_video_do_guia(p_slug text, p_video text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not coalesce(public.sou_admin(), false) then raise exception 'Somente a administração pode mudar o vídeo.'; end if;
  if nullif(trim(p_video), '') is not null and trim(p_video) !~ '^[A-Za-z0-9_-]{11}$' then
    raise exception 'Cole o link do vídeo no YouTube.';
  end if;
  update public.guias set video = nullif(trim(p_video), ''), atualizado_em = now() where slug = p_slug;
end $$;
revoke execute on function public.definir_video_do_guia(text, text) from public, anon;
grant  execute on function public.definir_video_do_guia(text, text) to authenticated;

-- PARTE 2 · O produto à venda, agora como vivência (Felipe, 30/12/2026): R$ 35,90, e incluído para Membro Fundador e Constelação (fora_dos_planos = false).
update public.produtos set
  descricao = 'Um vídeo da Mara Muniz e um guia para você criar a sua oração para a vida e a sua oração para o ano, com palavras que nascem do seu mapa.',
  slogan = 'Uma oração feita com as suas palavras.',
  nivel = 'pago', tipo = 'vivencia', status = 'disponivel', ativo = true, previsao = null, inscricoes_abertas = false,
  preco_centavos = 3590, preco_membro_centavos = null, preco_presente_membro_centavos = null,
  permite_presente = true, fora_dos_planos = false,
  arquivo_caminho = null, link_acesso = 'guia.html?g=oracao-do-mapa',
  pagina = $md$## Uma oração que tem a sua voz

Muita gente aprendeu a orar repetindo palavras prontas. Elas têm a sua beleza. Mas e se, uma vez, as palavras fossem suas?

Orar é fazer uma pausa e entrar em sintonia com o que há de verdadeiro dentro de você. Com Deus, com o seu anjo, com o seu Eu Superior: você fala do seu jeito, com quem faz sentido para você.

> Você vai criar a sua oração, e as palavras vão nascer do seu mapa.

## O que você recebe

- **O vídeo completo da Mara Muniz**, com cerca de 5 minutos, em que ela explica o que é orar e conduz você passo a passo
- **Duas orações**: uma para a vida, com o seu Mapa da Vida, e uma para o ano, com o seu Mapa do Ano. Faça uma ou as duas
- **As suas palavras**: a partir dos seus dados de nascimento, mostramos as palavras que falam da sua vida interior, e você escolhe as que fazem sentido
- **A área da vida para olhar com mais atenção**, indicada pelo seu mapa
- **A oração montada**, que você pode mudar do seu jeito
- **Um PDF com o seu nome**, para deixar na cabeceira
- **Um grupo no WhatsApp**, só para quem tem a Oração: fazemos juntos, e a nossa equipe tira as suas dúvidas

O guia tem duas leituras: uma para todos, em linguagem simples, e outra para astrólogos ou estudantes de astrologia.

## Como funciona

1. Confira os seus dados de nascimento na Minha área. A hora é importante para a indicação ser a sua. Para a oração do ano, diga também onde você passou o último aniversário.
2. Assista ao vídeo em um lugar tranquilo.
3. Escolha as suas palavras. Pode ser mais de uma.
4. Leia a sua oração em voz alta, pelos dias que quiser. A da vida vale para sempre, e a do ano, de um aniversário ao outro.

Se você não sabe a hora em que nasceu, também dá para fazer: o guia ajuda você a escolher.

## Para quem é

Para quem quer um momento de paz no dia, com qualquer crença ou sem nenhuma religião.

É um convite ao autoconhecimento. A oração traz conforto e não substitui a ajuda de um médico ou de um psicólogo.$md$
where slug = 'oracao-do-mapa';
notify pgrst, 'reload schema';
