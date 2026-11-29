-- =====================================================================
-- 047 — Página de vídeos (entreestrelas.com/videos)
-- Lista pública dos vídeos das séries que já foram postados (com link do YouTube, Instagram ou TikTok).
-- Cada série vira uma aba na página. Rode no SQL Editor. Pode rodar de novo.
-- =====================================================================

create or replace function public.videos_publicados(p_limite integer default 300)
returns table (serie_id uuid, serie text, modelo text, titulo text, dia date, youtube text, instagram text, tiktok text, texto text)
language sql stable security definer set search_path = public as $$
  select s.id, s.nome, s.modelo, v.titulo, coalesce(v.dia, v.prazo, v.atualizado_em::date),
         v.youtube, v.instagram, v.tiktok, v.texto
    from public.videos_pedidos v
    join public.videos_series s on s.id = v.serie_id
   where v.status = 'publicado' and v.tipo = 'video'
     and (v.youtube <> '' or v.instagram <> '' or v.tiktok <> '')
   order by coalesce(v.dia, v.prazo, v.atualizado_em::date) desc
   limit least(coalesce(p_limite, 300), 500);
$$;
revoke execute on function public.videos_publicados(integer) from public;
grant  execute on function public.videos_publicados(integer) to anon, authenticated;

notify pgrst, 'reload schema';

-- Conferência: deve mostrar a função
select proname from pg_proc where proname = 'videos_publicados';
