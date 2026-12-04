import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { refreshAppointmentData } from "@/lib/scheduling";
import { supabase } from "@/integrations/supabase/client";
import { useActiveClinic } from "@/hooks/useActiveClinic";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { Plus, Package, Pencil, ShoppingCart } from "lucide-react";

interface Pacote {
  id: string;
  nome: string;
  descricao: string | null;
  procedimento_id: number | null;
  total_sessoes: number;
  preco: number;
  preco_avulso_referencia: number | null;
  validade_dias: number;
  ativo: boolean;
}

interface PacoteCliente {
  id: string;
  cliente_id: string;
  total_sessoes: number;
  sessoes_usadas: number;
  valor_pago: number;
  data_validade: string;
  status: string;
  pacotes?: { nome: string };
  clientes_clinica?: { nome: string };
}

interface Procedimento { id: number; nome_popular: string | null; procedimento: string; preco: number; }
interface Cliente { id: string; nome: string; }

export function AdminPacotes() {
  const queryClient = useQueryClient();
  const { clinic } = useActiveClinic();
  const [pacotes, setPacotes] = useState<Pacote[]>([]);
  const [vendidos, setVendidos] = useState<PacoteCliente[]>([]);
  const [procedimentos, setProcedimentos] = useState<Procedimento[]>([]);
  const [clientes, setClientes] = useState<Cliente[]>([]);
  const [loading, setLoading] = useState(true);

  const [open, setOpen] = useState(false);
  const [edit, setEdit] = useState<Pacote | null>(null);
  const [form, setForm] = useState({
    nome: "", descricao: "", procedimento_id: "" as string,
    total_sessoes: 10, preco: 0, preco_avulso_referencia: 0,
    validade_dias: 365, ativo: true,
  });

  const [vendaOpen, setVendaOpen] = useState(false);
  const [vendaForm, setVendaForm] = useState({ pacote_id: "", cliente_id: "", valor_pago: 0, forma_pagamento: "dinheiro" });

  const carregar = async () => {
    if (!clinic) return;
    setLoading(true);
    const [p, pc, proc, cli] = await Promise.all([
      supabase.from("pacotes").select("*").eq("clinic_id", clinic.id).order("nome"),
      supabase.from("pacotes_cliente").select("*, pacotes(nome), clientes_clinica(nome)").eq("clinic_id", clinic.id).order("data_compra", { ascending: false }).limit(100),
      supabase.from("procedimentos").select("id, nome_popular, procedimento, preco").eq("clinic_id", clinic.id).eq("ativo", true).order("procedimento"),
      supabase.from("clientes_clinica").select("id, nome").eq("clinic_id", clinic.id).order("nome").limit(500),
    ]);
    const error = [p, pc, proc, cli].find((result) => result.error)?.error;
    if (error) {
      toast.error(`Não foi possível carregar os pacotes: ${error.message}`);
      setLoading(false);
      return;
    }
    setPacotes((p.data as Pacote[]) || []);
    setVendidos((pc.data as any) || []);
    setProcedimentos((proc.data as Procedimento[]) || []);
    setClientes((cli.data as Cliente[]) || []);
    setLoading(false);
  };

  useEffect(() => { carregar(); }, [clinic?.id]);

  const abrirNovo = () => {
    setEdit(null);
    setForm({ nome: "", descricao: "", procedimento_id: "", total_sessoes: 10, preco: 0, preco_avulso_referencia: 0, validade_dias: 365, ativo: true });
    setOpen(true);
  };

  const abrirEditar = (p: Pacote) => {
    setEdit(p);
    setForm({
      nome: p.nome, descricao: p.descricao ?? "",
      procedimento_id: p.procedimento_id ? String(p.procedimento_id) : "",
      total_sessoes: p.total_sessoes, preco: Number(p.preco),
      preco_avulso_referencia: Number(p.preco_avulso_referencia ?? 0),
      validade_dias: p.validade_dias, ativo: p.ativo,
    });
    setOpen(true);
  };

  const salvar = async () => {
    if (!clinic) return;
    if (!form.nome.trim() || form.preco <= 0 || form.total_sessoes <= 0) {
      return toast.error("Preencha nome, sessões e preço");
    }
    const payload = {
      clinic_id: clinic.id,
      nome: form.nome.trim(),
      descricao: form.descricao || null,
      procedimento_id: form.procedimento_id ? Number(form.procedimento_id) : null,
      total_sessoes: form.total_sessoes,
      preco: form.preco,
      preco_avulso_referencia: form.preco_avulso_referencia || null,
      validade_dias: form.validade_dias,
      ativo: form.ativo,
    };
    const res = edit
      ? await supabase.from("pacotes").update(payload).eq("id", edit.id)
      : await supabase.from("pacotes").insert(payload);
    if (res.error) return toast.error(res.error.message);
    toast.success(edit ? "Pacote atualizado" : "Pacote criado");
    setOpen(false);
    carregar();
  };

  const venderPacote = async () => {
    if (!vendaForm.pacote_id || !vendaForm.cliente_id || vendaForm.valor_pago <= 0) {
      return toast.error("Preencha pacote, cliente e valor");
    }
    const { error } = await supabase.rpc("vender_pacote", {
      _pacote_id: vendaForm.pacote_id,
      _cliente_id: vendaForm.cliente_id,
      _valor_pago: vendaForm.valor_pago,
      _forma_pagamento: vendaForm.forma_pagamento,
    });
    if (error) return toast.error(error.message);
    await refreshAppointmentData(queryClient);
    for (const key of ["transacoes", "dre", "fluxo", "comissoes-rel"]) queryClient.invalidateQueries({ queryKey: [key] });
    toast.success("Pacote vendido e transação registrada");
    setVendaOpen(false);
    setVendaForm({ pacote_id: "", cliente_id: "", valor_pago: 0, forma_pagamento: "dinheiro" });
    carregar();
  };

  const economia = (p: Pacote) => {
    if (!p.preco_avulso_referencia) return null;
    const total = Number(p.preco_avulso_referencia) * p.total_sessoes;
    const eco = total - Number(p.preco);
    if (eco <= 0) return null;
    return Math.round((eco / total) * 100);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h2 className="text-[30px] leading-tight font-display">Pacotes de Sessões</h2>
          <p className="text-sm text-muted-foreground">Combos de N sessões com desconto, validade e controle de saldo.</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => setVendaOpen(true)} className="gap-2"><ShoppingCart className="w-4 h-4" /> Vender pacote</Button>
          <Button onClick={abrirNovo} className="gap-2"><Plus className="w-4 h-4" /> Novo pacote</Button>
        </div>
      </div>

      <Tabs defaultValue="catalogo">
        <TabsList>
          <TabsTrigger value="catalogo">Catálogo ({pacotes.length})</TabsTrigger>
          <TabsTrigger value="vendidos">Vendidos ({vendidos.length})</TabsTrigger>
        </TabsList>

        <TabsContent value="catalogo" className="mt-4">
          {loading ? (
            <div className="text-center py-12 text-muted-foreground">Carregando...</div>
          ) : pacotes.length === 0 ? (
            <Card className="p-12 text-center">
              <Package className="w-12 h-12 mx-auto text-muted-foreground mb-3" />
              <p className="text-muted-foreground mb-4">Nenhum pacote criado ainda.</p>
              <Button onClick={abrirNovo} variant="outline">Criar primeiro pacote</Button>
            </Card>
          ) : (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {pacotes.map(p => {
                const eco = economia(p);
                return (
                  <Card key={p.id} className="p-4 space-y-2">
                    <div className="flex items-start justify-between">
                      <div className="min-w-0">
                        <div className="font-semibold truncate">{p.nome}</div>
                        <div className="text-xs text-muted-foreground">{p.total_sessoes} sessões · validade {p.validade_dias} dias</div>
                      </div>
                      <Button size="icon" variant="ghost" onClick={() => abrirEditar(p)}><Pencil className="w-4 h-4" /></Button>
                    </div>
                    <div className="text-2xl font-body font-semibold tabular-nums text-primary">
                      R$ {Number(p.preco).toFixed(2)}
                    </div>
                    {eco && <Badge className="bg-green-600/10 text-green-700 border-green-600/30">Economia de {eco}%</Badge>}
                    {!p.ativo && <Badge variant="secondary">Inativo</Badge>}
                    {p.descricao && <p className="text-xs text-muted-foreground line-clamp-2">{p.descricao}</p>}
                  </Card>
                );
              })}
            </div>
          )}
        </TabsContent>

        <TabsContent value="vendidos" className="mt-4">
          {vendidos.length === 0 ? (
            <Card className="p-12 text-center text-muted-foreground">Nenhum pacote vendido ainda.</Card>
          ) : (
            <div className="space-y-2">
              {vendidos.map(v => {
                const restante = v.total_sessoes - v.sessoes_usadas;
                const pct = (v.sessoes_usadas / v.total_sessoes) * 100;
                return (
                  <Card key={v.id} className="p-4">
                    <div className="flex items-start justify-between gap-3 flex-wrap">
                      <div className="min-w-0">
                        <div className="font-semibold">{v.clientes_clinica?.nome ?? "Cliente"}</div>
                        <div className="text-sm text-muted-foreground">{v.pacotes?.nome}</div>
                        <div className="text-xs text-muted-foreground mt-1">
                          Validade: {new Date(v.data_validade).toLocaleDateString("pt-BR")} · R$ {Number(v.valor_pago).toFixed(2)}
                        </div>
                      </div>
                      <div className="text-right">
                        <Badge variant={v.status === "ativo" ? "default" : "secondary"}>{v.status}</Badge>
                        <div className="text-sm mt-1"><strong>{restante}</strong> de {v.total_sessoes} restantes</div>
                      </div>
                    </div>
                    <div className="mt-3 h-1.5 rounded-full bg-muted overflow-hidden">
                      <div className="h-full bg-primary transition-all" style={{ width: `${pct}%` }} />
                    </div>
                  </Card>
                );
              })}
            </div>
          )}
        </TabsContent>
      </Tabs>

      {/* Dialog: criar/editar pacote */}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader><DialogTitle>{edit ? "Editar pacote" : "Novo pacote"}</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <div>
              <Label>Nome</Label>
              <Input value={form.nome} onChange={e => setForm({ ...form, nome: e.target.value })} placeholder="Ex: Combo 10 limpezas" />
            </div>
            <div>
              <Label>Descrição</Label>
              <Textarea value={form.descricao} onChange={e => setForm({ ...form, descricao: e.target.value })} rows={2} />
            </div>
            <div>
              <Label>Procedimento (opcional)</Label>
              <Select value={form.procedimento_id || "none"} onValueChange={v => setForm({ ...form, procedimento_id: v === "none" ? "" : v })}>
                <SelectTrigger><SelectValue placeholder="Pacote genérico" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">Nenhum (genérico)</SelectItem>
                  {procedimentos.map(p => (
                    <SelectItem key={p.id} value={String(p.id)}>{p.nome_popular ?? p.procedimento}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <div>
                <Label>Sessões</Label>
                <Input type="number" min={1} value={form.total_sessoes} onChange={e => setForm({ ...form, total_sessoes: Number(e.target.value) })} />
              </div>
              <div>
                <Label>Preço (R$)</Label>
                <Input type="number" min={0} step="0.01" value={form.preco} onChange={e => setForm({ ...form, preco: Number(e.target.value) })} />
              </div>
              <div>
                <Label>Validade (dias)</Label>
                <Input type="number" min={1} value={form.validade_dias} onChange={e => setForm({ ...form, validade_dias: Number(e.target.value) })} />
              </div>
            </div>
            <div>
              <Label>Preço unitário avulso (referência p/ mostrar economia)</Label>
              <Input type="number" min={0} step="0.01" value={form.preco_avulso_referencia} onChange={e => setForm({ ...form, preco_avulso_referencia: Number(e.target.value) })} />
            </div>
            <div className="flex items-center justify-between rounded-lg border p-3">
              <div className="text-sm font-medium">Pacote ativo</div>
              <Switch checked={form.ativo} onCheckedChange={v => setForm({ ...form, ativo: v })} />
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setOpen(false)}>Cancelar</Button>
              <Button onClick={salvar}>Salvar</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Dialog: vender pacote */}
      <Dialog open={vendaOpen} onOpenChange={setVendaOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Vender pacote</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <div>
              <Label>Pacote</Label>
              <Select value={vendaForm.pacote_id} onValueChange={v => {
                const p = pacotes.find(x => x.id === v);
                setVendaForm({ ...vendaForm, pacote_id: v, valor_pago: p ? Number(p.preco) : 0 });
              }}>
                <SelectTrigger><SelectValue placeholder="Selecione" /></SelectTrigger>
                <SelectContent>
                  {pacotes.filter(p => p.ativo).map(p => (
                    <SelectItem key={p.id} value={p.id}>{p.nome} — R$ {Number(p.preco).toFixed(2)}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Cliente</Label>
              <Select value={vendaForm.cliente_id} onValueChange={v => setVendaForm({ ...vendaForm, cliente_id: v })}>
                <SelectTrigger><SelectValue placeholder="Selecione" /></SelectTrigger>
                <SelectContent>
                  {clientes.map(c => <SelectItem key={c.id} value={c.id}>{c.nome}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <Label>Valor pago (R$)</Label>
                <Input type="number" min={0} step="0.01" value={vendaForm.valor_pago} onChange={e => setVendaForm({ ...vendaForm, valor_pago: Number(e.target.value) })} />
              </div>
              <div>
                <Label>Forma pgto</Label>
                <Select value={vendaForm.forma_pagamento} onValueChange={v => setVendaForm({ ...vendaForm, forma_pagamento: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="dinheiro">Dinheiro</SelectItem>
                    <SelectItem value="pix">PIX</SelectItem>
                    <SelectItem value="debito">Débito</SelectItem>
                    <SelectItem value="credito">Crédito</SelectItem>
                    <SelectItem value="boleto">Boleto</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setVendaOpen(false)}>Cancelar</Button>
              <Button onClick={venderPacote}>Confirmar venda</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
