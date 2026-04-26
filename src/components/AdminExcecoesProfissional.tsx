import React, { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Trash2, Plus } from "lucide-react";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { useToast } from "@/hooks/use-toast";

interface Props {
  profissionalId: string;
  profissionalNome: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

interface Excecao {
  id: string;
  data: string;
  tipo: string;
  descricao: string | null;
}

const tipoLabels: Record<string, { label: string; color: string }> = {
  folga: { label: "Folga", color: "bg-amber-500/20 text-amber-700 dark:text-amber-400" },
  ferias: { label: "Férias", color: "bg-blue-500/20 text-blue-700 dark:text-blue-400" },
  feriado: { label: "Feriado", color: "bg-emerald-500/20 text-emerald-700 dark:text-emerald-400" },
};

export function AdminExcecoesProfissional({ profissionalId, profissionalNome, open, onOpenChange }: Props) {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [selectedDate, setSelectedDate] = useState<Date>();
  const [tipo, setTipo] = useState("folga");
  const [descricao, setDescricao] = useState("");

  const { data: excecoes = [] } = useQuery({
    queryKey: ["excecoes-profissional", profissionalId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("excecoes_profissional")
        .select("*")
        .eq("profissional_id", profissionalId)
        .order("data");
      if (error) throw error;
      return data as Excecao[];
    },
    enabled: open,
  });

  const addMutation = useMutation({
    mutationFn: async () => {
      if (!selectedDate) return;
      const { data: prof } = await supabase
        .from("profissionais").select("clinic_id").eq("id", profissionalId).single();
      if (!prof?.clinic_id) throw new Error("Profissional sem clínica");
      const { error } = await supabase.from("excecoes_profissional").insert({
        clinic_id: prof.clinic_id,
        profissional_id: profissionalId,
        data: format(selectedDate, "yyyy-MM-dd"),
        tipo,
        descricao: descricao.trim() || null,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["excecoes-profissional", profissionalId] });
      setSelectedDate(undefined);
      setDescricao("");
      toast({ title: "Exceção adicionada" });
    },
    onError: (e: any) => {
      if (e.message?.includes("duplicate")) {
        toast({ title: "Esta data já está marcada", variant: "destructive" });
      } else {
        toast({ title: "Erro ao adicionar", variant: "destructive" });
      }
    },
  });

  const removeMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("excecoes_profissional").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["excecoes-profissional", profissionalId] });
      toast({ title: "Exceção removida" });
    },
  });

  const exceptionDates = excecoes.map(e => new Date(e.data + "T00:00:00"));

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="font-display">Exceções — {profissionalNome}</DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          {/* Calendar */}
          <Calendar
            mode="single"
            selected={selectedDate}
            onSelect={setSelectedDate}
            modifiers={{ exception: exceptionDates }}
            modifiersStyles={{ exception: { backgroundColor: "hsl(var(--destructive) / 0.15)", color: "hsl(var(--destructive))", fontWeight: "bold" } }}
            disabled={(d) => d < new Date(new Date().setHours(0, 0, 0, 0))}
            className="rounded-lg border mx-auto"
          />

          {/* Add form */}
          {selectedDate && (
            <div className="space-y-3 p-3 bg-muted/30 rounded-lg border">
              <p className="text-sm font-medium">
                {format(selectedDate, "dd 'de' MMMM 'de' yyyy", { locale: ptBR })}
              </p>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <Label className="text-xs">Tipo</Label>
                  <Select value={tipo} onValueChange={setTipo}>
                    <SelectTrigger className="h-9 text-xs">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="folga">Folga</SelectItem>
                      <SelectItem value="ferias">Férias</SelectItem>
                      <SelectItem value="feriado">Feriado</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Descrição</Label>
                  <Input className="h-9 text-xs" value={descricao} onChange={e => setDescricao(e.target.value)} placeholder="Opcional" />
                </div>
              </div>
              <Button
                size="sm"
                className="w-full gap-2"
                onClick={() => addMutation.mutate()}
                disabled={addMutation.isPending}
              >
                <Plus className="w-3.5 h-3.5" /> Adicionar Exceção
              </Button>
            </div>
          )}

          {/* List */}
          {excecoes.length > 0 && (
            <div className="space-y-2">
              <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Exceções cadastradas</h4>
              {excecoes.map(e => {
                const t = tipoLabels[e.tipo] || tipoLabels.folga;
                return (
                  <div key={e.id} className="flex items-center justify-between p-2 rounded-lg border bg-card">
                    <div className="flex items-center gap-2">
                      <Badge variant="outline" className={`${t.color} text-xs`}>{t.label}</Badge>
                      <span className="text-sm font-medium">
                        {format(new Date(e.data + "T00:00:00"), "dd/MM/yyyy")}
                      </span>
                      {e.descricao && <span className="text-xs text-muted-foreground">— {e.descricao}</span>}
                    </div>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-7 w-7 text-destructive hover:text-destructive"
                      onClick={() => removeMutation.mutate(e.id)}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </Button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}


