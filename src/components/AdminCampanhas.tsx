import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useActiveClinic } from "@/hooks/useActiveClinic";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus, Cake, RefreshCw, MessageSquare, RotateCcw } from "lucide-react";
import { toast } from "sonner";

const TIPO_LABEL: Record<string, { label: string; icon: any; descricao: string }> = {
  aniversario: { label: "Aniversário", icon: Cake, descricao: "Disparada no dia do aniversário do cliente" },
  reativacao: { label: "Reativação", icon: RotateCcw, descricao: "Cliente sem voltar há X dias" },
  pos_atendimento: { label: "Pós-atendimento", icon: MessageSquare, descricao: "Pedido de avaliação D+1" },
  retorno: { label: "Retorno", icon: RefreshCw, descricao: "Lembrete de retorno periódico" },
};

export function AdminCampanhas() {
  const { clinic } = useActiveClinic();
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    nome: "",
    tipo: "reativacao",
    canal: "whatsapp",
    template: "Olá {nome}! Sentimos sua falta. Que tal agendar uma visita? 💛",
    gatilho_dias: 60,
    cupom_codigo: "",
    cupom_desconto: 0,
  });

  const { data: campanhas = [] } = useQuery({
    queryKey: ["campanhas", clinic?.id],
    enabled: !!clinic,
    queryFn: async () => {
      const { data, error } = await supabase.from("campanhas" as any).select("*").eq("clinic_id", clinic!.id).order("created_at", { ascending: false });
      if (error) throw error;
      return (data ?? []) as any[];
    },
  });

  const criar = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("campanhas" as any).insert({
        clinic_id: clinic!.id,
        nome: form.nome,
        tipo: form.tipo,
        canal: form.canal,
        template: form.template,
        gatilho_dias: form.gatilho_dias || null,
        cupom_codigo: form.cupom_codigo || null,
        cupom_desconto: form.cupom_desconto || null,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Campanha criada");
      setOpen(false);
      qc.invalidateQueries({ queryKey: ["campanhas"] });
    },
    onError: (e: any) => toast.error(e.message),
  });

  const toggleAtiva = useMutation({
    mutationFn: async ({ id, ativa }: { id: string; ativa: boolean }) => {
      const { error } = await supabase.from("campanhas" as any).update({ ativa }).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["campanhas"] }),
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-[30px] leading-tight font-display">Campanhas Automáticas</h2>
          <p className="text-sm text-muted-foreground">Retenção e reativação no piloto automático</p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button><Plus className="w-4 h-4 mr-2" />Nova campanha</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader><DialogTitle>Nova campanha</DialogTitle></DialogHeader>
            <div className="space-y-3">
              <Input placeholder="Nome da campanha" value={form.nome} onChange={(e) => setForm({ ...form, nome: e.target.value })} />
              <Select value={form.tipo} onValueChange={(v) => setForm({ ...form, tipo: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {Object.entries(TIPO_LABEL).map(([k, v]) => (<SelectItem key={k} value={k}>{v.label}</SelectItem>))}
                </SelectContent>
              </Select>
              <Select value={form.canal} onValueChange={(v) => setForm({ ...form, canal: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="whatsapp">WhatsApp</SelectItem>
                  <SelectItem value="email">E-mail</SelectItem>
                  <SelectItem value="ambos">Ambos</SelectItem>
                </SelectContent>
              </Select>
              {form.tipo === "reativacao" && (
                <Input type="number" placeholder="Dias sem voltar (gatilho)" value={form.gatilho_dias} onChange={(e) => setForm({ ...form, gatilho_dias: Number(e.target.value) })} />
              )}
              <Textarea placeholder="Mensagem (use {nome} para personalizar)" rows={4} value={form.template} onChange={(e) => setForm({ ...form, template: e.target.value })} />
              <div className="grid grid-cols-2 gap-2">
                <Input placeholder="Cupom (opcional)" value={form.cupom_codigo} onChange={(e) => setForm({ ...form, cupom_codigo: e.target.value })} />
                <Input type="number" placeholder="% desconto" value={form.cupom_desconto} onChange={(e) => setForm({ ...form, cupom_desconto: Number(e.target.value) })} />
              </div>
              <Button className="w-full" onClick={() => criar.mutate()} disabled={!form.nome || criar.isPending}>Criar</Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid gap-3">
        {campanhas.length === 0 ? (
          <Card><CardContent className="py-12 text-center text-muted-foreground">Nenhuma campanha. Crie a primeira para começar a reter clientes automaticamente.</CardContent></Card>
        ) : campanhas.map((c) => {
          const meta = TIPO_LABEL[c.tipo] ?? TIPO_LABEL.reativacao;
          const Icon = meta.icon;
          return (
            <Card key={c.id}>
              <CardContent className="p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex gap-3 min-w-0 flex-1">
                    <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                      <Icon className="w-5 h-5 text-primary" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="font-medium">{c.nome}</p>
                        <Badge variant="outline" className="text-xs">{meta.label}</Badge>
                        <Badge variant="outline" className="text-xs">{c.canal}</Badge>
                      </div>
                      <p className="text-xs text-muted-foreground mt-1">{meta.descricao}</p>
                      <p className="text-sm mt-2 text-muted-foreground line-clamp-2">{c.template}</p>
                      {c.cupom_codigo && <Badge className="mt-2 text-xs">{c.cupom_codigo} — {c.cupom_desconto}% off</Badge>}
                    </div>
                  </div>
                  <Switch checked={c.ativa} onCheckedChange={(ativa) => toggleAtiva.mutate({ id: c.id, ativa })} />
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
