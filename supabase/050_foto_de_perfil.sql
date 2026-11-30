-- =====================================================================
-- 050 — Foto de perfil
-- • Cada pessoa coloca a própria foto na Minha área (fica num quadradinho
--   leve, reduzido no próprio celular antes de subir).
-- • A foto só aparece no "Quem somos" (junto dos Membros Fundadores) se a
--   pessoa autorizar.
-- • Para tirar a foto de alguém (ex.: imagem inadequada), use:
--     select public.remover_foto_de('email@da.pessoa');
-- Rode no SQL Editor. Pode rodar de novo.
-- =====================================================================

alter table public.clientes add column if not exists foto_url text;
alter table public.clientes add column if not exists foto_publica boolean not null default false;

-- Pasta das fotos: pública para ver; cada pessoa só mexe na própria pasta (<id do login>/...)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('fotos', 'fotos', true, 400000, array['image/webp', 'image/jpeg', 'image/png'])
on conflict (id) do update set public = true, file_size_limit = 400000,
  allowed_mime_types = array['image/webp', 'image/jpeg', 'image/png'];

drop policy if exists fotos_ver_a_propria on storage.objects;
create policy fotos_ver_a_propria on storage.objects for select to authenticated
  using (bucket_id = 'fotos' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists fotos_enviar_a_propria on storage.objects;
create policy fotos_enviar_a_propria on storage.objects for insert to authenticated
  with check (bucket_id = 'fotos' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists fotos_trocar_a_propria on storage.objects;
create policy fotos_trocar_a_propria on storage.objects for update to authenticated
  using (bucket_id = 'fotos' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists fotos_apagar_a_propria on storage.objects;
create policy fotos_apagar_a_propria on storage.objects for delete to authenticated
  using (bucket_id = 'fotos' and (storage.foldername(name))[1] = auth.uid()::text);

-- A minha foto e a autorização
create or replace function public.minha_foto()
returns table (foto_url text, foto_publica boolean)
language sql stable security definer set search_path = public as $$
  select c.foto_url, c.foto_publica from public.clientes c where c.user_id = auth.uid() limit 1;
$$;
revoke execute on function public.minha_foto() from public, anon;
grant execute on function public.minha_foto() to authenticated;

-- Salva a foto (só aceita endereço da própria pasta) e a autorização
create or replace function public.salvar_minha_foto(p_url text, p_publica boolean)
returns void language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'Entre para salvar sua foto.'; end if;
  if nullif(p_url, '') is not null
     and p_url not like '%/storage/v1/object/public/fotos/' || auth.uid()::text || '/%' then
    raise exception 'Foto inválida.';
  end if;
  update public.clientes
     set foto_url = nullif(p_url, ''),
         foto_publica = coalesce(p_publica, false) and nullif(p_url, '') is not null
   where user_id = auth.uid();
end $$;
revoke execute on function public.salvar_minha_foto(text, boolean) from public, anon;
grant execute on function public.salvar_minha_foto(text, boolean) to authenticated;

-- Para a equipe tirar uma foto inadequada
create or replace function public.remover_foto_de(p_email text)
returns text language plpgsql security definer set search_path = public as $$
declare n int;
begin
  if not public.sou_admin() and current_user not in ('postgres', 'supabase_admin') then
    raise exception 'Só a administração pode remover fotos.';
  end if;
  update public.clientes set foto_url = null, foto_publica = false where lower(email) = lower(trim(p_email));
  get diagnostics n = row_count;
  return case when n > 0 then 'Foto removida.' else 'Não achei esse e-mail.' end;
end $$;
revoke execute on function public.remover_foto_de(text) from public, anon;
grant execute on function public.remover_foto_de(text) to authenticated;

-- Quem somos: nome dos Membros Fundadores e, de quem autorizou, a foto
drop function if exists public.fundadores_publicos();
create function public.fundadores_publicos()
returns table (nome text, foto text)
language sql stable security definer set search_path = public as $$
  with partes as (
    select distinct on (c.id) c.id,
           regexp_split_to_array(trim(regexp_replace(c.nome, '\s+', ' ', 'g')), ' ') as p,
           case when c.foto_publica then c.foto_url end as foto
      from public.clientes c
      join public.assinaturas a on a.cliente_id = c.id
     where a.plano_id = 'fundador' and a.status = 'ativa'
       and (a.fim is null or a.fim > now())
       and nullif(trim(c.nome), '') is not null
       and c.nome not like '%@%'
       and not c.ocultar_no_site
  )
  select initcap(lower(case when array_length(p, 1) > 1
                            then p[1] || ' ' || p[array_length(p, 1)]
                            else p[1] end)), foto
    from partes
   order by 1;
$$;
revoke execute on function public.fundadores_publicos() from public;
grant  execute on function public.fundadores_publicos() to anon, authenticated;

notify pgrst, 'reload schema';

-- Conferência: quantos fundadores já colocaram foto e quantos autorizaram
select count(*) filter (where foto is not null) as com_foto_no_site, count(*) as fundadores
  from public.fundadores_publicos();
