import React, { useState } from "react";
import { Textarea } from "@/components/ui/textarea";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Plus, Pencil, Trash2, X, Check } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { motion } from "framer-motion";

interface Procedimento {
  id: number;
  procedimento: string;
  nome_popular: string | null;
  especialidade: string;
  preco: number;
  duracao_minutos: number;
  ativo: boolean;
  descricao: string | null;
}

import { useActiveClinic } from "@/hooks/useActiveClinic";

export function AdminProcedimentos() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { clinic } = useActiveClinic();
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [procedimento, setProcedimento] = useState("");
  const [nomePopular, setNomePopular] = useState("");
  const [especialidade, setEspecialidade] = useState("");
  const [preco, setPreco] = useState("");
  const [duracao, setDuracao] = useState("30");
  const [descricao, setDescricao] = useState("");

  const { data: procedimentos = [], isLoading } = useQuery({
    queryKey: ["admin-procedimentos", clinic?.id],
    enabled: !!clinic,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("procedimentos")
        .select("*")
        .eq("clinic_id", clinic!.id)
        .order("especialidade, procedimento");
      if (error) throw error;
      return data as unknown as Procedimento[];
    },
  });

  const upsertMutation = useMutation({
    mutationFn: async (p: { id?: number; procedimento: string; nome_popular: string | null; especialidade: string; preco: number; duracao_minutos: number; descricao: string | null }) => {
      if (p.id) {
        const { error } = await supabase.from("procedimentos").update({
          procedimento: p.procedimento,
          nome_popular: p.nome_popular,
          especialidade: p.especialidade,
          preco: p.preco,
          duracao_minutos: p.duracao_minutos,
          descricao: p.descricao,
        } as any).eq("id", p.id);
        if (error) throw error;
      } else {
        if (!clinic) throw new Error("Sem clínica ativa");
        const { error } = await supabase.from("procedimentos").insert({
          procedimento: p.procedimento,
          nome_popular: p.nome_popular,
          especialidade: p.especialidade,
          preco: p.preco,
          duracao_minutos: p.duracao_minutos,
          descricao: p.descricao,
          clinic_id: clinic.id,
        } as any);
        if (error) throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-procedimentos"] });
      queryClient.invalidateQueries({ queryKey: ["procedimentos"] });
      resetForm();
      toast({ title: editingId ? "Procedimento atualizado" : "Procedimento cadastrado" });
    },
    onError: () => toast({ title: "Erro ao salvar", variant: "destructive" }),
  });

  const toggleMutation = useMutation({
    mutationFn: async ({ id, ativo }: { id: number; ativo: boolean }) => {
      const { error } = await supabase.from("procedimentos").update({ ativo }).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-procedimentos"] });
      queryClient.invalidateQueries({ queryKey: ["procedimentos"] });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: number) => {
      const { error } = await supabase.from("procedimentos").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-procedimentos"] });
      queryClient.invalidateQueries({ queryKey: ["procedimentos"] });
      toast({ title: "Procedimento removido" });
    },
    onError: () => toast({ title: "Erro ao remover", description: "Pode haver agendamentos vinculados.", variant: "destructive" }),
  });

  const resetForm = () => {
    setShowForm(false);
    setEditingId(null);
    setProcedimento("");
    setNomePopular("");
    setEspecialidade("");
    setPreco("");
    setDuracao("30");
    setDescricao("");
  };

  const startEdit = (p: Procedimento) => {
    setEditingId(p.id);
    setProcedimento(p.procedimento);
    setNomePopular(p.nome_popular || "");
    setEspecialidade(p.especialidade);
    setPreco(String(p.preco));
    setDuracao(String(p.duracao_minutos));
    setDescricao(p.descricao || "");
    setShowForm(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!procedimento.trim() || !especialidade.trim() || !preco) return;
    upsertMutation.mutate({
      id: editingId ?? undefined,
      procedimento: procedimento.trim(),
      nome_popular: nomePopular.trim() || null,
      especialidade: especialidade.trim(),
      preco: parseFloat(preco),
      duracao_minutos: parseInt(duracao) || 30,
      descricao: descricao.trim() || null,
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-display font-bold text-foreground tracking-wide">
          Gerenciar Procedimentos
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
                {editingId ? "Editar Procedimento" : "Novo Procedimento"}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="proc-nome">Nome Técnico</Label>
                    <Input id="proc-nome" value={procedimento} onChange={e => setProcedimento(e.target.value)} placeholder="Restauração em resina" />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="proc-popular">Nome Popular</Label>
                    <Input id="proc-popular" value={nomePopular} onChange={e => setNomePopular(e.target.value)} placeholder="Obturação" />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="proc-esp">Especialidade</Label>
                    <Input id="proc-esp" value={especialidade} onChange={e => setEspecialidade(e.target.value)} placeholder="Ortodontia" />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-2">
                      <Label htmlFor="proc-preco">Preço (R$)</Label>
                      <Input id="proc-preco" type="number" step="0.01" min="0" value={preco} onChange={e => setPreco(e.target.value)} placeholder="150.00" />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="proc-dur">Duração (min)</Label>
                      <Input id="proc-dur" type="number" min="5" step="5" value={duracao} onChange={e => setDuracao(e.target.value)} placeholder="30" />
                    </div>
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="proc-desc">Descrição / Benefícios</Label>
                  <Textarea id="proc-desc" value={descricao} onChange={e => setDescricao(e.target.value)} placeholder="Descreva o procedimento, benefícios e informações para o paciente..." rows={3} />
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
      ) : procedimentos.length === 0 ? (
        <p className="text-center text-muted-foreground py-12 font-body">Nenhum procedimento cadastrado.</p>
      ) : (
        <Card>
          <CardContent className="p-0 overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Procedimento</TableHead>
                  <TableHead className="hidden sm:table-cell">Especialidade</TableHead>
                  <TableHead className="text-right">Preço</TableHead>
                  <TableHead className="text-center">Min</TableHead>
                  <TableHead className="text-center">Ativo</TableHead>
                  <TableHead className="text-right">Ações</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {procedimentos.map((p) => (
                  <TableRow key={p.id} className={!p.ativo ? "opacity-50" : ""}>
                    <TableCell>
                      <div>
                        <span className="font-medium">{p.nome_popular || p.procedimento}</span>
                        {p.nome_popular && (
                          <span className="block text-xs text-muted-foreground">{p.procedimento}</span>
                        )}
                      </div>
                    </TableCell>
                    <TableCell className="hidden sm:table-cell text-muted-foreground">{p.especialidade}</TableCell>
                    <TableCell className="text-right">R$ {Number(p.preco).toFixed(2).replace(".", ",")}</TableCell>
                    <TableCell className="text-center text-muted-foreground">{p.duracao_minutos}</TableCell>
                    <TableCell className="text-center">
                      <Switch checked={p.ativo} onCheckedChange={(checked) => toggleMutation.mutate({ id: p.id, ativo: checked })} />
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-1">
                        <Button variant="ghost" size="icon" onClick={() => startEdit(p)} className="h-8 w-8">
                          <Pencil className="w-4 h-4" />
                        </Button>
                        <AlertDialog>
                          <AlertDialogTrigger asChild>
                            <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive hover:text-destructive">
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </AlertDialogTrigger>
                          <AlertDialogContent>
                            <AlertDialogHeader>
                              <AlertDialogTitle>Remover procedimento?</AlertDialogTitle>
                              <AlertDialogDescription>
                                Esta ação não pode ser desfeita. Procedimentos com agendamentos vinculados não podem ser removidos.
                              </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel>Cancelar</AlertDialogCancel>
                              <AlertDialogAction onClick={() => deleteMutation.mutate(p.id)}>Remover</AlertDialogAction>
                            </AlertDialogFooter>
                          </AlertDialogContent>
                        </AlertDialog>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}
    </div>
  );
}


