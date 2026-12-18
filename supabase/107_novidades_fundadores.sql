-- =====================================================================
-- 107 · Newsletter do mês: faz parte de ser Membro Fundador
--
-- Fundador com plano ativo recebe sempre, mesmo que tenha desmarcado
-- "Quero receber novidades" na Minha área. Para os outros membros, nada muda.
-- Quem sai pelo link do rodapé do e-mail continua fora (o Resend não entrega),
-- e o Painel mostra o nome para a administração conversar com a pessoa.
--
-- Rode no SQL Editor depois do 106. Pode rodar de novo.
-- Não manda nenhum e-mail e não muda o cadastro de ninguém.
-- =====================================================================
-- A escolha de cada um:
--   fundador ..... Membro Fundador com plano ativo (recebe sempre)
--   aceitou ...... marcou "Quero receber novidades"
--   sem_resposta . nunca marcou nem desmarcou
--   saiu ......... desmarcou na Minha área (não recebe)
create or replace function public.novidades_destinatarios()
returns table (cliente_id uuid, nome text, email text, escolha text)
language sql stable security definer set search_path = public as $$
  select c.id, c.nome, lower(trim(c.email)),
         case when exists (select 1 from public.assinaturas f
                            where f.cliente_id = c.id and f.plano_id = 'fundador' and f.status = 'ativa'
                              and f.inicio <= now() and (f.fim is null or f.fim > now())) then 'fundador'
              when c.aceita_novidades then 'aceitou'
              when c.aceita_novidades_em is not null then 'saiu'
              else 'sem_resposta' end
    from public.clientes c
   where coalesce(trim(c.email), '') <> ''
     and exists (select 1 from public.assinaturas a
                  where a.cliente_id = c.id and a.status = 'ativa' and a.inicio <= now() and (a.fim is null or a.fim > now()))
   order by c.id;
$$;
revoke execute on function public.novidades_destinatarios() from public, anon, authenticated;
grant execute on function public.novidades_destinatarios() to service_role;

notify pgrst, 'reload schema';

-- Conferência: quantas pessoas em cada grupo (todos os Fundadores ativos em "fundador")
select escolha, count(*) as pessoas from public.novidades_destinatarios() group by escolha order by escolha;
