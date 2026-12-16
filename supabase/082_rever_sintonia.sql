-- 082 · Rever uma avaliação do Sintonia com a regra nova (Sol e Lua 75%, Ascendente 50%)
-- Usado pela tela sintonia/?revisar=ID (link "🔎 Rever" no Painel). Só a administração.
-- A nota só pode subir: ninguém perde pontos numa revisão.

create or replace function public.adm_rever_sintonia(p_id uuid, p_respostas jsonb, p_pontos int)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.sou_admin() then raise exception 'Só a administração pode rever as avaliações.'; end if;
  if p_pontos is null or p_pontos < 0 or p_pontos > 200 then raise exception 'Pontos fora do limite.'; end if;
  update public.sintonia_avaliacoes
     set respostas = coalesce(p_respostas, respostas), pontos = p_pontos
   where id = p_id and p_pontos >= pontos;
  if not found then raise exception 'Avaliação não encontrada, ou a nota nova seria menor.'; end if;
end $$;
revoke all on function public.adm_rever_sintonia(uuid, jsonb, int) from public, anon;
grant execute on function public.adm_rever_sintonia(uuid, jsonb, int) to authenticated;

select 'rever sintonia pronto' as ok;
