DO $$
DECLARE _c uuid; _p1 uuid; _p2 uuid; _p3 uuid; d int;
BEGIN
  SELECT id INTO _c FROM public.clinics WHERE slug='instituto-maio';
  IF _c IS NULL THEN
    INSERT INTO public.clinics (name, slug, owner_id, vertical, primary_color, termo_cliente, termo_servico, termo_profissional, plan, onboarding_completo, specialty)
    VALUES ('Instituto Maio','instituto-maio','9033b79b-849b-4854-8ddb-405ecadbf83f','odonto_estetica','#c8932a','Paciente','Procedimento','Dentista','enterprise',true,'Odontologia & Estética')
    RETURNING id INTO _c;
  END IF;

  INSERT INTO public.clinic_members (clinic_id, user_id, role)
  SELECT _c, u, 'owner'::clinic_role FROM unnest(ARRAY['9033b79b-849b-4854-8ddb-405ecadbf83f','c5583d6e-8392-4ebe-9b5e-372913a723a6']::uuid[]) u
  WHERE NOT EXISTS (SELECT 1 FROM public.clinic_members m WHERE m.clinic_id=_c AND m.user_id=u);

  UPDATE public.profiles SET clinic_id=_c WHERE clinic_id IS NULL;

  IF NOT EXISTS (SELECT 1 FROM public.unidades WHERE clinic_id=_c) THEN
    INSERT INTO public.unidades (clinic_id, nome, principal, ativo) VALUES (_c,'Unidade Principal',true,true);
  END IF;

  IF NOT EXISTS (SELECT 1 FROM public.procedimentos WHERE clinic_id=_c) THEN
    INSERT INTO public.procedimentos (clinic_id, procedimento, nome_popular, especialidade, preco, duracao_minutos, descricao, ativo, tipo_agendamento) VALUES
    (_c,'Consulta de Avaliação Odontológica','Consulta de Avaliação','Avaliação',0,30,'Consulta inicial para avaliação completa da saúde bucal. Recomendada antes de qualquer procedimento.',true,'livre'),
    (_c,'Profilaxia e Remoção de Tártaro','Limpeza Completa','Prevenção',180,40,'Limpeza profissional com remoção de tártaro e polimento.',true,'livre'),
    (_c,'Aplicação Tópica de Flúor','Aplicação de Flúor','Prevenção',80,20,'Proteção e fortalecimento do esmalte dentário.',true,'livre'),
    (_c,'Selante de Fóssulas e Fissuras','Selante','Prevenção',90,30,'Proteção preventiva contra cáries.',true,'livre'),
    (_c,'Restauração em Resina Composta','Restauração Estética','Dentística',250,60,'Restauração da cor do dente com resina.',true,'livre'),
    (_c,'Clareamento Dental de Consultório','Clareamento a Laser','Dentística',900,90,'Clareamento rápido e seguro realizado no consultório.',true,'livre'),
    (_c,'Clareamento Dental Caseiro Supervisionado','Clareamento Caseiro','Dentística',700,40,'Moldeiras personalizadas e gel clareador.',true,'livre'),
    (_c,'Faceta em Resina','Lente/Faceta em Resina','Dentística',600,90,'Transformação estética do sorriso.',true,'avaliacao'),
    (_c,'Lente de Contato Dental em Porcelana','Lente de Contato Dental','Dentística',1800,120,'Lâminas ultrafinas de porcelana.',true,'orcamento'),
    (_c,'Tratamento Endodôntico Unirradicular','Canal (1 raiz)','Endodontia',650,90,'Tratamento de canal em dente de uma raiz.',true,'avaliacao'),
    (_c,'Tratamento Endodôntico Multirradicular','Canal (várias raízes)','Endodontia',1100,120,'Tratamento de canal em molares.',true,'avaliacao'),
    (_c,'Raspagem Subgengival por Hemiarcada','Tratamento de Gengiva','Periodontia',300,60,'Tratamento de doença periodontal.',true,'livre'),
    (_c,'Gengivoplastia','Correção do Sorriso Gengival','Periodontia',900,90,'Remodelação estética da gengiva.',true,'avaliacao'),
    (_c,'Instalação de Aparelho Ortodôntico Fixo','Aparelho Fixo','Ortodontia',800,60,'Instalação de aparelho metálico ou estético.',true,'avaliacao'),
    (_c,'Manutenção Ortodôntica','Manutenção do Aparelho','Ortodontia',180,30,'Consulta mensal de manutenção.',true,'livre'),
    (_c,'Alinhadores Invisíveis','Alinhador Invisível','Ortodontia',6000,60,'Tratamento ortodôntico com alinhadores transparentes.',true,'orcamento'),
    (_c,'Implante Dentário Unitário','Implante Dentário','Implantodontia',3500,120,'Reposição de dente com implante de titânio.',true,'orcamento'),
    (_c,'Enxerto Ósseo','Enxerto Ósseo','Implantodontia',1500,90,'Reconstrução óssea para implantes.',true,'orcamento'),
    (_c,'Coroa em Porcelana','Coroa de Porcelana','Prótese',1500,60,'Coroa estética sobre dente ou implante.',true,'orcamento'),
    (_c,'Prótese Total','Dentadura','Prótese',2200,60,'Prótese removível completa.',true,'orcamento'),
    (_c,'Extração Simples','Extração de Dente','Cirurgia',250,45,'Remoção simples de dente.',true,'livre'),
    (_c,'Extração de Dente Incluso','Extração de Siso','Cirurgia',600,60,'Remoção de terceiro molar incluso.',true,'avaliacao'),
    (_c,'Aplicação de Toxina Botulínica','Botox','Harmonização facial',1200,45,'Suaviza linhas de expressão da testa e olhos.',true,'livre'),
    (_c,'Preenchimento Labial com Ácido Hialurônico','Preenchimento Labial','Harmonização facial',1500,60,'Volume e contorno natural aos lábios.',true,'livre'),
    (_c,'Bioestimulador de Colágeno','Bioestimulador','Harmonização facial',2200,60,'Firmeza e rejuvenescimento da pele.',true,'avaliacao'),
    (_c,'Rinomodelação','Rinomodelação','Harmonização facial',1800,60,'Correção do nariz sem cirurgia.',true,'avaliacao'),
    (_c,'Fios de PDO','Fios de Sustentação','Harmonização facial',2500,90,'Efeito lifting sem cirurgia.',true,'avaliacao'),
    (_c,'Bichectomia','Bichectomia','Harmonização facial',2800,60,'Afinamento do rosto pela remoção da bola de Bichat.',true,'avaliacao');
  END IF;

  IF NOT EXISTS (SELECT 1 FROM public.profissionais WHERE clinic_id=_c) THEN
    INSERT INTO public.profissionais (clinic_id, nome, especialidade, ativo) VALUES (_c,'Dra. Bruna Maio','Avaliação, Harmonização facial, Dentística',true) RETURNING id INTO _p1;
    INSERT INTO public.profissionais (clinic_id, nome, especialidade, ativo) VALUES (_c,'Dr. Rafael Costa','Prevenção, Endodontia, Periodontia, Cirurgia, Implantodontia, Prótese',true) RETURNING id INTO _p2;
    INSERT INTO public.profissionais (clinic_id, nome, especialidade, ativo) VALUES (_c,'Dra. Camila Rocha','Ortodontia, Dentística, Prevenção, Avaliação',true) RETURNING id INTO _p3;
    FOR d IN 1..5 LOOP
      INSERT INTO public.horarios_profissional (clinic_id, profissional_id, dia_semana, hora_inicio, hora_fim, tipo)
      SELECT _c, p, d, '08:00', '18:00', 'expediente' FROM unnest(ARRAY[_p1,_p2,_p3]) p;
    END LOOP;
    INSERT INTO public.horarios_profissional (clinic_id, profissional_id, dia_semana, hora_inicio, hora_fim, tipo)
    SELECT _c, p, 6, '08:00', '12:00', 'expediente' FROM unnest(ARRAY[_p1,_p2,_p3]) p;
  END IF;
END $$;