-- =====================================================================
-- 042 — Equipe de conteúdo = administração + parceiras
-- O perfil "astróloga" fica reservado para o produto das astrólogas (mapas e ferramentas).
-- Quem escreve, aprova e grava vídeos e textos agora é a administração e quem está marcada
-- como parceira no Painel.
-- Rode no SQL Editor depois do 041. Pode rodar de novo.
-- =====================================================================

create or replace function public.sou_equipe()
returns boolean language sql stable security definer set search_path = public as $$
  select public.sou_admin()
      or coalesce((select parceiro from public.clientes where id = public.meu_cliente_id()), false);
$$;
grant execute on function public.sou_equipe() to authenticated;

-- Biblioteca de roteiros: mesma equipe
drop policy if exists "equipe cuida dos roteiros" on public.roteiros_modelos;
create policy "equipe cuida dos roteiros" on public.roteiros_modelos for all
  using (public.sou_equipe()) with check (public.sou_equipe());

-- Pessoas para os pedidos: administração e parceiras primeiro
create or replace function public.pessoas_para_pedido(p_busca text default '')
returns table (id uuid, nome text, email text, papel text)
language sql stable security definer set search_path = public as $$
  select c.id, c.nome, c.email, case when c.papel::text = 'admin' then 'admin' when c.parceiro then 'parceira' else c.papel::text end
    from public.clientes c
   where public.sou_admin()
     and (c.papel::text = 'admin' or c.parceiro
          or (char_length(trim(coalesce(p_busca, ''))) >= 3
              and (c.email ilike '%' || trim(p_busca) || '%' or c.nome ilike '%' || trim(p_busca) || '%')))
   order by (c.papel::text = 'admin' or c.parceiro) desc, c.nome nulls last
   limit 60;
$$;

notify pgrst, 'reload schema';

-- Conferência: deve mostrar as pessoas da equipe de conteúdo
select nome, email, case when papel::text = 'admin' then 'admin' else 'parceira' end as perfil
  from public.clientes where papel::text = 'admin' or parceiro order by nome;
