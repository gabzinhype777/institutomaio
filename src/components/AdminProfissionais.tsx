import React, { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { CATEGORY_ORDER } from "@/lib/categoryOrder";
import { Plus, Pencil, Trash2, X, Check, Clock, CalendarOff, CalendarDays } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { format } from "date-fns";
import { motion } from "framer-motion";
import { AdminHorariosProfissional } from "./AdminHorariosProfissional";
import { AdminExcecoesProfissional } from "./AdminExcecoesProfissional";

interface Profissional {
  id: string;
  nome: string;
  especialidade: string;
  ativo: boolean;
  user_id: string | null;
}

import { useActiveClinic } from "@/hooks/useActiveClinic";

export function AdminProfissionais() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { clinic } = useActiveClinic();
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [nome, setNome] = useState("");
  const [especialidades, setEspecialidades] = useState<string[]>([]);
  const [userIdInput, setUserIdInput] = useState("");
  const [horariosProfId, setHorariosProfId] = useState<string | null>(null);
  const [horariosProfNome, setHorariosProfNome] = useState("");
  const [excecoesProfId, setExcecoesProfId] = useState<string | null>(null);
  const [excecoesProfNome, setExcecoesProfNome] = useState("");

  const { data: profissionais = [], isLoading } = useQuery({
    queryKey: ["admin-profissionais", clinic?.id],
    enabled: !!clinic,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("profissionais")
        .select("*")
        .eq("clinic_id", clinic!.id)
        .order("nome");
      if (error) throw error;
      return data as Profissional[];
    },
  });

  const today = format(new Date(), "yyyy-MM-dd");
  const tomorrow = format(new Date(Date.now() + 86400000), "yyyy-MM-dd");

  const { data: agendamentoCounts = {} } = useQuery({
    queryKey: ["admin-prof-counts", today],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("agendamentos")
        .select("profissional_id")
        .gte("data_horario", today)
        .lt("data_horario", tomorrow)
        .neq("status", "cancelado");
      if (error) throw error;
      const counts: Record<string, number> = {};
      for (const a of data ?? []) {
        if (a.profissional_id) {
          counts[a.profissional_id] = (counts[a.profissional_id] || 0) + 1;
        }
      }
      return counts;
    },
    staleTime: 60_000,
  });

  const upsertMutation = useMutation({
    mutationFn: async (prof: { id?: string; nome: string; especialidades: string[]; user_id: string | null }) => {
      if (!clinic) throw new Error("Sem clínica ativa");
      const especialidade = prof.especialidades.join(", ");
      if (prof.id) {
        const { error } = await supabase
          .from("profissionais")
          .update({ nome: prof.nome, especialidade, user_id: prof.user_id })
          .eq("id", prof.id);
        if (error) throw error;
      } else {
        const { data, error } = await supabase
          .from("profissionais")
          .insert({ nome: prof.nome, especialidade, clinic_id: clinic.id, user_id: prof.user_id })
          .select("id")
          .single();
        if (error) throw error;

        // Auto-create default working hours
        const defaultHorarios: Array<{
          clinic_id: string;
          profissional_id: string;
          dia_semana: number;
          hora_inicio: string;
          hora_fim: string;
          tipo: string;
        }> = [];

        for (const dia of [1, 2, 3, 4, 5]) {
          defaultHorarios.push(
            { clinic_id: clinic.id, profissional_id: data.id, dia_semana: dia, hora_inicio: "08:00", hora_fim: "12:00", tipo: "expediente" },
            { clinic_id: clinic.id, profissional_id: data.id, dia_semana: dia, hora_inicio: "12:00", hora_fim: "14:00", tipo: "intervalo" },
            { clinic_id: clinic.id, profissional_id: data.id, dia_semana: dia, hora_inicio: "14:00", hora_fim: "18:00", tipo: "expediente" },
          );
        }
        defaultHorarios.push(
          { clinic_id: clinic.id, profissional_id: data.id, dia_semana: 6, hora_inicio: "08:00", hora_fim: "12:00", tipo: "expediente" },
        );

        await supabase.from("horarios_profissional").insert(defaultHorarios);
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-profissionais"] });
      resetForm();
      toast({ title: editingId ? "Profissional atualizado" : "Profissional cadastrado" });
    },
    onError: () => {
      toast({ title: "Erro ao salvar", variant: "destructive" });
    },
  });

  const toggleMutation = useMutation({
    mutationFn: async ({ id, ativo }: { id: string; ativo: boolean }) => {
      const { error } = await supabase
        .from("profissionais")
        .update({ ativo })
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-profissionais"] });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("profissionais").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-profissionais"] });
      toast({ title: "Profissional removido" });
    },
    onError: () => {
      toast({ title: "Erro ao remover", description: "Pode haver agendamentos vinculados.", variant: "destructive" });
    },
  });

  const resetForm = () => {
    setShowForm(false);
    setEditingId(null);
    setNome("");
    setEspecialidades([]);
    setUserIdInput("");
  };

  const startEdit = (p: Profissional) => {
    setEditingId(p.id);
    setNome(p.nome);
    setEspecialidades(p.especialidade ? p.especialidade.split(", ").filter(Boolean) : []);
    setUserIdInput(p.user_id ?? "");
    setShowForm(true);
  };

  const toggleEspecialidade = (cat: string) => {
    setEspecialidades((prev) =>
      prev.includes(cat) ? prev.filter((c) => c !== cat) : [...prev, cat]
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!nome.trim() || especialidades.length === 0) return;
    const trimmedUserId = userIdInput.trim();
    if (trimmedUserId && !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(trimmedUserId)) {
      toast({ title: "User ID inválido", description: "Use o UUID do usuário (auth).", variant: "destructive" });
      return;
    }
    upsertMutation.mutate({
      id: editingId ?? undefined,
      nome: nome.trim(),
      especialidades,
      user_id: trimmedUserId || null,
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-display font-bold text-foreground tracking-wide">
          Gerenciar Profissionais
        </h2>
        {!showForm && (
          <Button onClick={() => setShowForm(true)} size="sm" className="gap-2">
            <Plus className="w-4 h-4" /> Novo
          </Button>
        )}
      </div>

      {showForm && (
        <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}>
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-lg font-display">
                {editingId ? "Editar Profissional" : "Novo Profissional"}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="nome">Nome</Label>
                    <Input id="nome" value={nome} onChange={(e) => setNome(e.target.value)} placeholder="Dr. João Silva" />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label>Especialidades *</Label>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {CATEGORY_ORDER.map((cat) => (
                      <label
                        key={cat}
                        className="flex items-center gap-2 cursor-pointer rounded-md border border-input px-3 py-2 text-sm hover:bg-accent/50 transition-colors has-[data-state=checked]:bg-accent has-[data-state=checked]:border-primary"
                      >
                        <Checkbox
                          checked={especialidades.includes(cat)}
                          onCheckedChange={() => toggleEspecialidade(cat)}
                        />
                        <span className="truncate">{cat}</span>
                      </label>
                    ))}
                  </div>
                {especialidades.length === 0 && (
                    <p className="text-xs text-muted-foreground">Selecione ao menos uma especialidade</p>
                  )}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="user_id">User ID (opcional — vincula ao Portal do Profissional)</Label>
                  <Input
                    id="user_id"
                    value={userIdInput}
                    onChange={(e) => setUserIdInput(e.target.value)}
                    placeholder="UUID do usuário autenticado (auth.users.id)"
                    className="font-mono text-xs"
                  />
                  <p className="text-[11px] text-muted-foreground">
                    Cole aqui o ID do usuário (Supabase → Authentication → Users) para que ele possa acessar o Portal do Profissional em <code>/profissional</code>.
                  </p>
                </div>
                <div className="flex gap-2">
                  <Button type="submit" disabled={upsertMutation.isPending} size="sm" className="gap-2">
                    <Check className="w-4 h-4" /> Salvar
                  </Button>
                  <Button type="button" variant="ghost" size="sm" onClick={resetForm} className="gap-2">
                    <X className="w-4 h-4" /> Cancelar
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        </motion.div>
      )}

      {isLoading ? (
        <div className="flex justify-center py-12">
          <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
        </div>
      ) : profissionais.length === 0 ? (
        <p className="text-center text-muted-foreground py-12 font-body">Nenhum profissional cadastrado.</p>
      ) : (
        <Card>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Nome</TableHead>
                  <TableHead>Especialidade</TableHead>
                  <TableHead className="text-center">Ativo</TableHead>
                  <TableHead className="text-right">Ações</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {profissionais.map((p) => (
                  <TableRow key={p.id}>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <span className="font-medium">{p.nome}</span>
                        {(agendamentoCounts[p.id] ?? 0) > 0 && (
                          <Badge variant="secondary" className="text-[10px] gap-1 px-1.5 py-0">
                            <CalendarDays className="w-3 h-3" />
                            {agendamentoCounts[p.id]} hoje
                          </Badge>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-wrap gap-1">
                        {p.especialidade.split(", ").filter(Boolean).map((esp) => (
                          <Badge key={esp} variant="secondary" className="text-[11px] px-1.5 py-0">
                            {esp}
                          </Badge>
                        ))}
                      </div>
                    </TableCell>
                    <TableCell className="text-center">
                      <Switch
                        checked={p.ativo}
                        onCheckedChange={(checked) => toggleMutation.mutate({ id: p.id, ativo: checked })}
                      />
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-1">
                        <Button variant="ghost" size="icon" onClick={() => { setHorariosProfId(p.id); setHorariosProfNome(p.nome); }} className="h-8 w-8" title="Horários">
                          <Clock className="w-4 h-4" />
                        </Button>
                        <Button variant="ghost" size="icon" onClick={() => { setExcecoesProfId(p.id); setExcecoesProfNome(p.nome); }} className="h-8 w-8" title="Exceções">
                          <CalendarOff className="w-4 h-4" />
                        </Button>
                        <Button variant="ghost" size="icon" onClick={() => startEdit(p)} className="h-8 w-8">
                          <Pencil className="w-4 h-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => deleteMutation.mutate(p.id)}
                          className="h-8 w-8 text-destructive hover:text-destructive"
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}

      {horariosProfId && (
        <AdminHorariosProfissional
          profissionalId={horariosProfId}
          profissionalNome={horariosProfNome}
          open={!!horariosProfId}
          onOpenChange={(open) => { if (!open) setHorariosProfId(null); }}
        />
      )}

      {excecoesProfId && (
        <AdminExcecoesProfissional
          profissionalId={excecoesProfId}
          profissionalNome={excecoesProfNome}
          open={!!excecoesProfId}
          onOpenChange={(open) => { if (!open) setExcecoesProfId(null); }}
        />
      )}
    </div>
  );
}


