import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useActiveClinic } from "@/hooks/useActiveClinic";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter,
} from "@/components/ui/dialog";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { Plus, ArrowDownCircle, ArrowUpCircle, Receipt } from "lucide-react";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { refreshAppointmentData } from "@/lib/scheduling";

const formatBRL = (v: number) =>
  v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

const FORMAS = [
  { v: "dinheiro", l: "Dinheiro" },
  { v: "pix", l: "PIX" },
  { v: "credito", l: "Crédito" },
  { v: "debito", l: "Débito" },
  { v: "boleto", l: "Boleto" },
  { v: "outro", l: "Outro" },
];

const CATEGORIAS = [
  { v: "servico", l: "Serviço" },
  { v: "produto", l: "Produto" },
  { v: "despesa", l: "Despesa" },
  { v: "salario", l: "Salário" },
  { v: "outro", l: "Outro" },
];

export function AdminTransacoes() {
  const { clinic } = useActiveClinic();
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    tipo: "entrada" as "entrada" | "saida",
    categoria: "servico",
    descricao: "",
    valor_bruto: "",
    desconto: "0",
    forma_pagamento: "dinheiro",
    parcelas: "1",
    observacoes: "",
  });

  const { data: transacoes, isLoading } = useQuery({
    queryKey: ["transacoes", clinic?.id],
    enabled: !!clinic?.id,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("transacoes")
        .select("*")
        .eq("clinic_id", clinic!.id)
        .order("data_transacao", { ascending: false })
        .limit(50);
      if (error) throw error;
      return data;
    },
  });

  const create = useMutation({
    mutationFn: async () => {
      if (!clinic?.id) throw new Error("Clínica não selecionada");
      const { data: { user } } = await supabase.auth.getUser();
      const { error } = await supabase.from("transacoes").insert({
        clinic_id: clinic.id,
        tipo: form.tipo,
        categoria: form.categoria,
        descricao: form.descricao,
        valor_bruto: Number(form.valor_bruto),
        desconto: Number(form.desconto || 0),
        valor_liquido: Number(form.valor_bruto) - Number(form.desconto || 0),
        forma_pagamento: form.forma_pagamento,
        parcelas: Number(form.parcelas || 1),
        observacoes: form.observacoes || null,
        criado_por: user?.id,
        status: "pago",
      });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Transação registrada");
      qc.invalidateQueries({ queryKey: ["transacoes"] });
      void refreshAppointmentData(qc);
      for (const key of ["dre", "fluxo", "comissoes-rel"]) qc.invalidateQueries({ queryKey: [key] });
      setOpen(false);
      setForm({ tipo: "entrada", categoria: "servico", descricao: "", valor_bruto: "", desconto: "0", forma_pagamento: "dinheiro", parcelas: "1", observacoes: "" });
    },
    onError: (e: any) => toast.error(e.message ?? "Erro ao registrar"),
  });

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-display font-semibold tracking-wide">Transações</h2>
          <p className="text-sm text-muted-foreground font-body">Caixa, recebimentos e despesas</p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button className="gap-2"><Plus className="w-4 h-4" /> Nova</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Nova transação</DialogTitle>
            </DialogHeader>
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-2">
                <Button
                  type="button"
                  variant={form.tipo === "entrada" ? "default" : "outline"}
                  onClick={() => setForm({ ...form, tipo: "entrada" })}
                  className="gap-2"
                >
                  <ArrowDownCircle className="w-4 h-4" /> Entrada
                </Button>
                <Button
                  type="button"
                  variant={form.tipo === "saida" ? "default" : "outline"}
                  onClick={() => setForm({ ...form, tipo: "saida" })}
                  className="gap-2"
                >
                  <ArrowUpCircle className="w-4 h-4" /> Saída
                </Button>
              </div>

              <div>
                <Label>Descrição</Label>
                <Input
                  value={form.descricao}
                  onChange={(e) => setForm({ ...form, descricao: e.target.value })}
                  placeholder="Ex: Consulta João"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label>Categoria</Label>
                  <Select value={form.categoria} onValueChange={(v) => setForm({ ...form, categoria: v })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {CATEGORIAS.map((c) => <SelectItem key={c.v} value={c.v}>{c.l}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>Forma de pagamento</Label>
                  <Select value={form.forma_pagamento} onValueChange={(v) => setForm({ ...form, forma_pagamento: v })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {FORMAS.map((f) => <SelectItem key={f.v} value={f.v}>{f.l}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <Label>Valor (R$)</Label>
                  <Input
                    type="number" step="0.01" min="0"
                    value={form.valor_bruto}
                    onChange={(e) => setForm({ ...form, valor_bruto: e.target.value })}
                  />
                </div>
                <div>
                  <Label>Desconto</Label>
                  <Input
                    type="number" step="0.01" min="0"
                    value={form.desconto}
                    onChange={(e) => setForm({ ...form, desconto: e.target.value })}
                  />
                </div>
                <div>
                  <Label>Parcelas</Label>
                  <Input
                    type="number" min="1"
                    value={form.parcelas}
                    onChange={(e) => setForm({ ...form, parcelas: e.target.value })}
                  />
                </div>
              </div>

              <div>
                <Label>Observações</Label>
                <Textarea
                  value={form.observacoes}
                  onChange={(e) => setForm({ ...form, observacoes: e.target.value })}
                  rows={2}
                />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setOpen(false)}>Cancelar</Button>
              <Button
                onClick={() => create.mutate()}
                disabled={create.isPending || !form.descricao || !form.valor_bruto}
              >
                {create.isPending ? "Salvando..." : "Registrar"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base font-display flex items-center gap-2">
            <Receipt className="w-4 h-4 text-primary" /> Últimas movimentações
          </CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <p className="text-sm text-muted-foreground py-6 text-center">Carregando...</p>
          ) : !transacoes?.length ? (
            <p className="text-sm text-muted-foreground py-6 text-center">Nenhuma transação registrada ainda</p>
          ) : (
            <ul className="divide-y divide-border">
              {transacoes.map((t) => (
                <li key={t.id} className="py-3 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                      t.tipo === "entrada"
                        ? "bg-emerald-50 text-emerald-600 dark:bg-emerald-950/30 dark:text-emerald-400"
                        : "bg-rose-50 text-rose-600 dark:bg-rose-950/30 dark:text-rose-400"
                    }`}>
                      {t.tipo === "entrada" ? <ArrowDownCircle className="w-4 h-4" /> : <ArrowUpCircle className="w-4 h-4" />}
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-body truncate">{t.descricao}</p>
                      <p className="text-[11px] text-muted-foreground">
                        {format(new Date(t.data_transacao), "dd/MM HH:mm", { locale: ptBR })} ·{" "}
                        {FORMAS.find(f => f.v === t.forma_pagamento)?.l}
                      </p>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <p className={`text-sm font-display font-semibold ${
                      t.tipo === "entrada" ? "text-emerald-600 dark:text-emerald-400" : "text-rose-600 dark:text-rose-400"
                    }`}>
                      {t.tipo === "entrada" ? "+" : "−"}{formatBRL(Number(t.valor_liquido))}
                    </p>
                    <Badge variant="outline" className="text-[10px] py-0 h-4">{t.status}</Badge>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
