-- =====================================================================
-- 045 — Séries com roteiro automático (Bom dia, comunidade · A semana em um minuto · Reflexão)
-- Rode no SQL Editor depois do 044. Pode rodar de novo.
-- =====================================================================

alter table public.videos_series add column if not exists modelo text not null default ''
  check (modelo in ('', 'bom-dia', 'semana', 'reflexao'));

drop function if exists public.salvar_serie_video(uuid, text, text, text, integer[], text, uuid, uuid, uuid, integer, date, boolean, uuid);
create or replace function public.salvar_serie_video(
  p_id uuid, p_nome text, p_coluna text, p_frequencia text, p_dias integer[], p_tom text,
  p_roteirista uuid, p_gravador uuid, p_revisor uuid, p_antecedencia integer, p_inicio date, p_ativo boolean,
  p_aprovador_roteiro uuid default null, p_modelo text default '')
returns uuid language plpgsql security definer set search_path = public as $$
declare v_id uuid;
begin
  if not public.sou_admin() then raise exception 'Só a administração cuida das séries.'; end if;
  if p_id is null then
    insert into public.videos_series (nome, coluna, frequencia, dias_semana, tom, roteirista_id, gravador_id, revisor_id,
                                      aprovador_roteiro_id, antecedencia, inicio, ativo, modelo)
    values (trim(p_nome), nullif(p_coluna, ''), p_frequencia, coalesce(p_dias, '{}'), p_tom, p_roteirista, p_gravador, p_revisor,
            p_aprovador_roteiro, coalesce(p_antecedencia, 1), coalesce(p_inicio, current_date), coalesce(p_ativo, true), coalesce(p_modelo, ''))
    returning id into v_id;
  else
    update public.videos_series
       set nome = trim(p_nome), coluna = nullif(p_coluna, ''), frequencia = p_frequencia, dias_semana = coalesce(p_dias, '{}'),
           tom = p_tom, roteirista_id = p_roteirista, gravador_id = p_gravador, revisor_id = p_revisor,
           aprovador_roteiro_id = p_aprovador_roteiro, antecedencia = coalesce(p_antecedencia, 1),
           inicio = coalesce(p_inicio, inicio), ativo = coalesce(p_ativo, true), modelo = coalesce(p_modelo, '')
     where id = p_id returning id into v_id;
    update public.videos_pedidos
       set roteirista_id = p_roteirista, revisor_id = p_revisor, aprovador_roteiro_id = p_aprovador_roteiro,
           responsavel_id = coalesce(p_gravador, responsavel_id)
     where serie_id = p_id and status <> 'publicado';
  end if;
  return v_id;
end $$;
revoke execute on function public.salvar_serie_video(uuid, text, text, text, integer[], text, uuid, uuid, uuid, integer, date, boolean, uuid, text) from public, anon;
grant  execute on function public.salvar_serie_video(uuid, text, text, text, integer[], text, uuid, uuid, uuid, integer, date, boolean, uuid, text) to authenticated;

notify pgrst, 'reload schema';

-- Conferência: deve mostrar "modelo"
select column_name from information_schema.columns where table_name = 'videos_series' and column_name = 'modelo';
