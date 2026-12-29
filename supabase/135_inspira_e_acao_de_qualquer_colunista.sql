-- 135: Inspira e Ação podem ser de qualquer colunista (Felipe, 29/12/2026)
-- A lista pública de vídeos passa a dizer quem gravou (nome e foto do perfil público).
-- Só aparece o nome de quem está no Quem somos. Pode rodar mais de uma vez.
begin;

drop function if exists public.videos_publicados(integer);
create function public.videos_publicados(p_limite integer default 300)
returns table (serie_id uuid, serie text, modelo text, titulo text, dia date, youtube text, instagram text, tiktok text, texto text, id uuid,
               autor text, autor_foto text)
language sql stable security definer set search_path = public as $$
  select s.id, s.nome, s.modelo, v.titulo, coalesce(v.dia, v.prazo, v.atualizado_em::date),
         v.youtube, v.instagram, v.tiktok, v.texto, v.id, p.nome, p.foto_url
    from public.videos_pedidos v
    join public.videos_series s on s.id = v.serie_id
    left join public.perfis_publicos p on p.cliente_id = v.responsavel_id and p.no_quem_somos
   where v.status = 'publicado' and v.tipo = 'video'
     and (v.youtube <> '' or v.instagram <> '' or v.tiktok <> '')
   order by coalesce(v.dia, v.prazo, v.atualizado_em::date) desc
   limit least(coalesce(p_limite, 300), 500);
$$;
revoke execute on function public.videos_publicados(integer) from public;
grant  execute on function public.videos_publicados(integer) to anon, authenticated;

commit;

notify pgrst, 'reload schema';

-- Conferência: deve dar "true"
select pg_get_function_result('public.videos_publicados(integer)'::regprocedure) like '%autor_foto%' as videos_com_autor;
