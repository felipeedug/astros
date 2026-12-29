-- 131 · Guias dentro do site (guia.html?g=NOME), no lugar do PDF: só abre para quem comprou ou tem no plano.
-- Cada guia tem duas leituras (para todos e para quem estuda astrologia) e o botão do grupo de WhatsApp de quem tem acesso.
-- O link do grupo é colado pela administração na própria página do guia. O texto dos guias não fica aqui
-- (este arquivo é público): é a entrega paga, em conteudo/produtos/. Pode rodar de novo.
create table if not exists public.guias (
  slug text primary key check (slug ~ '^[a-z0-9-]{2,40}$'),
  produto_id uuid not null references public.produtos (id) on delete cascade,
  para_todos text not null,
  para_astrologia text,
  grupo_whatsapp text check (grupo_whatsapp is null or grupo_whatsapp ~ '^https://chat\.whatsapp\.com/[A-Za-z0-9?=_&-]+$'),
  atualizado_em timestamptz not null default now()
);
alter table public.guias enable row level security;
revoke all on public.guias from public, anon, authenticated;

create or replace function public.meu_guia(p_slug text)
returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object('nome', p.nome, 'para_todos', g.para_todos, 'para_astrologia', g.para_astrologia,
                            'grupo', g.grupo_whatsapp, 'admin', public.sou_admin())
    from public.guias g join public.produtos p on p.id = g.produto_id
   where g.slug = p_slug and (public.sou_admin() or public.posso_acessar_produto(p.id));
$$;
revoke execute on function public.meu_guia(text) from public, anon;
grant  execute on function public.meu_guia(text) to authenticated;

create or replace function public.definir_grupo_do_guia(p_slug text, p_link text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not coalesce(public.sou_admin(), false) then raise exception 'Somente a administração pode mudar o grupo.'; end if;
  if nullif(trim(p_link), '') is not null and trim(p_link) !~ '^https://chat\.whatsapp\.com/[A-Za-z0-9?=_&-]+$' then
    raise exception 'Cole o link de convite do grupo, que começa com https://chat.whatsapp.com/';
  end if;
  update public.guias set grupo_whatsapp = nullif(trim(p_link), ''), atualizado_em = now() where slug = p_slug;
end $$;
revoke execute on function public.definir_grupo_do_guia(text, text) from public, anon;
grant  execute on function public.definir_grupo_do_guia(text, text) to authenticated;
notify pgrst, 'reload schema';
