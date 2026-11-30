-- =====================================================================
-- 052 — Correção de segurança da foto de perfil (corrige o 050)
-- • remover_foto_de: a conferência do 050 não barrava ninguém, e qualquer
--   pessoa logada conseguiria tirar a foto de outra. Agora só funciona
--   aqui no SQL Editor.
-- • salvar_minha_foto: só aceita foto guardada no nosso Supabase, na pasta
--   da própria pessoa (antes dava para apontar para outro site).
-- • Desmarca as autorizações dadas automaticamente: a foto só aparece no
--   "Quem somos" depois que a própria pessoa marcar a opção.
-- Rode UMA vez: se rodar de novo, desmarca também quem já autorizou.
-- =====================================================================

create or replace function public.remover_foto_de(p_email text)
returns text language plpgsql security definer set search_path = public as $$
declare n int;
begin
  update public.clientes set foto_url = null, foto_publica = false where lower(email) = lower(trim(p_email));
  get diagnostics n = row_count;
  return case when n > 0 then 'Foto removida.' else 'Não achei esse e-mail.' end;
end $$;
revoke execute on function public.remover_foto_de(text) from public, anon, authenticated;

create or replace function public.salvar_minha_foto(p_url text, p_publica boolean)
returns void language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'Entre para salvar sua foto.'; end if;
  if nullif(p_url, '') is not null
     and p_url !~ ('^https://tnvzvexolyrrzhoftknp\.supabase\.co/storage/v1/object/public/fotos/'
                   || auth.uid()::text || '/[0-9]+\.(webp|jpg)$') then
    raise exception 'Foto inválida.';
  end if;
  update public.clientes
     set foto_url = nullif(p_url, ''),
         foto_publica = coalesce(p_publica, false) and nullif(p_url, '') is not null
   where user_id = auth.uid();
end $$;
revoke execute on function public.salvar_minha_foto(text, boolean) from public, anon;
grant execute on function public.salvar_minha_foto(text, boolean) to authenticated;

update public.clientes set foto_publica = false where foto_publica;

notify pgrst, 'reload schema';

-- Conferência: precisa dar "false" (ninguém logado no site consegue remover fotos)
select has_function_privilege('authenticated', 'public.remover_foto_de(text)', 'execute') as logado_consegue_remover;
