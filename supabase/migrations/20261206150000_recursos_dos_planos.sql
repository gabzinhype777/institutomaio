-- Texto dos planos alinhado ao que cada um libera de fato (o assistente com IA não entra no Essencial).
update public.planos set recursos = array[
  'Link próprio da clínica com catálogo e preços',
  'Agenda online 24h, com lembrete na agenda do celular',
  'Painel da clínica: agenda, clientes e financeiro',
  'Até 3 profissionais e 1 unidade'
] where id = 'basic';

update public.planos set recursos = array[
  'Tudo do Essencial',
  'WhatsApp que confirma, lembra e agenda sozinho',
  'Assistente com IA que indica procedimentos (1.000 respostas por mês)',
  'Campanhas de aniversário e retorno',
  'Até 10 profissionais e 2 unidades'
] where id = 'pro';

update public.planos set recursos = array[
  'Tudo do Profissional',
  'Assistente com IA: 3.000 respostas por mês',
  'Profissionais e unidades sem limite',
  'Implantação assistida e suporte prioritário'
] where id = 'enterprise';

-- clinica_em_dia só é usada na regra de insert de agendamento (usuários logados) e dentro de funções do banco.
revoke execute on function public.clinica_em_dia(uuid) from anon;
