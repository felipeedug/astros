-- Sintonia na Minha área: cada pessoa logada lê só as próprias avaliações (pelo e-mail do login ou do cadastro).
-- Rodar depois do 071.
create or replace function public.minhas_sintonias()
returns table (criado_em timestamptz, pontos int, total int, respostas jsonb)
language sql security definer stable set search_path = public as $$
  select s.criado_em, s.pontos, s.total, s.respostas
  from public.sintonia_avaliacoes s
  where auth.uid() is not null
    and lower(s.email) in (
      select lower(auth.email())
      union select lower(c.email) from public.clientes c where c.user_id = auth.uid() and c.email is not null)
  order by s.criado_em desc
  limit 20
$$;
revoke all on function public.minhas_sintonias() from public;
grant execute on function public.minhas_sintonias() to authenticated;
select 'minha sintonia pronta' as ok;
