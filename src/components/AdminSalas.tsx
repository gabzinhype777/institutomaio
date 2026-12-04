import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useActiveClinic } from "@/hooks/useActiveClinic";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { Plus, Pencil, DoorOpen } from "lucide-react";

interface Sala {
  id: string;
  nome: string;
  tipo: string;
  capacidade: number;
  cor: string | null;
  ativo: boolean;
  observacoes: string | null;
}

const TIPOS = [
  { value: "sala", label: "Sala" },
  { value: "cadeira", label: "Cadeira" },
  { value: "maca", label: "Maca" },
  { value: "equipamento", label: "Equipamento" },
  { value: "box", label: "Box" },
];

export function AdminSalas() {
  const { clinic } = useActiveClinic();
  const [salas, setSalas] = useState<Sala[]>([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [edit, setEdit] = useState<Sala | null>(null);
  const [form, setForm] = useState({ nome: "", tipo: "sala", capacidade: 1, cor: "#c8932a", ativo: true, observacoes: "" });

  const carregar = async () => {
    if (!clinic) return;
    setLoading(true);
    const { data, error } = await supabase
      .from("salas")
      .select("*")
      .eq("clinic_id", clinic.id)
      .order("nome");
    if (error) toast.error(error.message);
    setSalas((data as Sala[]) || []);
    setLoading(false);
  };

  useEffect(() => { carregar(); }, [clinic?.id]);

  const abrirNovo = () => {
    setEdit(null);
    setForm({ nome: "", tipo: "sala", capacidade: 1, cor: "#c8932a", ativo: true, observacoes: "" });
    setOpen(true);
  };

  const abrirEditar = (s: Sala) => {
    setEdit(s);
    setForm({ nome: s.nome, tipo: s.tipo, capacidade: s.capacidade, cor: s.cor ?? "#c8932a", ativo: s.ativo, observacoes: s.observacoes ?? "" });
    setOpen(true);
  };

  const salvar = async () => {
    if (!clinic) return;
    if (!form.nome.trim()) return toast.error("Informe o nome");
    const payload = {
      clinic_id: clinic.id,
      nome: form.nome.trim(),
      tipo: form.tipo,
      capacidade: form.capacidade,
      cor: form.cor,
      ativo: form.ativo,
      observacoes: form.observacoes || null,
    };
    const res = edit
      ? await supabase.from("salas").update(payload).eq("id", edit.id)
      : await supabase.from("salas").insert(payload);
    if (res.error) return toast.error(res.error.message);
    toast.success(edit ? "Sala atualizada" : "Sala criada");
    setOpen(false);
    carregar();
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-[30px] leading-tight font-display">Salas & Recursos</h2>
          <p className="text-sm text-muted-foreground">Gerencie cadeiras, macas, salas e equipamentos reserváveis.</p>
        </div>
        <Button onClick={abrirNovo} className="gap-2"><Plus className="w-4 h-4" /> Nova sala</Button>
      </div>

      {loading ? (
        <div className="text-center py-12 text-muted-foreground">Carregando...</div>
      ) : salas.length === 0 ? (
        <Card className="p-12 text-center">
          <DoorOpen className="w-12 h-12 mx-auto text-muted-foreground mb-3" />
          <p className="text-muted-foreground mb-4">Nenhuma sala cadastrada ainda.</p>
          <Button onClick={abrirNovo} variant="outline">Criar primeira sala</Button>
        </Card>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {salas.map(s => (
            <Card key={s.id} className="p-4 flex items-start justify-between gap-3">
              <div className="flex items-start gap-3 min-w-0">
                <div className="w-10 h-10 rounded-lg flex-shrink-0" style={{ backgroundColor: s.cor ?? "#c8932a" }} />
                <div className="min-w-0">
                  <div className="font-semibold truncate">{s.nome}</div>
                  <div className="text-xs text-muted-foreground capitalize">{s.tipo} · cap. {s.capacidade}</div>
                  <Badge variant={s.ativo ? "default" : "secondary"} className="mt-2 text-[10px]">
                    {s.ativo ? "Ativa" : "Inativa"}
                  </Badge>
                </div>
              </div>
              <Button size="icon" variant="ghost" onClick={() => abrirEditar(s)}><Pencil className="w-4 h-4" /></Button>
            </Card>
          ))}
        </div>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>{edit ? "Editar sala" : "Nova sala"}</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>Nome</Label>
              <Input value={form.nome} onChange={e => setForm({ ...form, nome: e.target.value })} placeholder="Ex: Sala 1, Cadeira A" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Tipo</Label>
                <Select value={form.tipo} onValueChange={v => setForm({ ...form, tipo: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{TIPOS.map(t => <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div>
                <Label>Capacidade</Label>
                <Input type="number" min={1} value={form.capacidade} onChange={e => setForm({ ...form, capacidade: Number(e.target.value) })} />
              </div>
            </div>
            <div>
              <Label>Cor (identificação na agenda)</Label>
              <Input type="color" value={form.cor} onChange={e => setForm({ ...form, cor: e.target.value })} className="h-10 w-24" />
            </div>
            <div>
              <Label>Observações</Label>
              <Input value={form.observacoes} onChange={e => setForm({ ...form, observacoes: e.target.value })} />
            </div>
            <div className="flex items-center justify-between rounded-lg border p-3">
              <div>
                <div className="text-sm font-medium">Ativa</div>
                <div className="text-xs text-muted-foreground">Disponível para agendamento</div>
              </div>
              <Switch checked={form.ativo} onCheckedChange={v => setForm({ ...form, ativo: v })} />
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setOpen(false)}>Cancelar</Button>
              <Button onClick={salvar}>Salvar</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
