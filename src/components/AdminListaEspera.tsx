import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useActiveClinic } from "@/hooks/useActiveClinic";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { Plus, Clock, Phone, MessageCircle, Trash2, CheckCircle2 } from "lucide-react";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";

interface Espera {
  id: string;
  cliente_id: string | null;
  user_id: string | null;
  procedimento_id: number | null;
  profissional_id: string | null;
  data_preferida: string | null;
  periodo: string | null;
  prioridade: number;
  observacoes: string | null;
  status: string;
  notificado_em: string | null;
  created_at: string;
  clientes_clinica?: { nome: string; telefone: string | null } | null;
  procedimentos?: { procedimento: string; nome_popular: string | null } | null;
  profissionais?: { nome: string } | null;
}

interface Cliente { id: string; nome: string; telefone: string | null; user_id: string | null; }
interface Procedimento { id: number; procedimento: string; nome_popular: string | null; ativo: boolean; }
interface Profissional { id: string; nome: string; ativo: boolean; }

const PERIODOS = [
  { value: "manha", label: "Manhã" },
  { value: "tarde", label: "Tarde" },
  { value: "noite", label: "Noite" },
  { value: "qualquer", label: "Qualquer" },
];

export function AdminListaEspera() {
  const { clinic } = useActiveClinic();
  const [items, setItems] = useState<Espera[]>([]);
  const [clientes, setClientes] = useState<Cliente[]>([]);
  const [procedimentos, setProcedimentos] = useState<Procedimento[]>([]);
  const [profissionais, setProfissionais] = useState<Profissional[]>([]);
  const [loading, setLoading] = useState(true);
  const [filtro, setFiltro] = useState<"aguardando" | "todos">("aguardando");

  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    cliente_id: "", procedimento_id: "", profissional_id: "",
    data_preferida: "", periodo: "qualquer", prioridade: 0, observacoes: "",
  });

  const carregar = async () => {
    if (!clinic) return;
    setLoading(true);
    const [le, cli, proc, prof] = await Promise.all([
      supabase.from("lista_espera")
        .select("*, clientes_clinica(nome, telefone)")
        .eq("clinic_id", clinic.id)
        .order("prioridade", { ascending: false })
        .order("created_at", { ascending: true }),
      supabase.from("clientes_clinica").select("id, nome, telefone, user_id").eq("clinic_id", clinic.id).order("nome").limit(500),
      supabase.from("procedimentos").select("id, procedimento, nome_popular, ativo").eq("clinic_id", clinic.id).order("procedimento"),
      supabase.from("profissionais").select("id, nome, ativo").eq("clinic_id", clinic.id).order("nome"),
    ]);
    const error = [le, cli, proc, prof].find((result) => result.error)?.error;
    if (error) {
      toast.error(`Não foi possível carregar a lista de espera: ${error.message}`);
      setLoading(false);
      return;
    }
    const proceduresById = new Map((proc.data ?? []).map((p) => [p.id, p]));
    const professionalsById = new Map((prof.data ?? []).map((p) => [p.id, p]));
    setItems((le.data ?? []).map((item) => ({
      ...item,
      procedimentos: item.procedimento_id ? proceduresById.get(item.procedimento_id) ?? null : null,
      profissionais: item.profissional_id ? professionalsById.get(item.profissional_id) ?? null : null,
    })) as Espera[]);
    setClientes((cli.data as Cliente[]) || []);
    setProcedimentos(((proc.data as Procedimento[]) || []).filter((p) => p.ativo));
    setProfissionais(((prof.data as Profissional[]) || []).filter((p) => p.ativo));
    setLoading(false);
  };

  useEffect(() => { carregar(); }, [clinic?.id]);

  const adicionar = async () => {
    if (!clinic) return;
    if (!form.cliente_id) return toast.error("Selecione um cliente");
    const cli = clientes.find(c => c.id === form.cliente_id);
    const { error } = await supabase.from("lista_espera").insert({
      clinic_id: clinic.id,
      cliente_id: form.cliente_id,
      user_id: cli?.user_id ?? null,
      procedimento_id: form.procedimento_id ? Number(form.procedimento_id) : null,
      profissional_id: form.profissional_id || null,
      data_preferida: form.data_preferida || null,
      periodo: form.periodo,
      prioridade: form.prioridade,
      observacoes: form.observacoes || null,
      status: "aguardando",
    });
    if (error) return toast.error(error.message);
    toast.success("Adicionado à lista de espera");
    setOpen(false);
    setForm({ cliente_id: "", procedimento_id: "", profissional_id: "", data_preferida: "", periodo: "qualquer", prioridade: 0, observacoes: "" });
    carregar();
  };

  const marcarNotificado = async (id: string) => {
    const { error } = await supabase.from("lista_espera").update({
      status: "notificado", notificado_em: new Date().toISOString(),
    }).eq("id", id);
    if (error) return toast.error(error.message);
    toast.success("Marcado como notificado");
    carregar();
  };

  const marcarAgendado = async (id: string) => {
    const { error } = await supabase.from("lista_espera").update({ status: "agendado" }).eq("id", id);
    if (error) return toast.error(error.message);
    toast.success("Movido para agendado");
    carregar();
  };

  const remover = async (id: string) => {
    if (!confirm("Remover da lista de espera?")) return;
    const { error } = await supabase.from("lista_espera").delete().eq("id", id);
    if (error) return toast.error(error.message);
    toast.success("Removido");
    carregar();
  };

  const visiveis = filtro === "aguardando" ? items.filter(i => i.status === "aguardando") : items;

  const waLink = (telefone: string | null, nome: string) => {
    const digits = (telefone ?? "").replace(/\D/g, "");
    const msg = encodeURIComponent(`Olá ${nome}, abriu uma vaga na ${clinic?.name ?? "clínica"}! Quer agendar?`);
    return `https://wa.me/55${digits}?text=${msg}`;
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h2 className="text-[30px] leading-tight font-display">Lista de Espera</h2>
          <p className="text-sm text-muted-foreground">Clientes esperando por uma vaga. Quando uma abrir, notifique direto pelo WhatsApp.</p>
        </div>
        <div className="flex gap-2">
          <Select value={filtro} onValueChange={(v: any) => setFiltro(v)}>
            <SelectTrigger className="w-44"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="aguardando">Apenas aguardando</SelectItem>
              <SelectItem value="todos">Todos</SelectItem>
            </SelectContent>
          </Select>
          <Button onClick={() => setOpen(true)} className="gap-2"><Plus className="w-4 h-4" /> Adicionar</Button>
        </div>
      </div>

      {loading ? (
        <div className="text-center py-12 text-muted-foreground">Carregando...</div>
      ) : visiveis.length === 0 ? (
        <Card className="p-12 text-center">
          <Clock className="w-12 h-12 mx-auto text-muted-foreground mb-3" />
          <p className="text-muted-foreground mb-4">Nenhum cliente na lista de espera.</p>
          <Button onClick={() => setOpen(true)} variant="outline">Adicionar primeiro</Button>
        </Card>
      ) : (
        <div className="space-y-2">
          {visiveis.map((it, idx) => (
            <Card key={it.id} className="p-4">
              <div className="flex items-start justify-between gap-3 flex-wrap">
                <div className="flex items-start gap-3 min-w-0 flex-1">
                  <div className="w-9 h-9 rounded-full bg-primary/10 flex items-center justify-center text-sm font-semibold text-primary flex-shrink-0">
                    {idx + 1}
                  </div>
                  <div className="min-w-0">
                    <div className="font-semibold flex items-center gap-2 flex-wrap">
                      {it.clientes_clinica?.nome ?? "—"}
                      {it.prioridade > 0 && <Badge variant="default" className="text-[10px]">Prioridade {it.prioridade}</Badge>}
                      <Badge variant={it.status === "aguardando" ? "secondary" : "outline"} className="text-[10px]">{it.status}</Badge>
                    </div>
                    <div className="text-sm text-muted-foreground mt-0.5">
                      {it.procedimentos?.nome_popular ?? it.procedimentos?.procedimento ?? "Qualquer serviço"}
                      {it.profissionais?.nome && <span> · com {it.profissionais.nome}</span>}
                    </div>
                    <div className="text-xs text-muted-foreground mt-1">
                      {it.data_preferida && <span>Preferida: {format(new Date(it.data_preferida + "T00:00"), "dd/MM/yyyy", { locale: ptBR })} · </span>}
                      <span className="capitalize">{it.periodo ?? "qualquer"}</span>
                      {" · entrou em "}{format(new Date(it.created_at), "dd/MM HH:mm", { locale: ptBR })}
                    </div>
                    {it.observacoes && <p className="text-xs mt-1 italic text-muted-foreground">"{it.observacoes}"</p>}
                  </div>
                </div>
                <div className="flex items-center gap-1 flex-wrap">
                  {it.clientes_clinica?.telefone && (
                    <>
                      <Button asChild size="icon" variant="ghost" className="h-8 w-8">
                        <a href={waLink(it.clientes_clinica.telefone, it.clientes_clinica.nome)} target="_blank" rel="noreferrer">
                          <MessageCircle className="w-4 h-4 text-green-600" />
                        </a>
                      </Button>
                      <Button asChild size="icon" variant="ghost" className="h-8 w-8">
                        <a href={`tel:+55${it.clientes_clinica.telefone.replace(/\D/g, "")}`}>
                          <Phone className="w-4 h-4" />
                        </a>
                      </Button>
                    </>
                  )}
                  {it.status === "aguardando" && (
                    <Button size="sm" variant="outline" onClick={() => marcarNotificado(it.id)}>Notificar</Button>
                  )}
                  {it.status === "notificado" && (
                    <Button size="sm" onClick={() => marcarAgendado(it.id)} className="gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5" /> Agendado
                    </Button>
                  )}
                  <Button size="icon" variant="ghost" className="h-8 w-8" onClick={() => remover(it.id)}>
                    <Trash2 className="w-4 h-4 text-destructive" />
                  </Button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Adicionar à lista de espera</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <div>
              <Label>Cliente *</Label>
              <Select value={form.cliente_id} onValueChange={v => setForm({ ...form, cliente_id: v })}>
                <SelectTrigger><SelectValue placeholder="Selecione" /></SelectTrigger>
                <SelectContent>
                  {clientes.map(c => <SelectItem key={c.id} value={c.id}>{c.nome}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <Label>Serviço</Label>
                <Select value={form.procedimento_id || "any"} onValueChange={v => setForm({ ...form, procedimento_id: v === "any" ? "" : v })}>
                  <SelectTrigger><SelectValue placeholder="Qualquer" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="any">Qualquer</SelectItem>
                    {procedimentos.map(p => <SelectItem key={p.id} value={String(p.id)}>{p.nome_popular ?? p.procedimento}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Profissional</Label>
                <Select value={form.profissional_id || "any"} onValueChange={v => setForm({ ...form, profissional_id: v === "any" ? "" : v })}>
                  <SelectTrigger><SelectValue placeholder="Qualquer" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="any">Qualquer</SelectItem>
                    {profissionais.map(p => <SelectItem key={p.id} value={p.id}>{p.nome}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <div>
                <Label>Data preferida</Label>
                <Input type="date" value={form.data_preferida} onChange={e => setForm({ ...form, data_preferida: e.target.value })} />
              </div>
              <div>
                <Label>Período</Label>
                <Select value={form.periodo} onValueChange={v => setForm({ ...form, periodo: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{PERIODOS.map(p => <SelectItem key={p.value} value={p.value}>{p.label}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div>
                <Label>Prioridade</Label>
                <Input type="number" min={0} max={10} value={form.prioridade} onChange={e => setForm({ ...form, prioridade: Number(e.target.value) })} />
              </div>
            </div>
            <div>
              <Label>Observações</Label>
              <Textarea rows={2} value={form.observacoes} onChange={e => setForm({ ...form, observacoes: e.target.value })} />
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setOpen(false)}>Cancelar</Button>
              <Button onClick={adicionar}>Adicionar</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
