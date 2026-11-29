-- =====================================================================
-- 046 — Série "Convite para um produto" (roteiro automático com os produtos do site)
-- Rode no SQL Editor depois do 045. Pode rodar de novo.
-- =====================================================================

alter table public.videos_series drop constraint if exists videos_series_modelo_check;
alter table public.videos_series add constraint videos_series_modelo_check
  check (modelo in ('', 'bom-dia', 'semana', 'reflexao', 'produto'));

notify pgrst, 'reload schema';

-- Conferência: deve mostrar a regra com 'produto'
select pg_get_constraintdef(oid) as regra from pg_constraint where conname = 'videos_series_modelo_check';
