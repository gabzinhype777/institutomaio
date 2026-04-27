
-- Função SECURITY DEFINER que debita a sessão sem precisar de permissão do usuário final
CREATE OR REPLACE FUNCTION public.trigger_consumir_pacote()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _pc public.pacotes_cliente%ROWTYPE;
BEGIN
  -- Só age se há pacote vinculado e status virou concluido/realizado
  IF NEW.pacote_cliente_id IS NULL THEN RETURN NEW; END IF;
  IF NEW.status NOT IN ('concluido','realizado') THEN RETURN NEW; END IF;
  -- Evita rodar de novo se já estava concluído
  IF OLD.status IN ('concluido','realizado') THEN RETURN NEW; END IF;

  SELECT * INTO _pc FROM public.pacotes_cliente
    WHERE id = NEW.pacote_cliente_id FOR UPDATE;

  IF NOT FOUND THEN
    RAISE WARNING 'Pacote % não encontrado', NEW.pacote_cliente_id;
    RETURN NEW;
  END IF;

  IF _pc.status <> 'ativo' OR _pc.data_validade < CURRENT_DATE THEN
    UPDATE public.agendamentos
       SET observacoes = COALESCE(observacoes,'') || E'\n[Aviso] Pacote indisponível ao concluir.'
     WHERE id = NEW.id;
    RETURN NEW;
  END IF;

  IF _pc.sessoes_usadas >= _pc.total_sessoes THEN
    UPDATE public.agendamentos
       SET observacoes = COALESCE(observacoes,'') || E'\n[Aviso] Pacote sem sessões disponíveis.'
     WHERE id = NEW.id;
    RETURN NEW;
  END IF;

  -- Registra uso
  INSERT INTO public.pacotes_uso (clinic_id, pacote_cliente_id, agendamento_id, consumido_por)
  VALUES (NEW.clinic_id, NEW.pacote_cliente_id, NEW.id, auth.uid());

  -- Atualiza saldo
  UPDATE public.pacotes_cliente
  SET sessoes_usadas = sessoes_usadas + 1,
      status = CASE WHEN sessoes_usadas + 1 >= total_sessoes THEN 'concluido' ELSE 'ativo' END
  WHERE id = NEW.pacote_cliente_id;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_agendamento_consumir_pacote ON public.agendamentos;
CREATE TRIGGER trg_agendamento_consumir_pacote
AFTER UPDATE OF status ON public.agendamentos
FOR EACH ROW
EXECUTE FUNCTION public.trigger_consumir_pacote();
