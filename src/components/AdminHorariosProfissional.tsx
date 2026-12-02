import React, { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Check, X } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

const DIAS_SEMANA = [
  { value: 1, label: "Segunda" },
  { value: 2, label: "Terça" },
  { value: 3, label: "Quarta" },
  { value: 4, label: "Quinta" },
  { value: 5, label: "Sexta" },
  { value: 6, label: "Sábado" },
  { value: 0, label: "Domingo" },
];

interface DiaConfig {
  ativo: boolean;
  expediente_inicio: string;
  expediente_fim: string;
  intervalo_ativo: boolean;
  intervalo_inicio: string;
  intervalo_fim: string;
}

const DEFAULT_DIA: DiaConfig = {
  ativo: false,
  expediente_inicio: "08:00",
  expediente_fim: "18:00",
  intervalo_ativo: true,
  intervalo_inicio: "12:00",
  intervalo_fim: "14:00",
};

const DEFAULT_CONFIG: Record<number, DiaConfig> = {
  1: { ...DEFAULT_DIA, ativo: true },
  2: { ...DEFAULT_DIA, ativo: true },
  3: { ...DEFAULT_DIA, ativo: true },
  4: { ...DEFAULT_DIA, ativo: true },
  5: { ...DEFAULT_DIA, ativo: true },
  6: { ativo: true, expediente_inicio: "08:00", expediente_fim: "12:00", intervalo_ativo: false, intervalo_inicio: "12:00", intervalo_fim: "14:00" },
  0: { ...DEFAULT_DIA, ativo: false },
};

