-- 127 · Membro Fundador só por convite: a página entreestrelas.com/convite/?de=CODIGO
-- mostra o nome e a foto de quem convida. Só devolve nome e foto públicos, nada mais.
-- Pode rodar mais de uma vez.
create or replace function public.convite_de(p_codigo text)
returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object('nome', coalesce(p.nome, split_part(c.nome, ' ', 1)), 'foto_url', p.foto_url)
  from public.clientes c
  left join public.perfis_publicos p on p.cliente_id = c.id and p.no_quem_somos
  where c.parceiro and coalesce(c.tipo_parceiro, '') <> 'canal'
    and lower(c.codigo_indicacao) = lower(trim(p_codigo))
  limit 1;
$$;
revoke execute on function public.convite_de(text) from public;
grant  execute on function public.convite_de(text) to anon, authenticated;
notify pgrst, 'reload schema';

-- Conferência: quem pode convidar e o link de cada pessoa (é só copiar e mandar)
select coalesce(nome, email) as quem, 'https://entreestrelas.com/convite/?de=' || codigo_indicacao as link_do_convite
from public.clientes where parceiro and coalesce(tipo_parceiro, '') <> 'canal' and codigo_indicacao is not null order by 1;
