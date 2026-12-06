export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.1"
  }
  public: {
    Tables: {
      agendamentos: {
        Row: {
          clinic_id: string
          cpf: string | null
          created_at: string | null
          data_horario: string
          data_horario_fim: string | null
          id: string
          motivo_cancelamento: string | null
          observacoes: string | null
          pacote_cliente_id: string | null
          presenca_confirmada_em: string | null
          procedimento_id: number
          profissional_id: string | null
          registrado_clairis: boolean
          sala_id: string | null
          status: string
          unidade_id: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          clinic_id: string
          cpf?: string | null
          created_at?: string | null
          data_horario: string
          data_horario_fim?: string | null
          id?: string
          motivo_cancelamento?: string | null
          observacoes?: string | null
          pacote_cliente_id?: string | null
          presenca_confirmada_em?: string | null
          procedimento_id: number
          profissional_id?: string | null
          registrado_clairis?: boolean
          sala_id?: string | null
          status?: string
          unidade_id?: string | null
          user_id: string
        }
        Update: {
          clinic_id?: string
          cpf?: string | null
          created_at?: string | null
          data_horario?: string
          data_horario_fim?: string | null
          id?: string
          motivo_cancelamento?: string | null
          observacoes?: string | null
          pacote_cliente_id?: string | null
          presenca_confirmada_em?: string | null
          procedimento_id?: number
          profissional_id?: string | null
          registrado_clairis?: boolean
          sala_id?: string | null
          status?: string
          unidade_id?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "agendamentos_clinic_id_fkey"
            columns: ["clinic_id"]
            isOneToOne: false
            referencedRelation: "clinics"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "agendamentos_procedimento_id_fkey"
            columns: ["procedimento_id"]
            isOneToOne: false
            referencedRelation: "procedimentos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "agendamentos_profissional_id_fkey"
            columns: ["profissional_id"]
            isOneToOne: false
            referencedRelation: "profissionais"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "agendamentos_user_id_profiles_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "agendamentos_user_id_profiles_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "view_atendimento_bot"
            referencedColumns: ["id"]
          },
        ]
      }
      anamnese_templates: {
        Row: {
          ativo: boolean
          campos: NonNullable<Json>
          clinic_id: string | null
          created_at: string
          descricao: string | null
          id: string
          nome: string
          updated_at: string
          vertical: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          campos?: NonNullable<Json>
          clinic_id?: string | null
          created_at?: string
          descricao?: string | null
          id?: string
          nome: string
          updated_at?: string
          vertical: string
        }
        Update: {
          ativo?: boolean
          campos?: NonNullable<Json>
          clinic_id?: string | null
          created_at?: string
          descricao?: string | null
          id?: string
          nome?: string
          updated_at?: string
          vertical?: string
        }
        Relationships: []
      }
      anamneses: {
        Row: {
          campos: NonNullable<Json>
          cliente_id: string
          clinic_id: string
          created_at: string
          id: string
          observacoes: string | null
          profissional_id: string | null
          template_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          campos?: NonNullable<Json>
          cliente_id: string
          clinic_id: string
          created_at?: string
          id?: string
          observacoes?: string | null
          profissional_id?: string | null
          template_id?: string | null
          updated_at?: string
        }
        Update: {
          campos?: NonNullable<Json>
          cliente_id?: string
          clinic_id?: string
          created_at?: string
          id?: string
          observacoes?: string | null
          profissional_id?: string | null
          template_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "anamneses_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes_clinica"
            referencedColumns: ["id"]
          },
        ]
      }
      anotacoes_cliente: {
        Row: {
          autor_id: string | null
          cliente_id: string
          clinic_id: string
          conteudo: string
          created_at: string
          id: string
          importante: boolean
        }
        ComputedFields: never
        Insert: {
          autor_id?: string | null
          cliente_id: string
          clinic_id: string
          conteudo: string
          created_at?: string
          id?: string
          importante?: boolean
        }
        Update: {
          autor_id?: string | null
          cliente_id?: string
          clinic_id?: string
          conteudo?: string
          created_at?: string
          id?: string
          importante?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "anotacoes_cliente_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes_clinica"
            referencedColumns: ["id"]
          },
        ]
      }
      assinaturas: {
        Row: {
          atrasada_desde: string | null
          atualizado_em: string
          cancelada_em: string | null
          ciclo: string
          clinic_id: string
          criado_em: string
          gateway: string
          gateway_assinatura_id: string | null
          gateway_cliente_id: string | null
          id: string
          plano: string
          proximo_vencimento: string | null
          status: string
          valor_centavos: number
        }
        ComputedFields: never
        Insert: {
          atrasada_desde?: string | null
          atualizado_em?: string
          cancelada_em?: string | null
          ciclo?: string
          clinic_id: string
          criado_em?: string
          gateway?: string
          gateway_assinatura_id?: string | null
          gateway_cliente_id?: string | null
          id?: string
          plano: string
          proximo_vencimento?: string | null
          status?: string
          valor_centavos: number
        }
        Update: {
          atrasada_desde?: string | null
          atualizado_em?: string
          cancelada_em?: string | null
          ciclo?: string
          clinic_id?: string
          criado_em?: string
          gateway?: string
          gateway_assinatura_id?: string | null
          gateway_cliente_id?: string | null
          id?: string
          plano?: string
          proximo_vencimento?: string | null
          status?: string
          valor_centavos?: number
        }
        Relationships: [
          {
            foreignKeyName: "assinaturas_clinic_id_fkey"
            columns: ["clinic_id"]
            isOneToOne: true
            referencedRelation: "clinics"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "assinaturas_plano_fkey"
            columns: ["plano"]
            isOneToOne: false
            referencedRelation: "planos"
            referencedColumns: ["id"]
          },
        ]
      }
      avaliacoes: {
        Row: {
          agendamento_id: string | null
          cliente_id: string | null
          clinic_id: string
          comentario: string | null
          created_at: string
          id: string
          nota: number
          nps: number | null
          profissional_id: string | null
          publico: boolean
          respondido_em: string
          token_publico: string | null
        }
        ComputedFields: never
        Insert: {
          agendamento_id?: string | null
          cliente_id?: string | null
          clinic_id: string
          comentario?: string | null
          created_at?: string
          id?: string
          nota: number
          nps?: number | null
          profissional_id?: string | null
          publico?: boolean
          respondido_em?: string
          token_publico?: string | null
        }
        Update: {
          agendamento_id?: string | null
          cliente_id?: string | null
          clinic_id?: string
          comentario?: string | null
          created_at?: string
          id?: string
          nota?: number
          nps?: number | null
          profissional_id?: string | null
          publico?: boolean
          respondido_em?: string
          token_publico?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "avaliacoes_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes_clinica"
            referencedColumns: ["id"]
          },
        ]
      }
      caixa_diario: {
        Row: {
          aberto_em: string
          aberto_por: string | null
          clinic_id: string
          data: string
          diferenca: number | null
          fechado_em: string | null
          fechado_por: string | null
          id: string
          observacoes: string | null
          saldo_esperado: number | null
          saldo_inicial: number
          saldo_real: number | null
          status: string
        }
        ComputedFields: never
        Insert: {
          aberto_em?: string
          aberto_por?: string | null
          clinic_id: string
          data: string
          diferenca?: number | null
          fechado_em?: string | null
          fechado_por?: string | null
          id?: string
          observacoes?: string | null
          saldo_esperado?: number | null
          saldo_inicial?: number
          saldo_real?: number | null
          status?: string
        }
        Update: {
          aberto_em?: string
          aberto_por?: string | null
          clinic_id?: string
          data?: string
          diferenca?: number | null
          fechado_em?: string | null
          fechado_por?: string | null
          id?: string
          observacoes?: string | null
          saldo_esperado?: number | null
          saldo_inicial?: number
          saldo_real?: number | null
          status?: string
        }
        Relationships: []
      }
      campanhas: {
        Row: {
          ativa: boolean
          canal: string
          clinic_id: string
          created_at: string
          cupom_codigo: string | null
          cupom_desconto: number | null
          gatilho_dias: number | null
          id: string
          nome: string
          template: string
          tipo: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ativa?: boolean
          canal?: string
          clinic_id: string
          created_at?: string
          cupom_codigo?: string | null
          cupom_desconto?: number | null
          gatilho_dias?: number | null
          id?: string
          nome: string
          template: string
          tipo: string
          updated_at?: string
        }
        Update: {
          ativa?: boolean
          canal?: string
          clinic_id?: string
          created_at?: string
          cupom_codigo?: string | null
          cupom_desconto?: number | null
          gatilho_dias?: number | null
          id?: string
          nome?: string
          template?: string
          tipo?: string
          updated_at?: string
        }
        Relationships: []
      }
      clientes_clinica: {
        Row: {
          clinic_id: string
          cpf: string | null
          created_at: string
          data_nascimento: string | null
          email: string | null
          id: string
          nome: string
          observacoes_privadas: string | null
          origem: string | null
          primeira_visita: string | null
          risco_churn: string
          tags: string[] | null
          telefone: string | null
          ticket_medio: number
          total_gasto: number
          total_visitas: number
          ultima_visita: string | null
          updated_at: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          clinic_id: string
          cpf?: string | null
          created_at?: string
          data_nascimento?: string | null
          email?: string | null
          id?: string
          nome: string
          observacoes_privadas?: string | null
          origem?: string | null
          primeira_visita?: string | null
          risco_churn?: string
          tags?: string[] | null
          telefone?: string | null
          ticket_medio?: number
          total_gasto?: number
          total_visitas?: number
          ultima_visita?: string | null
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          clinic_id?: string
          cpf?: string | null
          created_at?: string
          data_nascimento?: string | null
          email?: string | null
          id?: string
          nome?: string
          observacoes_privadas?: string | null
          origem?: string | null
          primeira_visita?: string | null
          risco_churn?: string
          tags?: string[] | null
          telefone?: string | null
          ticket_medio?: number
          total_gasto?: number
          total_visitas?: number
          ultima_visita?: string | null
          updated_at?: string
          user_id?: string | null
        }
        Relationships: []
      }
      clinic_members: {
        Row: {
          clinic_id: string
          created_at: string
          id: string
          role: Database["public"]["Enums"]["clinic_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          clinic_id: string
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["clinic_role"]
          user_id: string
        }
        Update: {
          clinic_id?: string
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["clinic_role"]
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "clinic_members_clinic_id_fkey"
            columns: ["clinic_id"]
            isOneToOne: false
            referencedRelation: "clinics"
            referencedColumns: ["id"]
          },
        ]
      }
      clinics: {
        Row: {
          active: boolean
          address: string | null
          city: string | null
          created_at: string | null
          id: string
          logo_url: string | null
          name: string
          onboarding_completo: boolean
          owner_id: string | null
          phone: string | null
          plan: string
          primary_color: string | null
          settings: NonNullable<Json>
          slug: string
          specialty: string | null
          state: string | null
          termo_cliente: string
          termo_profissional: string
          termo_servico: string
          trial_ends_at: string | null
          vertical: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          address?: string | null
          city?: string | null
          created_at?: string | null
          id?: string
          logo_url?: string | null
          name: string
          onboarding_completo?: boolean
          owner_id?: string | null
          phone?: string | null
          plan?: string
          primary_color?: string | null
          settings?: NonNullable<Json>
          slug: string
          specialty?: string | null
          state?: string | null
          termo_cliente?: string
          termo_profissional?: string
          termo_servico?: string
          trial_ends_at?: string | null
          vertical?: string
        }
        Update: {
          active?: boolean
          address?: string | null
          city?: string | null
          created_at?: string | null
          id?: string
          logo_url?: string | null
          name?: string
          onboarding_completo?: boolean
          owner_id?: string | null
          phone?: string | null
          plan?: string
          primary_color?: string | null
          settings?: NonNullable<Json>
          slug?: string
          specialty?: string | null
          state?: string | null
          termo_cliente?: string
          termo_profissional?: string
          termo_servico?: string
          trial_ends_at?: string | null
          vertical?: string
        }
        Relationships: []
      }
      comissoes_profissional: {
        Row: {
          ativo: boolean
          clinic_id: string
          created_at: string
          id: string
          percentual: number
          procedimento_id: number | null
          profissional_id: string
          valor_fixo: number | null
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          clinic_id: string
          created_at?: string
          id?: string
          percentual?: number
          procedimento_id?: number | null
          profissional_id: string
          valor_fixo?: number | null
        }
        Update: {
          ativo?: boolean
          clinic_id?: string
          created_at?: string
          id?: string
          percentual?: number
          procedimento_id?: number | null
          profissional_id?: string
          valor_fixo?: number | null
        }
        Relationships: []
      }
      descontos_paciente: {
        Row: {
          ativo: boolean
          clinic_id: string
          created_at: string | null
          criado_por: string | null
          id: string
          motivo: string | null
          tipo: string
          user_id: string
          validade: string | null
          valor: number
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          clinic_id: string
          created_at?: string | null
          criado_por?: string | null
          id?: string
          motivo?: string | null
          tipo?: string
          user_id: string
          validade?: string | null
          valor: number
        }
        Update: {
          ativo?: boolean
          clinic_id?: string
          created_at?: string | null
          criado_por?: string | null
          id?: string
          motivo?: string | null
          tipo?: string
          user_id?: string
          validade?: string | null
          valor?: number
        }
        Relationships: [
          {
            foreignKeyName: "descontos_paciente_clinic_id_fkey"
            columns: ["clinic_id"]
            isOneToOne: false
            referencedRelation: "clinics"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "descontos_paciente_criado_por_fkey"
            columns: ["criado_por"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "descontos_paciente_criado_por_fkey"
            columns: ["criado_por"]
            isOneToOne: false
            referencedRelation: "view_atendimento_bot"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "descontos_paciente_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "descontos_paciente_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "view_atendimento_bot"
            referencedColumns: ["id"]
          },
        ]
      }
      eventos_pagamento: {
        Row: {
          id: string
          payload: NonNullable<Json>
          recebido_em: string
          tipo: string
        }
        ComputedFields: never
        Insert: {
          id: string
          payload: NonNullable<Json>
          recebido_em?: string
          tipo: string
        }
        Update: {
          id?: string
          payload?: NonNullable<Json>
          recebido_em?: string
          tipo?: string
        }
        Relationships: []
      }
      evolucoes: {
        Row: {
          agendamento_id: string | null
          autor_id: string | null
          cliente_id: string
          clinic_id: string
          conduta: string | null
          created_at: string
          descricao: string
          id: string
          materiais_utilizados: string | null
          observacoes_privadas: string | null
          profissional_id: string | null
          proxima_sessao: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          agendamento_id?: string | null
          autor_id?: string | null
          cliente_id: string
          clinic_id: string
          conduta?: string | null
          created_at?: string
          descricao: string
          id?: string
          materiais_utilizados?: string | null
          observacoes_privadas?: string | null
          profissional_id?: string | null
          proxima_sessao?: string | null
          updated_at?: string
        }
        Update: {
          agendamento_id?: string | null
          autor_id?: string | null
          cliente_id?: string
          clinic_id?: string
          conduta?: string | null
          created_at?: string
          descricao?: string
          id?: string
          materiais_utilizados?: string | null
          observacoes_privadas?: string | null
          profissional_id?: string | null
          proxima_sessao?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      excecoes_profissional: {
        Row: {
          clinic_id: string
          created_at: string | null
          data: string
          descricao: string | null
          id: string
          profissional_id: string
          tipo: string
        }
        ComputedFields: never
        Insert: {
          clinic_id: string
          created_at?: string | null
          data: string
          descricao?: string | null
          id?: string
          profissional_id: string
          tipo?: string
        }
        Update: {
          clinic_id?: string
          created_at?: string | null
          data?: string
          descricao?: string | null
          id?: string
          profissional_id?: string
          tipo?: string
        }
        Relationships: [
          {
            foreignKeyName: "excecoes_profissional_clinic_id_fkey"
            columns: ["clinic_id"]
            isOneToOne: false
            referencedRelation: "clinics"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "excecoes_profissional_profissional_id_fkey"
            columns: ["profissional_id"]
            isOneToOne: false
            referencedRelation: "profissionais"
            referencedColumns: ["id"]
          },
        ]
      }
      fidelidade_config: {
        Row: {
          ativo: boolean
          clinic_id: string
          created_at: string
          id: string
          pontos_para_resgate: number
          pontos_por_real: number
          updated_at: string
          validade_dias: number
          valor_resgate: number
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          clinic_id: string
          created_at?: string
          id?: string
          pontos_para_resgate?: number
          pontos_por_real?: number
          updated_at?: string
          validade_dias?: number
          valor_resgate?: number
        }
        Update: {
          ativo?: boolean
          clinic_id?: string
          created_at?: string
          id?: string
          pontos_para_resgate?: number
          pontos_por_real?: number
          updated_at?: string
          validade_dias?: number
          valor_resgate?: number
        }
        Relationships: []
      }
      fidelidade_pontos: {
        Row: {
          agendamento_id: string | null
          cliente_id: string
          clinic_id: string
          created_at: string
          expira_em: string | null
          id: string
          motivo: string | null
          pontos: number
          tipo: string
        }
        ComputedFields: never
        Insert: {
          agendamento_id?: string | null
          cliente_id: string
          clinic_id: string
          created_at?: string
          expira_em?: string | null
          id?: string
          motivo?: string | null
          pontos: number
          tipo?: string
        }
        Update: {
          agendamento_id?: string | null
          cliente_id?: string
          clinic_id?: string
          created_at?: string
          expira_em?: string | null
          id?: string
          motivo?: string | null
          pontos?: number
          tipo?: string
        }
        Relationships: [
          {
            foreignKeyName: "fidelidade_pontos_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes_clinica"
            referencedColumns: ["id"]
          },
        ]
      }
      horarios_profissional: {
        Row: {
          clinic_id: string
          created_at: string | null
          dia_semana: number
          hora_fim: string
          hora_inicio: string
          id: string
          profissional_id: string
          tipo: string
        }
        ComputedFields: never
        Insert: {
          clinic_id: string
          created_at?: string | null
          dia_semana: number
          hora_fim: string
          hora_inicio: string
          id?: string
          profissional_id: string
          tipo?: string
        }
        Update: {
          clinic_id?: string
          created_at?: string | null
          dia_semana?: number
          hora_fim?: string
          hora_inicio?: string
          id?: string
          profissional_id?: string
          tipo?: string
        }
        Relationships: [
          {
            foreignKeyName: "horarios_profissional_clinic_id_fkey"
            columns: ["clinic_id"]
            isOneToOne: false
            referencedRelation: "clinics"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "horarios_profissional_profissional_id_fkey"
            columns: ["profissional_id"]
            isOneToOne: false
            referencedRelation: "profissionais"
            referencedColumns: ["id"]
          },
        ]
      }
      lista_espera: {
        Row: {
          cliente_id: string | null
          clinic_id: string
          created_at: string
          data_preferida: string | null
          id: string
          notificado_em: string | null
          observacoes: string | null
          periodo: string | null
          prioridade: number
          procedimento_id: number | null
          profissional_id: string | null
          status: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          cliente_id?: string | null
          clinic_id: string
          created_at?: string
          data_preferida?: string | null
          id?: string
          notificado_em?: string | null
          observacoes?: string | null
          periodo?: string | null
          prioridade?: number
          procedimento_id?: number | null
          profissional_id?: string | null
          status?: string
          user_id?: string | null
        }
        Update: {
          cliente_id?: string | null
          clinic_id?: string
          created_at?: string
          data_preferida?: string | null
          id?: string
          notificado_em?: string | null
          observacoes?: string | null
          periodo?: string | null
          prioridade?: number
          procedimento_id?: number | null
          profissional_id?: string | null
          status?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "lista_espera_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes_clinica"
            referencedColumns: ["id"]
          },
        ]
      }
      mensagens_enviadas: {
        Row: {
          campanha_id: string | null
          canal: string
          cliente_id: string | null
          clinic_id: string
          conteudo: string
          destino: string
          enviado_em: string
          erro: string | null
          id: string
          status: string
        }
        ComputedFields: never
        Insert: {
          campanha_id?: string | null
          canal: string
          cliente_id?: string | null
          clinic_id: string
          conteudo: string
          destino: string
          enviado_em?: string
          erro?: string | null
          id?: string
          status?: string
        }
        Update: {
          campanha_id?: string | null
          canal?: string
          cliente_id?: string | null
          clinic_id?: string
          conteudo?: string
          destino?: string
          enviado_em?: string
          erro?: string | null
          id?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "mensagens_enviadas_campanha_id_fkey"
            columns: ["campanha_id"]
            isOneToOne: false
            referencedRelation: "campanhas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mensagens_enviadas_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes_clinica"
            referencedColumns: ["id"]
          },
        ]
      }
      mensagens_fila: {
        Row: {
          agendado_para: string
          agendamento_id: string | null
          canal: string
          cliente_id: string | null
          clinic_id: string
          conteudo: string
          created_at: string
          destino: string
          enviado_em: string | null
          erro: string | null
          evento: string
          id: string
          status: string
          tentativas: number
        }
        ComputedFields: never
        Insert: {
          agendado_para?: string
          agendamento_id?: string | null
          canal?: string
          cliente_id?: string | null
          clinic_id: string
          conteudo: string
          created_at?: string
          destino: string
          enviado_em?: string | null
          erro?: string | null
          evento: string
          id?: string
          status?: string
          tentativas?: number
        }
        Update: {
          agendado_para?: string
          agendamento_id?: string | null
          canal?: string
          cliente_id?: string | null
          clinic_id?: string
          conteudo?: string
          created_at?: string
          destino?: string
          enviado_em?: string | null
          erro?: string | null
          evento?: string
          id?: string
          status?: string
          tentativas?: number
        }
        Relationships: []
      }
      mensagens_templates: {
        Row: {
          assunto: string | null
          ativo: boolean
          canal: string
          clinic_id: string
          corpo: string
          created_at: string
          evento: string
          id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          assunto?: string | null
          ativo?: boolean
          canal?: string
          clinic_id: string
          corpo: string
          created_at?: string
          evento: string
          id?: string
          updated_at?: string
        }
        Update: {
          assunto?: string | null
          ativo?: boolean
          canal?: string
          clinic_id?: string
          corpo?: string
          created_at?: string
          evento?: string
          id?: string
          updated_at?: string
        }
        Relationships: []
      }
      metas_clinica: {
        Row: {
          ano: number
          clinic_id: string
          created_at: string
          id: string
          mes: number
          meta_atendimentos: number
          meta_faturamento: number
          meta_novos_clientes: number
        }
        ComputedFields: never
        Insert: {
          ano: number
          clinic_id: string
          created_at?: string
          id?: string
          mes: number
          meta_atendimentos?: number
          meta_faturamento?: number
          meta_novos_clientes?: number
        }
        Update: {
          ano?: number
          clinic_id?: string
          created_at?: string
          id?: string
          mes?: number
          meta_atendimentos?: number
          meta_faturamento?: number
          meta_novos_clientes?: number
        }
        Relationships: []
      }
      pacotes: {
        Row: {
          ativo: boolean
          clinic_id: string
          created_at: string
          descricao: string | null
          id: string
          nome: string
          preco: number
          preco_avulso_referencia: number | null
          procedimento_id: number | null
          total_sessoes: number
          updated_at: string
          validade_dias: number
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          clinic_id: string
          created_at?: string
          descricao?: string | null
          id?: string
          nome: string
          preco: number
          preco_avulso_referencia?: number | null
          procedimento_id?: number | null
          total_sessoes: number
          updated_at?: string
          validade_dias?: number
        }
        Update: {
          ativo?: boolean
          clinic_id?: string
          created_at?: string
          descricao?: string | null
          id?: string
          nome?: string
          preco?: number
          preco_avulso_referencia?: number | null
          procedimento_id?: number | null
          total_sessoes?: number
          updated_at?: string
          validade_dias?: number
        }
        Relationships: []
      }
      pacotes_cliente: {
        Row: {
          cliente_id: string
          clinic_id: string
          created_at: string
          data_compra: string
          data_validade: string
          id: string
          observacoes: string | null
          pacote_id: string
          sessoes_usadas: number
          status: string
          total_sessoes: number
          transacao_id: string | null
          user_id: string | null
          valor_pago: number
          vendido_por: string | null
        }
        ComputedFields: never
        Insert: {
          cliente_id: string
          clinic_id: string
          created_at?: string
          data_compra?: string
          data_validade: string
          id?: string
          observacoes?: string | null
          pacote_id: string
          sessoes_usadas?: number
          status?: string
          total_sessoes: number
          transacao_id?: string | null
          user_id?: string | null
          valor_pago: number
          vendido_por?: string | null
        }
        Update: {
          cliente_id?: string
          clinic_id?: string
          created_at?: string
          data_compra?: string
          data_validade?: string
          id?: string
          observacoes?: string | null
          pacote_id?: string
          sessoes_usadas?: number
          status?: string
          total_sessoes?: number
          transacao_id?: string | null
          user_id?: string | null
          valor_pago?: number
          vendido_por?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "pacotes_cliente_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes_clinica"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pacotes_cliente_pacote_id_fkey"
            columns: ["pacote_id"]
            isOneToOne: false
            referencedRelation: "pacotes"
            referencedColumns: ["id"]
          },
        ]
      }
      pacotes_uso: {
        Row: {
          agendamento_id: string | null
          clinic_id: string
          consumido_em: string
          consumido_por: string | null
          id: string
          pacote_cliente_id: string
        }
        ComputedFields: never
        Insert: {
          agendamento_id?: string | null
          clinic_id: string
          consumido_em?: string
          consumido_por?: string | null
          id?: string
          pacote_cliente_id: string
        }
        Update: {
          agendamento_id?: string | null
          clinic_id?: string
          consumido_em?: string
          consumido_por?: string | null
          id?: string
          pacote_cliente_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "pacotes_uso_pacote_cliente_id_fkey"
            columns: ["pacote_cliente_id"]
            isOneToOne: false
            referencedRelation: "pacotes_cliente"
            referencedColumns: ["id"]
          },
        ]
      }
      pagamentos: {
        Row: {
          assinatura_id: string | null
          atualizado_em: string
          clinic_id: string
          criado_em: string
          descricao: string
          forma: string
          gateway_id: string | null
          id: string
          link_pagamento: string | null
          pago_em: string | null
          status: string
          valor_centavos: number
          vencimento: string | null
        }
        ComputedFields: never
        Insert: {
          assinatura_id?: string | null
          atualizado_em?: string
          clinic_id: string
          criado_em?: string
          descricao: string
          forma?: string
          gateway_id?: string | null
          id?: string
          link_pagamento?: string | null
          pago_em?: string | null
          status?: string
          valor_centavos: number
          vencimento?: string | null
        }
        Update: {
          assinatura_id?: string | null
          atualizado_em?: string
          clinic_id?: string
          criado_em?: string
          descricao?: string
          forma?: string
          gateway_id?: string | null
          id?: string
          link_pagamento?: string | null
          pago_em?: string | null
          status?: string
          valor_centavos?: number
          vencimento?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "pagamentos_assinatura_id_fkey"
            columns: ["assinatura_id"]
            isOneToOne: false
            referencedRelation: "assinaturas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pagamentos_clinic_id_fkey"
            columns: ["clinic_id"]
            isOneToOne: false
            referencedRelation: "clinics"
            referencedColumns: ["id"]
          },
        ]
      }
      planos: {
        Row: {
          ativo: boolean
          atualizado_em: string
          descricao: string
          destaque: boolean
          id: string
          implantacao_centavos: number
          limite_profissionais: number | null
          limite_unidades: number | null
          nome: string
          ordem: number
          preco_anual_centavos: number
          preco_mensal_centavos: number
          recursos: string[]
          respostas_ia_mes: number
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          atualizado_em?: string
          descricao: string
          destaque?: boolean
          id: string
          implantacao_centavos?: number
          limite_profissionais?: number | null
          limite_unidades?: number | null
          nome: string
          ordem?: number
          preco_anual_centavos: number
          preco_mensal_centavos: number
          recursos?: string[]
          respostas_ia_mes?: number
        }
        Update: {
          ativo?: boolean
          atualizado_em?: string
          descricao?: string
          destaque?: boolean
          id?: string
          implantacao_centavos?: number
          limite_profissionais?: number | null
          limite_unidades?: number | null
          nome?: string
          ordem?: number
          preco_anual_centavos?: number
          preco_mensal_centavos?: number
          recursos?: string[]
          respostas_ia_mes?: number
        }
        Relationships: []
      }
      procedimentos: {
        Row: {
          ativo: boolean
          clinic_id: string
          created_at: string | null
          descricao: string | null
          duracao_minutos: number
          especialidade: string
          id: number
          nome_popular: string | null
          preco: number
          procedimento: string
          tipo_agendamento: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          clinic_id: string
          created_at?: string | null
          descricao?: string | null
          duracao_minutos?: number
          especialidade: string
          id?: number
          nome_popular?: string | null
          preco: number
          procedimento: string
          tipo_agendamento?: string
        }
        Update: {
          ativo?: boolean
          clinic_id?: string
          created_at?: string | null
          descricao?: string | null
          duracao_minutos?: number
          especialidade?: string
          id?: number
          nome_popular?: string | null
          preco?: number
          procedimento?: string
          tipo_agendamento?: string
        }
        Relationships: [
          {
            foreignKeyName: "procedimentos_clinic_id_fkey"
            columns: ["clinic_id"]
            isOneToOne: false
            referencedRelation: "clinics"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          accepts_email: boolean | null
          accepts_whatsapp: boolean | null
          birth_date: string | null
          clinic_id: string | null
          cpf: string | null
          created_at: string | null
          email: string | null
          full_name: string | null
          gender: string | null
          id: string
          phone: string | null
          role: string | null
        }
        ComputedFields: never
        Insert: {
          accepts_email?: boolean | null
          accepts_whatsapp?: boolean | null
          birth_date?: string | null
          clinic_id?: string | null
          cpf?: string | null
          created_at?: string | null
          email?: string | null
          full_name?: string | null
          gender?: string | null
          id: string
          phone?: string | null
          role?: string | null
        }
        Update: {
          accepts_email?: boolean | null
          accepts_whatsapp?: boolean | null
          birth_date?: string | null
          clinic_id?: string | null
          cpf?: string | null
          created_at?: string | null
          email?: string | null
          full_name?: string | null
          gender?: string | null
          id?: string
          phone?: string | null
          role?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "profiles_clinic_id_fkey"
            columns: ["clinic_id"]
            isOneToOne: false
            referencedRelation: "clinics"
            referencedColumns: ["id"]
          },
        ]
      }
      profissionais: {
        Row: {
          ativo: boolean
          clinic_id: string
          created_at: string | null
          especialidade: string
          id: string
          nome: string
          unidade_id_padrao: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          clinic_id: string
          created_at?: string | null
          especialidade: string
          id?: string
          nome: string
          unidade_id_padrao?: string | null
          user_id?: string | null
        }
        Update: {
          ativo?: boolean
          clinic_id?: string
          created_at?: string | null
          especialidade?: string
          id?: string
          nome?: string
          unidade_id_padrao?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "profissionais_clinic_id_fkey"
            columns: ["clinic_id"]
            isOneToOne: false
            referencedRelation: "clinics"
            referencedColumns: ["id"]
          },
        ]
      }
      prontuario_fotos: {
        Row: {
          agendamento_id: string | null
          cliente_id: string
          clinic_id: string
          created_at: string
          evolucao_id: string | null
          id: string
          legenda: string | null
          ordem: number
          storage_path: string
          tipo: string
          uploaded_by: string | null
        }
        ComputedFields: never
        Insert: {
          agendamento_id?: string | null
          cliente_id: string
          clinic_id: string
          created_at?: string
          evolucao_id?: string | null
          id?: string
          legenda?: string | null
          ordem?: number
          storage_path: string
          tipo?: string
          uploaded_by?: string | null
        }
        Update: {
          agendamento_id?: string | null
          cliente_id?: string
          clinic_id?: string
          created_at?: string
          evolucao_id?: string | null
          id?: string
          legenda?: string | null
          ordem?: number
          storage_path?: string
          tipo?: string
          uploaded_by?: string | null
        }
        Relationships: []
      }
      salas: {
        Row: {
          ativo: boolean
          capacidade: number
          clinic_id: string
          cor: string | null
          created_at: string
          id: string
          nome: string
          observacoes: string | null
          tipo: string
          unidade_id: string | null
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          capacidade?: number
          clinic_id: string
          cor?: string | null
          created_at?: string
          id?: string
          nome: string
          observacoes?: string | null
          tipo?: string
          unidade_id?: string | null
        }
        Update: {
          ativo?: boolean
          capacidade?: number
          clinic_id?: string
          cor?: string | null
          created_at?: string
          id?: string
          nome?: string
          observacoes?: string | null
          tipo?: string
          unidade_id?: string | null
        }
        Relationships: []
      }
      transacoes: {
        Row: {
          agendamento_id: string | null
          categoria: string
          clinic_id: string
          created_at: string
          criado_por: string | null
          data_transacao: string
          data_vencimento: string | null
          desconto: number
          descricao: string
          forma_pagamento: string
          id: string
          observacoes: string | null
          parcelas: number
          profissional_id: string | null
          status: string
          tipo: string
          updated_at: string
          user_id: string | null
          valor_bruto: number
          valor_liquido: number
        }
        ComputedFields: never
        Insert: {
          agendamento_id?: string | null
          categoria?: string
          clinic_id: string
          created_at?: string
          criado_por?: string | null
          data_transacao?: string
          data_vencimento?: string | null
          desconto?: number
          descricao: string
          forma_pagamento?: string
          id?: string
          observacoes?: string | null
          parcelas?: number
          profissional_id?: string | null
          status?: string
          tipo?: string
          updated_at?: string
          user_id?: string | null
          valor_bruto?: number
          valor_liquido?: number
        }
        Update: {
          agendamento_id?: string | null
          categoria?: string
          clinic_id?: string
          created_at?: string
          criado_por?: string | null
          data_transacao?: string
          data_vencimento?: string | null
          desconto?: number
          descricao?: string
          forma_pagamento?: string
          id?: string
          observacoes?: string | null
          parcelas?: number
          profissional_id?: string | null
          status?: string
          tipo?: string
          updated_at?: string
          user_id?: string | null
          valor_bruto?: number
          valor_liquido?: number
        }
        Relationships: []
      }
      unidades: {
        Row: {
          ativo: boolean
          cidade: string | null
          clinic_id: string
          cor: string | null
          created_at: string
          endereco: string | null
          estado: string | null
          id: string
          nome: string
          principal: boolean
          slug: string | null
          telefone: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          cidade?: string | null
          clinic_id: string
          cor?: string | null
          created_at?: string
          endereco?: string | null
          estado?: string | null
          id?: string
          nome: string
          principal?: boolean
          slug?: string | null
          telefone?: string | null
          updated_at?: string
        }
        Update: {
          ativo?: boolean
          cidade?: string | null
          clinic_id?: string
          cor?: string | null
          created_at?: string
          endereco?: string | null
          estado?: string | null
          id?: string
          nome?: string
          principal?: boolean
          slug?: string | null
          telefone?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      uso_ia: {
        Row: {
          clinic_id: string
          mes: string
          respostas: number
        }
        ComputedFields: never
        Insert: {
          clinic_id: string
          mes: string
          respostas?: number
        }
        Update: {
          clinic_id?: string
          mes?: string
          respostas?: number
        }
        Relationships: [
          {
            foreignKeyName: "uso_ia_clinic_id_fkey"
            columns: ["clinic_id"]
            isOneToOne: false
            referencedRelation: "clinics"
            referencedColumns: ["id"]
          },
        ]
      }
      vertical_templates: {
        Row: {
          categorias: NonNullable<Json>
          cor_primaria: string
          created_at: string
          descricao: string | null
          icone: string
          id: string
          servicos_seed: NonNullable<Json>
          termo_cliente: string
          termo_profissional: string
          termo_servico: string
          vertical: string
        }
        ComputedFields: never
        Insert: {
          categorias?: NonNullable<Json>
          cor_primaria?: string
          created_at?: string
          descricao?: string | null
          icone?: string
          id?: string
          servicos_seed?: NonNullable<Json>
          termo_cliente: string
          termo_profissional: string
          termo_servico: string
          vertical: string
        }
        Update: {
          categorias?: NonNullable<Json>
          cor_primaria?: string
          created_at?: string
          descricao?: string | null
          icone?: string
          id?: string
          servicos_seed?: NonNullable<Json>
          termo_cliente?: string
          termo_profissional?: string
          termo_servico?: string
          vertical?: string
        }
        Relationships: []
      }
    }
    Views: {
      view_atendimento_bot: {
        Row: {
          cpf: string | null
          full_name: string | null
          id: string | null
          phone: string | null
        }
        ComputedFields: never
        Insert: {
          cpf?: string | null
          full_name?: string | null
          id?: string | null
          phone?: string | null
        }
        Update: {
          cpf?: string | null
          full_name?: string | null
          id?: string | null
          phone?: string | null
        }
        Relationships: []
      }
    }
    Functions: {
      _plano_vigente: { Args: { _clinic_id: string }; Returns: string }
      _situacao_assinatura: { Args: { _clinic_id: string }; Returns: string }
      admin_cadastrar_paciente: {
        Args: {
          _birth_date?: string
          _cpf: string
          _full_name: string
          _gender?: string
          _phone: string
        }
        Returns: string
      }
      agenda_profissional_logado: {
        Args: {
          _data_fim: string
          _data_inicio: string
          _profissional_id: string
        }
        Returns: {
          cliente_nome: string
          cliente_telefone: string
          data_horario: string
          data_horario_fim: string
          duracao_minutos: number
          id: string
          observacoes: string
          procedimento_nome: string
          sala_id: string
          status: string
          unidade_id: string
        }[]
      }
      agendar_consulta: {
        Args: {
          _data_horario: string
          _observacoes?: string
          _procedimento_id: number
          _profissional_id: string
          _user_id: string
        }
        Returns: string
      }
      agendar_mensagem: {
        Args: {
          _agendado_para: string
          _agendamento_id: string
          _canal: string
          _cliente_id: string
          _clinic_id: string
          _conteudo: string
          _destino: string
          _evento: string
        }
        Returns: string
      }
      aniversariantes_mes: {
        Args: { _clinic_id: string; _mes: number }
        Returns: {
          dia: number
          id: string
          nome: string
          telefone: string
          total_gasto: number
        }[]
      }
      assinatura_da_clinica: {
        Args: { _clinic_id: string }
        Returns: {
          atrasada_desde: string
          ciclo: string
          limite_profissionais: number
          limite_unidades: number
          plano: string
          plano_nome: string
          proximo_vencimento: string
          situacao: string
          status: string
          teste_ate: string
          valor_centavos: number
        }[]
      }
      buscar_agendamento_completo: {
        Args: { p_cpf: string }
        Returns: {
          clinic_id: string
          cpf: string | null
          created_at: string | null
          data_horario: string
          data_horario_fim: string | null
          id: string
          motivo_cancelamento: string | null
          observacoes: string | null
          pacote_cliente_id: string | null
          presenca_confirmada_em: string | null
          procedimento_id: number
          profissional_id: string | null
          registrado_clairis: boolean
          sala_id: string | null
          status: string
          unidade_id: string | null
          user_id: string
        }[]
        SetofOptions: {
          from: "*"
          to: "agendamentos"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      buscar_paciente_por_cpf: {
        Args: { _cpf: string }
        Returns: {
          full_name: string
          id: string
          phone: string
        }[]
      }
      check_horario_disponivel: {
        Args: {
          _data_horario: string
          _duracao_minutos: number
          _profissional_id: string
        }
        Returns: boolean
      }
      clientes_em_risco: {
        Args: { _clinic_id: string; _dias_sem_voltar?: number }
        Returns: {
          dias_ausente: number
          id: string
          nome: string
          telefone: string
          total_gasto: number
          total_visitas: number
          ultima_visita: string
        }[]
      }
      clinica_em_dia: { Args: { _clinic_id: string }; Returns: boolean }
      clinica_publica: {
        Args: { _slug?: string }
        Returns: {
          aceita_agendamento: boolean
          address: string
          assistente_ia: boolean
          city: string
          id: string
          logo_url: string
          name: string
          phone: string
          primary_color: string
          slug: string
          specialty: string
          state: string
        }[]
      }
      comissoes_profissional_periodo: {
        Args: {
          _data_fim: string
          _data_inicio: string
          _profissional_id: string
        }
        Returns: {
          comissao_total: number
          detalhes: Json
          faturamento: number
          total_atendimentos: number
        }[]
      }
      consumir_resposta_ia: { Args: { _clinic_id: string }; Returns: string }
      consumir_sessao_pacote: {
        Args: { _agendamento_id?: string; _pacote_cliente_id: string }
        Returns: Json
      }
      contar_atendimentos_com_profissional: {
        Args: { _profissional_id: string; _user_id: string }
        Returns: number
      }
      criar_clinica: {
        Args: { _name: string; _slug: string; _vertical: string }
        Returns: string
      }
      dashboard_metricas: {
        Args: { _clinic_id: string; _data_fim: string; _data_inicio: string }
        Returns: Json
      }
      dre_mensal: {
        Args: { _ano: number; _clinic_id: string; _mes: number }
        Returns: Json
      }
      faturamento_diario: {
        Args: { _clinic_id: string; _data_fim: string; _data_inicio: string }
        Returns: {
          atendimentos: number
          dia: string
          faturamento: number
        }[]
      }
      fluxo_caixa_periodo: {
        Args: { _clinic_id: string; _data_fim: string; _data_inicio: string }
        Returns: {
          dia: string
          entradas: number
          saidas: number
          saldo: number
        }[]
      }
      get_datas_bloqueadas: {
        Args: { _profissional_id: string }
        Returns: string[]
      }
      get_dias_trabalho: {
        Args: { _profissional_id: string }
        Returns: number[]
      }
      get_horarios_disponiveis: {
        Args: {
          _data: string
          _duracao_minutos: number
          _profissional_id: string
        }
        Returns: {
          horario: string
        }[]
      }
      get_horarios_ocupados: {
        Args: { _data: string; _profissional_id: string }
        Returns: {
          fim: string
          inicio: string
        }[]
      }
      get_profissional_preferido: {
        Args: { _especialidade: string; _user_id: string }
        Returns: {
          profissional_id: string
          profissional_nome: string
          total_atendimentos: number
        }[]
      }
      get_user_role: { Args: { _user_id: string }; Returns: string }
      has_clinic_role: {
        Args: {
          _clinic_id: string
          _roles: Database["public"]["Enums"]["clinic_role"][]
          _user_id: string
        }
        Returns: boolean
      }
      is_clinic_member: {
        Args: { _clinic_id: string; _user_id: string }
        Returns: boolean
      }
      meus_profissionais: {
        Args: Record<PropertyKey, never>
        Returns: {
          clinic_id: string
          especialidade: string
          id: string
          nome: string
        }[]
      }
      ranking_profissionais: {
        Args: { _clinic_id: string; _data_fim: string; _data_inicio: string }
        Returns: {
          nome: string
          profissional_id: string
          receita: number
          total_atendimentos: number
        }[]
      }
      ranking_servicos: {
        Args: { _clinic_id: string; _data_fim: string; _data_inicio: string }
        Returns: {
          nome: string
          procedimento_id: number
          receita: number
          total_atendimentos: number
        }[]
      }
      relatorio_comissoes_clinica: {
        Args: { _clinic_id: string; _data_fim: string; _data_inicio: string }
        Returns: {
          comissao: number
          faturamento: number
          nome: string
          profissional_id: string
          total_atendimentos: number
        }[]
      }
      salvar_horarios_profissional: {
        Args: { _horarios: Json; _profissional_id: string }
        Returns: undefined
      }
      user_clinics: { Args: { _user_id: string }; Returns: string[] }
      vender_pacote: {
        Args: {
          _cliente_id: string
          _forma_pagamento?: string
          _pacote_id: string
          _valor_pago: number
        }
        Returns: string
      }
      verificar_conflito_sala: {
        Args: {
          _excluir_agendamento?: string
          _fim: string
          _inicio: string
          _sala_id: string
        }
        Returns: boolean
      }
    }
    Enums: {
      clinic_role: "owner" | "admin" | "professional" | "reception"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      clinic_role: ["owner", "admin", "professional", "reception"],
    },
  },
} as const
