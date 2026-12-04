import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useActiveClinic } from "@/hooks/useActiveClinic";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Search, UserPlus, AlertCircle, Star, TrendingDown, Phone, Mail, Calendar } from "lucide-react";
import { toast } from "sonner";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";

interface Cliente {
  id: string;
  nome: string;
  cpf: string | null;
  telefone: string | null;
  email: string | null;
  data_nascimento: string | null;
  total_gasto: number;
  total_visitas: number;
  ultima_visita: string | null;
  tags: string[];
  observacoes_privadas: string | null;
  risco_churn: string;
}

export function AdminClientes() {
  const { clinic } = useActiveClinic();
  const qc = useQueryClient();
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<Cliente | null>(null);
  const [openNovo, setOpenNovo] = useState(false);
  const [novo, setNovo] = useState({ nome: "", telefone: "", email: "", cpf: "", data_nascimento: "" });

  const termoCliente = clinic?.termo_cliente ?? "Cliente";

  const { data: clientes = [], isLoading } = useQuery({
    queryKey: ["clientes", clinic?.id, search],
    enabled: !!clinic,
    queryFn: async () => {
      let q = supabase.from("clientes_clinica" as any).select("*").eq("clinic_id", clinic!.id);
      if (search) q = q.or(`nome.ilike.%${search}%,telefone.ilike.%${search}%,cpf.ilike.%${search}%`);
      const { data, error } = await q.order("ultima_visita", { ascending: false, nullsFirst: false }).limit(200);
      if (error) throw error;
      return (data ?? []) as unknown as Cliente[];
    },
  });

  const { data: emRisco = [] } = useQuery({
    queryKey: ["clientes-risco", clinic?.id],
    enabled: !!clinic,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("clientes_em_risco" as any, {
        _clinic_id: clinic!.id,
        _dias_sem_voltar: 90,
      });
      if (error) throw error;
      return (data ?? []) as any[];
    },
  });

  const { data: aniversariantes = [] } = useQuery({
    queryKey: ["aniversariantes", clinic?.id],
    enabled: !!clinic,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("aniversariantes_mes" as any, {
        _clinic_id: clinic!.id,
        _mes: new Date().getMonth() + 1,
      });
      if (error) throw error;
      return (data ?? []) as any[];
    },
  });

  const criar = useMutation({
    mutationFn: async () => {
      if (!novo.nome) throw new Error("Nome é obrigatório");
      const { error } = await supabase.from("clientes_clinica" as any).insert({
        clinic_id: clinic!.id,
        nome: novo.nome,
        telefone: novo.telefone || null,
        email: novo.email || null,
        cpf: novo.cpf || null,
        data_nascimento: novo.data_nascimento || null,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success(`${termoCliente} cadastrado`);
      setOpenNovo(false);
      setNovo({ nome: "", telefone: "", email: "", cpf: "", data_nascimento: "" });
      qc.invalidateQueries({ queryKey: ["clientes"] });
    },
    onError: (e: any) => toast.error(e.message),
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div>
          <h2 className="text-[30px] leading-tight font-display">{termoCliente}s</h2>
          <p className="text-sm text-muted-foreground">Gestão de relacionamento e ficha 360°</p>
        </div>
        <Dialog open={openNovo} onOpenChange={setOpenNovo}>
          <DialogTrigger asChild>
            <Button><UserPlus className="w-4 h-4 mr-2" /> Novo {termoCliente}</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader><DialogTitle>Cadastrar {termoCliente}</DialogTitle></DialogHeader>
            <div className="space-y-3">
              <Input placeholder="Nome *" value={novo.nome} onChange={(e) => setNovo({ ...novo, nome: e.target.value })} />
              <Input placeholder="Telefone" value={novo.telefone} onChange={(e) => setNovo({ ...novo, telefone: e.target.value })} />
              <Input placeholder="E-mail" value={novo.email} onChange={(e) => setNovo({ ...novo, email: e.target.value })} />
              <Input placeholder="CPF" value={novo.cpf} onChange={(e) => setNovo({ ...novo, cpf: e.target.value })} />
              <Input type="date" placeholder="Nascimento" value={novo.data_nascimento} onChange={(e) => setNovo({ ...novo, data_nascimento: e.target.value })} />
              <Button className="w-full" onClick={() => criar.mutate()} disabled={criar.isPending}>Cadastrar</Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <Tabs defaultValue="todos">
        <TabsList>
          <TabsTrigger value="todos">Todos ({clientes.length})</TabsTrigger>
          <TabsTrigger value="risco">Em risco ({emRisco.length})</TabsTrigger>
          <TabsTrigger value="aniversario">Aniversariantes ({aniversariantes.length})</TabsTrigger>
        </TabsList>

        <TabsContent value="todos" className="space-y-3 mt-4">
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3 top-3 text-muted-foreground" />
            <Input className="pl-9" placeholder="Buscar por nome, telefone ou CPF…" value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
          {isLoading ? (
            <p className="text-sm text-muted-foreground">Carregando…</p>
          ) : clientes.length === 0 ? (
            <Card><CardContent className="py-12 text-center text-muted-foreground">Nenhum {termoCliente.toLowerCase()} encontrado</CardContent></Card>
          ) : (
            <div className="grid gap-2">
              {clientes.map((c) => (
                <Card key={c.id} className="cursor-pointer hover:shadow-md transition" onClick={() => setSelected(c)}>
                  <CardContent className="p-4 flex items-center justify-between">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <p className="font-medium truncate">{c.nome}</p>
                        {c.risco_churn === "alto" && <Badge variant="destructive" className="text-xs"><AlertCircle className="w-3 h-3 mr-1" />Risco</Badge>}
                      </div>
                      <p className="text-xs text-muted-foreground truncate">{c.telefone || c.email || "Sem contato"}</p>
                    </div>
                    <div className="text-right shrink-0 ml-3">
                      <p className="text-sm font-semibold text-primary">R$ {Number(c.total_gasto).toFixed(2)}</p>
                      <p className="text-xs text-muted-foreground">{c.total_visitas} visitas</p>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="risco" className="space-y-2 mt-4">
          {emRisco.length === 0 ? (
            <Card><CardContent className="py-12 text-center text-muted-foreground">Nenhum {termoCliente.toLowerCase()} em risco 🎉</CardContent></Card>
          ) : emRisco.map((c: any) => (
            <Card key={c.id}>
              <CardContent className="p-4 flex items-center justify-between">
                <div>
                  <p className="font-medium">{c.nome}</p>
                  <p className="text-xs text-muted-foreground"><TrendingDown className="w-3 h-3 inline mr-1" />{c.dias_ausente} dias sem voltar · {c.telefone}</p>
                </div>
                <p className="text-sm font-semibold">R$ {Number(c.total_gasto).toFixed(2)}</p>
              </CardContent>
            </Card>
          ))}
        </TabsContent>

        <TabsContent value="aniversario" className="space-y-2 mt-4">
          {aniversariantes.length === 0 ? (
            <Card><CardContent className="py-12 text-center text-muted-foreground">Nenhum aniversariante este mês</CardContent></Card>
          ) : aniversariantes.map((c: any) => (
            <Card key={c.id}>
              <CardContent className="p-4 flex items-center justify-between">
                <div>
                  <p className="font-medium">{c.nome}</p>
                  <p className="text-xs text-muted-foreground"><Calendar className="w-3 h-3 inline mr-1" />Dia {c.dia} · {c.telefone}</p>
                </div>
                <Star className="w-4 h-4 text-primary" />
              </CardContent>
            </Card>
          ))}
        </TabsContent>
      </Tabs>

      {selected && <ClienteDetail cliente={selected} onClose={() => setSelected(null)} />}
    </div>
  );
}

function ClienteDetail({ cliente, onClose }: { cliente: Cliente; onClose: () => void }) {
  const { clinic } = useActiveClinic();
  const qc = useQueryClient();
  const [obs, setObs] = useState(cliente.observacoes_privadas ?? "");
  const [novaNota, setNovaNota] = useState("");

  const { data: notas = [] } = useQuery({
    queryKey: ["notas-cliente", cliente.id],
    queryFn: async () => {
      const { data } = await supabase.from("anotacoes_cliente" as any).select("*").eq("cliente_id", cliente.id).order("created_at", { ascending: false });
      return (data ?? []) as any[];
    },
  });

  const salvarObs = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("clientes_clinica" as any).update({ observacoes_privadas: obs }).eq("id", cliente.id);
      if (error) throw error;
    },
    onSuccess: () => { toast.success("Observações salvas"); qc.invalidateQueries({ queryKey: ["clientes"] }); },
  });

  const addNota = useMutation({
    mutationFn: async () => {
      if (!novaNota.trim()) return;
      const { data: u } = await supabase.auth.getUser();
      const { error } = await supabase.from("anotacoes_cliente" as any).insert({
        clinic_id: clinic!.id, cliente_id: cliente.id, conteudo: novaNota, autor_id: u.user?.id,
      });
      if (error) throw error;
    },
    onSuccess: () => { setNovaNota(""); qc.invalidateQueries({ queryKey: ["notas-cliente", cliente.id] }); },
  });

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
        <DialogHeader><DialogTitle>{cliente.nome}</DialogTitle></DialogHeader>
        <div className="space-y-4">
          <div className="grid grid-cols-3 gap-3">
            <Card><CardContent className="p-3 text-center"><p className="text-xs text-muted-foreground">Total gasto</p><p className="text-lg font-semibold text-primary">R$ {Number(cliente.total_gasto).toFixed(0)}</p></CardContent></Card>
            <Card><CardContent className="p-3 text-center"><p className="text-xs text-muted-foreground">Visitas</p><p className="text-lg font-semibold">{cliente.total_visitas}</p></CardContent></Card>
            <Card><CardContent className="p-3 text-center"><p className="text-xs text-muted-foreground">Última</p><p className="text-xs">{cliente.ultima_visita ? format(new Date(cliente.ultima_visita), "dd/MM/yy", { locale: ptBR }) : "—"}</p></CardContent></Card>
          </div>

          <div className="space-y-2 text-sm">
            {cliente.telefone && <p><Phone className="w-3 h-3 inline mr-2" />{cliente.telefone}</p>}
            {cliente.email && <p><Mail className="w-3 h-3 inline mr-2" />{cliente.email}</p>}
          </div>

          <div>
            <label className="text-sm font-medium">Observações privadas</label>
            <Textarea value={obs} onChange={(e) => setObs(e.target.value)} rows={3} className="mt-1" />
            <Button size="sm" className="mt-2" onClick={() => salvarObs.mutate()}>Salvar</Button>
          </div>

          <div>
            <label className="text-sm font-medium">Anotações da equipe</label>
            <div className="flex gap-2 mt-1">
              <Input placeholder="Nova anotação…" value={novaNota} onChange={(e) => setNovaNota(e.target.value)} />
              <Button size="sm" onClick={() => addNota.mutate()}>Add</Button>
            </div>
            <div className="mt-3 space-y-2 max-h-48 overflow-y-auto">
              {notas.map((n) => (
                <div key={n.id} className="text-xs p-2 bg-muted/40 rounded">
                  <p>{n.conteudo}</p>
                  <p className="text-muted-foreground mt-1">{format(new Date(n.created_at), "dd/MM HH:mm")}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
