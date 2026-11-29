-- =====================================================================
-- 043 — Séries que acompanham a mudança do filtro (a Lua entrando num signo)
-- Nova frequência 'lua': um vídeo para o primeiro dia de cada filtro (a cada 2 ou 3 dias).
-- Rode no SQL Editor. Pode rodar de novo.
-- =====================================================================

alter table public.videos_series drop constraint if exists videos_series_frequencia_check;
alter table public.videos_series add constraint videos_series_frequencia_check
  check (frequencia in ('lua', 'diaria', 'alternada', 'semanal', 'dias'));

notify pgrst, 'reload schema';

-- Conferência: deve mostrar a regra com 'lua'
select pg_get_constraintdef(oid) as regra from pg_constraint where conname = 'videos_series_frequencia_check';