interface Props {
  profissionalId: string;
  profissionalNome: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function AdminHorariosProfissional({ profissionalId, profissionalNome, open, onOpenChange }: Props) {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [config, setConfig] = useState<Record<number, DiaConfig>>(() => ({ ...DEFAULT_CONFIG }));
  const [saving, setSaving] = useState(false);

  const { data: horarios, isLoading } = useQuery({
    queryKey: ["horarios-profissional", profissionalId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("horarios_profissional")
        .select("*")
        .eq("profissional_id", profissionalId);
      if (error) throw error;
      return data;
    },
    enabled: open && !!profissionalId,
  });

  // Populate config from DB data
  useEffect(() => {
    if (!horarios) return;

    if (horarios.length === 0) {
      setConfig({ ...DEFAULT_CONFIG });
      return;
    }

    const newConfig: Record<number, DiaConfig> = {};
    for (const dia of DIAS_SEMANA) {
      const expedientes = horarios.filter(h => h.dia_semana === dia.value && h.tipo === "expediente");
      const intervalos = horarios.filter(h => h.dia_semana === dia.value && h.tipo === "intervalo");

      if (expedientes.length === 0) {
        newConfig[dia.value] = { ...DEFAULT_DIA, ativo: false };
      } else {
        // Find overall start/end from expediente blocks
        const starts = expedientes.map(e => e.hora_inicio).sort();
        const ends = expedientes.map(e => e.hora_fim).sort();
        const intervalo = intervalos[0];

        newConfig[dia.value] = {
          ativo: true,
          expediente_inicio: starts[0].slice(0, 5),
          expediente_fim: ends[ends.length - 1].slice(0, 5),
          intervalo_ativo: !!intervalo,
          intervalo_inicio: intervalo ? intervalo.hora_inicio.slice(0, 5) : "12:00",
          intervalo_fim: intervalo ? intervalo.hora_fim.slice(0, 5) : "14:00",
        };
      }
    }
    setConfig(newConfig);
  }, [horarios]);

  const handleSave = async () => {
    setSaving(true);
    try {
      // Get clinic_id from professional
      const { data: prof } = await supabase
        .from("profissionais").select("clinic_id").eq("id", profissionalId).single();
      if (!prof?.clinic_id) throw new Error("Profissional sem clínica");
      const clinicId = prof.clinic_id;

      // Build new records
      const records: Array<{
        clinic_id: string;
        profissional_id: string;
        dia_semana: number;
        hora_inicio: string;
        hora_fim: string;
        tipo: string;
      }> = [];

      for (const dia of DIAS_SEMANA) {
        const dc = config[dia.value];
        if (!dc?.ativo) continue;
        if (dc.expediente_inicio >= dc.expediente_fim || (dc.intervalo_ativo && (
          dc.intervalo_inicio <= dc.expediente_inicio || dc.intervalo_fim >= dc.expediente_fim || dc.intervalo_inicio >= dc.intervalo_fim
        ))) throw new Error(`Confira início, fim e intervalo de ${dia.label}`);

        if (dc.intervalo_ativo && dc.intervalo_inicio && dc.intervalo_fim) {
          records.push(
            { clinic_id: clinicId, profissional_id: profissionalId, dia_semana: dia.value, hora_inicio: dc.expediente_inicio, hora_fim: dc.intervalo_inicio, tipo: "expediente" },
            { clinic_id: clinicId, profissional_id: profissionalId, dia_semana: dia.value, hora_inicio: dc.intervalo_inicio, hora_fim: dc.intervalo_fim, tipo: "intervalo" },
            { clinic_id: clinicId, profissional_id: profissionalId, dia_semana: dia.value, hora_inicio: dc.intervalo_fim, hora_fim: dc.expediente_fim, tipo: "expediente" },
          );
        } else {
          records.push({ clinic_id: clinicId, profissional_id: profissionalId, dia_semana: dia.value, hora_inicio: dc.expediente_inicio, hora_fim: dc.expediente_fim, tipo: "expediente" });
        }
      }

      const { error: saveError } = await supabase.rpc("salvar_horarios_profissional", {
        _profissional_id: profissionalId,
        _horarios: records,
      });
      if (saveError) throw saveError;

      queryClient.invalidateQueries({ queryKey: ["horarios-profissional", profissionalId] });
      queryClient.invalidateQueries({ queryKey: ["dias-trabalho", profissionalId] });
      queryClient.invalidateQueries({ queryKey: ["horarios-disponiveis", profissionalId] });
      toast({ title: "Horários salvos com sucesso" });
      onOpenChange(false);
    } catch (error: any) {
      toast({ title: "Erro ao salvar horários", description: error.message, variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  const updateDia = (dia: number, updates: Partial<DiaConfig>) => {
    setConfig(prev => ({ ...prev, [dia]: { ...prev[dia], ...updates } }));
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="font-display">Horários — {profissionalNome}</DialogTitle>
        </DialogHeader>

        {isLoading ? (
          <div className="flex justify-center py-8">
            <div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin" />
          </div>
        ) : (
          <div className="space-y-3">
            {DIAS_SEMANA.map(dia => {
              const dc = config[dia.value];
              if (!dc) return null;

              return (
                <Card key={dia.value} className={!dc.ativo ? "opacity-50" : ""}>
                  <CardContent className="p-3 space-y-2">
                    <div className="flex items-center justify-between">
                      <Label className="text-sm font-semibold font-display">{dia.label}</Label>
                      <Switch
                        checked={dc.ativo}
                        onCheckedChange={(checked) => updateDia(dia.value, { ativo: checked })}
                      />
                    </div>

                    {dc.ativo && (
                      <div className="space-y-2 pl-1">
                        <div className="flex items-center gap-2">
                          <Label className="text-xs text-muted-foreground w-16 shrink-0">Início</Label>
                          <Input
                            type="time"
                            value={dc.expediente_inicio}
                            onChange={(e) => updateDia(dia.value, { expediente_inicio: e.target.value })}
                            className="h-8 text-sm"
                          />
                          <Label className="text-xs text-muted-foreground w-10 shrink-0">Fim</Label>
                          <Input
                            type="time"
                            value={dc.expediente_fim}
                            onChange={(e) => updateDia(dia.value, { expediente_fim: e.target.value })}
                            className="h-8 text-sm"
                          />
                        </div>

                        <div className="flex items-center gap-2">
                          <Switch
                            checked={dc.intervalo_ativo}
                            onCheckedChange={(checked) => updateDia(dia.value, { intervalo_ativo: checked })}
                            className="scale-75"
                          />
                          <Label className="text-xs text-muted-foreground">Intervalo</Label>
                          {dc.intervalo_ativo && (
                            <>
                              <Input
                                type="time"
                                value={dc.intervalo_inicio}
                                onChange={(e) => updateDia(dia.value, { intervalo_inicio: e.target.value })}
                                className="h-8 text-sm"
                              />
                              <span className="text-xs text-muted-foreground">—</span>
                              <Input
                                type="time"
                                value={dc.intervalo_fim}
                                onChange={(e) => updateDia(dia.value, { intervalo_fim: e.target.value })}
                                className="h-8 text-sm"
                              />
                            </>
                          )}
                        </div>
                      </div>
                    )}
                  </CardContent>
                </Card>
              );
            })}

            <div className="flex gap-2 pt-2">
              <Button onClick={handleSave} disabled={saving} size="sm" className="gap-2">
                <Check className="w-4 h-4" /> {saving ? "Salvando..." : "Salvar"}
              </Button>
              <Button variant="ghost" size="sm" onClick={() => onOpenChange(false)} className="gap-2">
                <X className="w-4 h-4" /> Cancelar
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}


