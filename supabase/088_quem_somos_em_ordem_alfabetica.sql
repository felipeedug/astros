-- =====================================================================
-- 088 · Quem somos: Felipe e Mara no topo, o resto em ordem alfabética
-- • "Ordem" agora só serve para fixar alguém no topo: 1 = Felipe, 2 = Mara.
--   Todo o resto fica com 100 e sai em ordem alfabética pelo nome
--   (sem acento: Ana Lia, Flávia, Gabriela, Jussara, Leonardo...).
--   Assim ninguém precisa decidir quem vem antes de quem.
-- • Vale para o topo do Quem somos (fotos), para as bios e para a lista de
--   especialistas das Horas de Acompanhamento.
-- Rode no SQL Editor depois do 087. Pode rodar de novo.
-- =====================================================================

update public.perfis_publicos set ordem = 100, atualizado_em = now() where ordem <> 100;
update public.perfis_publicos set ordem = 1, atualizado_em = now() where nome = 'Felipe Gonçalves';
update public.perfis_publicos set ordem = 2, atualizado_em = now() where nome = 'Mara Muniz';

-- Quem somos: primeiro quem está fixo (ordem menor), depois por nome, sem acento
create or replace function public.perfis_do_quem_somos()
returns table (nome text, cargo text, selo text, foto_url text, sobre text, frase text, frase_autor text, redes jsonb)
language sql stable security definer set search_path = public as $$
  select p.nome, p.cargo, p.selo, p.foto_url, p.sobre, p.frase, p.frase_autor, p.redes
    from public.perfis_publicos p
   where p.no_quem_somos and p.foto_url is not null and p.sobre is not null
   order by p.ordem, public.nome_simples(p.nome);
$$;
grant execute on function public.perfis_do_quem_somos() to anon, authenticated;

-- A agenda das especialistas segue a mesma ordem (copia a ordem do perfil)
create or replace function public.copiar_perfil_para_especialista(p_cliente uuid)
returns void language sql security definer set search_path = public as $$
  update public.especialistas s
     set nome_apresentacao = p.nome, sobre = p.sobre, frase = p.frase, foto_url = p.foto_url, ordem = p.ordem, atualizado_em = now()
    from public.perfis_publicos p
   where p.cliente_id = p_cliente and s.cliente_id = p_cliente;
$$;
revoke execute on function public.copiar_perfil_para_especialista(uuid) from public, anon, authenticated;
select public.copiar_perfil_para_especialista(cliente_id) from public.perfis_publicos;

create or replace function public.especialistas_para_agendar()
returns table (id uuid, nome text, sobre text, frase text, foto_url text)
language sql stable security definer set search_path = public as $$
  select cliente_id, nome_apresentacao, sobre, frase, foto_url
    from public.especialistas
   where atende
   order by ordem, public.nome_simples(nome_apresentacao);
$$;
grant execute on function public.especialistas_para_agendar() to authenticated;

-- Conferir: a ordem em que aparecem no Quem somos
select nome from public.perfis_do_quem_somos();
