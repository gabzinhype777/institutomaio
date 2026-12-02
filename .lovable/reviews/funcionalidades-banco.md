# Revisão funcional — Instituto Maio

## Critério
Cada ação deve gravar os dados esperados, respeitar a clínica escolhida e atualizar as telas relacionadas; nenhum envio ou salvamento pode ser anunciado sem confirmação.

## Verificações e correções

| Local | Evidência e resultado |
| --- | --- |
| Procedimentos e detalhes | Página executada no navegador; catálogo público carregou, sem erros de execução. |
| Agendamento do paciente e administrativo | Código lido; seleção agora reconhece todas as especialidades do profissional e filtra a clínica do procedimento. Salvamento atualiza listas, disponibilidade e métricas relacionadas. |
| Meus Agendamentos | Código lido; cancelamento e confirmação atualizam também calendário e horários. Não executado com conta real. |
| Calendário e dashboard | Código lido; consultas e confirmação em lote limitadas à clínica ativa. |
| Histórico do paciente | Código lido; limitado à clínica ativa e visitas realizadas contam somente concluído/realizado. |
| Financeiro e rankings | Código e funções do banco lidos; removidas duplicações por junções; somente entradas pagas compõem receitas. Datas do gráfico preservam o dia no fuso do navegador. |
| Comissões, relatórios e portal profissional | Código e funções lidos; regra específica tem precedência sobre geral, pagamentos são agregados por atendimento; portal deslogado volta a uma rota existente. |
| Transações e venda de pacotes | Código lido; salvamento atualiza financeiro, relatórios e métricas relacionadas. |
| Clientes/CRM | Código e gatilho lidos; alterações de atendimento passam a atualizar métricas dos clientes vinculados. Clientes sem vínculo continuam com a limitação descrita abaixo. |
| Lista de espera | Código e chaves estrangeiras reais lidos; removidas consultas de relações inexistentes, nomes associados pelas listas da própria clínica e erros de leitura exibidos. |
| Unidades | Código lido; nova unidade principal não desmarca a si própria; erro ao desmarcar outras unidades é informado. |
| Horários do profissional | Código lido; substituição feita em transação com validação prévia, sem perder expediente anterior se falhar. |
| Prontuário/fotos | Código lido; erros de acesso às imagens e exclusão são informados; falha de registro tenta desfazer o upload. |
| Mensagens automáticas | Código lido e função implantada; processamento não simula mais envio. Modelos são separados por evento e canal. Endpoint sem sessão recusou a chamada; caminho autenticado não foi executado. |
| Campanhas | Código lido e função executada; sem provedor retorna indisponível, sem escrever histórico falso; destino respeita o canal e recusas de WhatsApp/e-mail do perfil são verificadas. |
| Anamneses, salas, avaliações, procedimentos administrativos, descontos e exceções | Código lido; consultas e gravações existem. Erros não tratados passam a ser informados pelo cliente compartilhado. Não executados com conta real. |
| Cadastro, conclusão de cadastro, perfil e onboarding | Código lido; conclusão confirma uma linha salva antes de anunciar sucesso; leituras não tratadas passam a informar falhas. Não executados com conta real. |
| Assistente de procedimentos | Código lido; função lê catálogo ativo e consulta IA; contexto de múltiplas clínicas ainda precisa de definição própria. |

## Limitações confirmadas

- **Mensagens:** nenhum provedor de envio está configurado; o processamento da fila foi bloqueado para evitar resultados falsos. Não foram alteradas mensagens já enviadas.
- **Identidade de clientes offline:** CRM permite clientes sem `user_id`, enquanto agendamento por CPF depende de `profiles`; `profiles` ainda exige uma conta no Supabase Auth. Pacotes desses clientes não entram na seleção por usuário. Resolver exige unificar a identidade e rever os acessos existentes, não liberar tabelas publicamente.
- **Acessos legados:** busca/cadastro por CPF exigem administrador global, diferente dos donos de clínica. Funções privilegiadas de reserva e público-alvo possuem verificações insuficientes; o endpoint de criação do administrador de teste também precisa de uma revisão separada. Permissões, contas e configurações existentes foram preservadas.
- **Métricas executivas:** `dashboard_metricas` ainda chama reservas futuras e pendentes de atendimentos. A definição comercial do indicador precisa distinguir reservas, visitas concluídas e faltas; os registros existentes não foram reclassificados.
- **Verificação com login:** o Supabase externo não permite emitir a sessão pelo recurso de testes da Lovable; agendamento completo, perfil, admin e portal com conta real permanecem não verificados. Não foram solicitadas senhas.
- **Avisos do banco:** 71 avisos anteriores sobre execução de funções privilegiadas e proteção contra senhas vazadas; nenhuma política foi afrouxada nesta revisão.

## Preservação

Nenhum pagamento, mensagem enviada ou atendimento encerrado foi modificado. As migrações substituem lógica futura e adicionam um gatilho, sem recálculo retroativo. O site não foi publicado.

## Resultado dos testes

13 testes passaram: seleção por especialidade, atualização de consultas, persistência da unidade principal, receita diária sem multiplicação, rankings, comissões específicas e preservação/substituição de horários. Busca pública encontrou dois clareamentos; abertura do agendamento exibiu login; Voltar restaurou catálogo; portal deslogado retornou à página inicial. Sem erros de execução nesses caminhos. Compilação automática sem erros.