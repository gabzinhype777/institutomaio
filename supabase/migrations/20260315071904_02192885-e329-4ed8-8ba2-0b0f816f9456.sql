-- Desativar procedimentos administrativos da categoria "Outros"
UPDATE procedimentos SET ativo = false WHERE especialidade = 'Outros';

