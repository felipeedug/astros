-- =====================================================================
-- 053 — Prazo do vídeo de segunda (placar da semana passada + metas)
-- Na série da Ação do dia (modelo 'bom-dia'), o vídeo de segunda depende dos
-- resultados: o prazo do roteiro e da gravação passa a ser o próprio dia.
-- Os outros dias e as outras séries continuam com a antecedência de sempre.
-- Rode no SQL Editor. Pode rodar de novo.
-- =====================================================================

create or replace function public.criar_dia_da_serie(p_serie uuid, p_dia date, p_titulo text, p_roteiro text)
returns void language plpgsql security definer set search_path = public as $$
declare
  s public.videos_series;
  no_dia boolean;
begin
  select * into s from public.videos_series where id = p_serie and ativo;
  if not found then return; end if;
  if not public.sou_equipe() and public.meu_cliente_id() is distinct from s.roteirista_id then
    raise exception 'Sem permissão para criar os vídeos desta série.';
  end if;
  -- Placar e metas (segunda = 1) são gravados no próprio dia
  no_dia := coalesce(s.modelo, '') = 'bom-dia' and extract(isodow from p_dia) = 1;
  insert into public.videos_pedidos (serie_id, responsavel_id, roteirista_id, revisor_id, aprovador_roteiro_id, titulo, roteiro,
                                     coluna, dia, prazo, prazo_roteiro, status, criado_por)
  values (s.id, coalesce(s.gravador_id, public.meu_cliente_id()), s.roteirista_id, s.revisor_id, s.aprovador_roteiro_id,
          trim(p_titulo), coalesce(p_roteiro, ''), s.coluna, p_dia,
          case when no_dia then p_dia else p_dia - s.antecedencia end,
          case when no_dia then p_dia else p_dia - s.antecedencia - 2 end,
          'roteiro', public.meu_cliente_id())
  on conflict (serie_id, dia) where serie_id is not null do nothing;
end $$;

-- Vídeos já criados, de hoje em diante e ainda não gravados: acerta só o prazo
-- que foi calculado sozinho (não mexe em prazo mudado à mão, nem no roteiro)
update public.videos_pedidos v
   set prazo = v.dia, prazo_roteiro = v.dia
  from public.videos_series s
 where s.id = v.serie_id and s.modelo = 'bom-dia'
   and extract(isodow from v.dia) = 1
   and v.dia >= (now() at time zone 'America/Sao_Paulo')::date
   and v.status in ('roteiro', 'aprovar_roteiro', 'gravar')
   and v.prazo = v.dia - s.antecedencia;

-- Se a primeira versão deste arquivo foi rodada, as sextas ficaram com os dois
-- prazos no próprio dia: voltam para a antecedência normal da série
update public.videos_pedidos v
   set prazo = v.dia - s.antecedencia, prazo_roteiro = v.dia - s.antecedencia - 2
  from public.videos_series s
 where s.id = v.serie_id and s.modelo = 'bom-dia'
   and extract(isodow from v.dia) = 5
   and v.dia >= (now() at time zone 'America/Sao_Paulo')::date
   and v.status in ('roteiro', 'aprovar_roteiro', 'gravar')
   and v.prazo = v.dia and v.prazo_roteiro = v.dia;

notify pgrst, 'reload schema';

-- Conferência: os próximos vídeos de segunda (prazo igual ao dia, se ainda não foram gravados)
select v.titulo, v.dia, v.prazo, v.status
  from public.videos_pedidos v
  join public.videos_series s on s.id = v.serie_id
 where s.modelo = 'bom-dia' and extract(isodow from v.dia) = 1
   and v.dia >= (now() at time zone 'America/Sao_Paulo')::date
 order by v.dia;
