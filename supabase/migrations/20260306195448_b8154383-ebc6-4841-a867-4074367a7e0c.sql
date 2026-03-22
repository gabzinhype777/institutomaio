INSERT INTO procedimentos (procedimento, nome_popular, especialidade, preco, duracao_minutos, descricao, ativo)
SELECT 'Consulta de Avaliação Odontológica', 'Consulta de Avaliação', 'Avaliação', 0, 30, 'Consulta inicial para avaliação completa da saúde bucal. Recomendada antes de qualquer procedimento.', true
WHERE NOT EXISTS (
  SELECT 1 FROM procedimentos WHERE especialidade = 'Avaliação'
);

