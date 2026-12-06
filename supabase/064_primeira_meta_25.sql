-- 064 — Metas da parceria: a 1ª meta é a mesma para todo mundo (25 Membros Fundadores com pagamento).
-- As metas seguintes (2ª = 50, 3ª = 75…) são calculadas na tela, sempre de 25 em 25.
-- Pode rodar quantas vezes quiser.

-- Tira as metas próprias (Felipe 100, Mara 50): todos voltam para o padrão, que é 25.
update public.clientes
   set meta_fundadores = null
 where meta_fundadores is not null;

-- Conferência: todas as parcerias devem aparecer com meta 25 (canais ficam sem meta)
select codigo_indicacao, nome, coalesce(tipo_parceiro, 'parceira') as tipo,
       case when coalesce(tipo_parceiro, 'parceira') = 'canal' then null else 25 end as primeira_meta,
       meta_fundadores as meta_propria
  from public.clientes
 where parceiro
 order by tipo, nome;
