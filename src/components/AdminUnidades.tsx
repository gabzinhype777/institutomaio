import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useActiveClinic } from "@/hooks/useActiveClinic";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { Plus, Pencil, Building2, Star } from "lucide-react";

interface Unidade {
  id: string;
  nome: string;
  slug: string | null;
  endereco: string | null;
  telefone: string | null;
  cidade: string | null;
  estado: string | null;
  cor: string | null;
  ativo: boolean;
  principal: boolean;
}

export function AdminUnidades() {
  const { clinic } = useActiveClinic();
  const [list, setList] = useState<Unidade[]>([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [edit, setEdit] = useState<Unidade | null>(null);
  const [form, setForm] = useState({
    nome: "", slug: "", endereco: "", telefone: "", cidade: "", estado: "",
    cor: "#c8932a", ativo: true, principal: false,
  });

  const carregar = async () => {
    if (!clinic) return;
    setLoading(true);
    const { data, error } = await supabase
      .from("unidades").select("*")
      .eq("clinic_id", clinic.id)
      .order("principal", { ascending: false })
      .order("nome");
    if (error) toast.error(error.message);
    setList((data as Unidade[]) || []);
    setLoading(false);
  };
  useEffect(() => { carregar(); }, [clinic?.id]);

  const abrirNovo = () => {
    setEdit(null);
    setForm({ nome: "", slug: "", endereco: "", telefone: "", cidade: "", estado: "", cor: "#c8932a", ativo: true, principal: list.length === 0 });
    setOpen(true);
  };
  const abrirEditar = (u: Unidade) => {
    setEdit(u);
    setForm({
      nome: u.nome, slug: u.slug ?? "", endereco: u.endereco ?? "",
      telefone: u.telefone ?? "", cidade: u.cidade ?? "", estado: u.estado ?? "",
      cor: u.cor ?? "#c8932a", ativo: u.ativo, principal: u.principal,
    });
    setOpen(true);
  };

  const salvar = async () => {
    if (!clinic || !form.nome.trim()) return toast.error("Informe o nome");
    const payload = { clinic_id: clinic.id, ...form, slug: form.slug || null };
    const res = edit
      ? await supabase.from("unidades").update(payload).eq("id", edit.id).select("id").single()
      : await supabase.from("unidades").insert(payload).select("id").single();
    if (res.error) return toast.error(res.error.message);
    if (!res.data) return toast.error("Não foi possível confirmar a unidade salva");

    // Se marcou como principal, desmarca outras
    if (form.principal) {
      const { error } = await supabase.from("unidades").update({ principal: false })
        .eq("clinic_id", clinic.id)
        .neq("id", res.data.id);
      if (error) {
        toast.error(`Unidade salva, mas não foi possível ajustar a unidade principal: ${error.message}`);
        await carregar();
        return;
      }
    }
    toast.success(edit ? "Unidade atualizada" : "Unidade criada");
    setOpen(false);
    carregar();
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-display font-semibold">Unidades</h2>
          <p className="text-sm text-muted-foreground">Filiais, lojas ou pontos de atendimento da sua clínica.</p>
        </div>
        <Button onClick={abrirNovo} className="gap-2"><Plus className="w-4 h-4" /> Nova unidade</Button>
      </div>

      {loading ? (
        <div className="text-center py-12 text-muted-foreground">Carregando...</div>
      ) : list.length === 0 ? (
        <Card className="p-12 text-center">
          <Building2 className="w-12 h-12 mx-auto text-muted-foreground mb-3" />
          <p className="text-muted-foreground mb-4">
            Nenhuma unidade cadastrada. Se você atende em apenas um local, pode operar sem cadastrar unidades.
          </p>
          <Button onClick={abrirNovo} variant="outline">Adicionar unidade</Button>
        </Card>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {list.map(u => (
            <Card key={u.id} className="p-4 flex items-start justify-between gap-3">
              <div className="flex items-start gap-3 min-w-0">
                <div className="w-10 h-10 rounded-lg flex-shrink-0 flex items-center justify-center" style={{ backgroundColor: u.cor ?? "#c8932a" }}>
                  <Building2 className="w-5 h-5 text-white" />
                </div>
                <div className="min-w-0">
                  <div className="font-semibold truncate flex items-center gap-1">
                    {u.nome}
                    {u.principal && <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-500" />}
                  </div>
                  {u.cidade && <div className="text-xs text-muted-foreground truncate">{u.cidade}{u.estado && ` / ${u.estado}`}</div>}
                  {u.telefone && <div className="text-xs text-muted-foreground">{u.telefone}</div>}
                  <Badge variant={u.ativo ? "default" : "secondary"} className="mt-2 text-[10px]">
                    {u.ativo ? "Ativa" : "Inativa"}
                  </Badge>
                </div>
              </div>
              <Button size="icon" variant="ghost" onClick={() => abrirEditar(u)}><Pencil className="w-4 h-4" /></Button>
            </Card>
          ))}
        </div>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>{edit ? "Editar unidade" : "Nova unidade"}</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <div>
              <Label>Nome *</Label>
              <Input value={form.nome} onChange={e => setForm({ ...form, nome: e.target.value })} placeholder="Ex: Matriz, Filial Centro" />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <Label>Telefone</Label>
                <Input value={form.telefone} onChange={e => setForm({ ...form, telefone: e.target.value })} />
              </div>
              <div>
                <Label>Cor</Label>
                <Input type="color" value={form.cor} onChange={e => setForm({ ...form, cor: e.target.value })} className="h-10 w-24" />
              </div>
            </div>
            <div>
              <Label>Endereço</Label>
              <Input value={form.endereco} onChange={e => setForm({ ...form, endereco: e.target.value })} />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <Label>Cidade</Label>
                <Input value={form.cidade} onChange={e => setForm({ ...form, cidade: e.target.value })} />
              </div>
              <div>
                <Label>Estado (UF)</Label>
                <Input maxLength={2} value={form.estado} onChange={e => setForm({ ...form, estado: e.target.value.toUpperCase() })} />
              </div>
            </div>
            <div className="flex items-center justify-between rounded-lg border p-3">
              <div>
                <div className="text-sm font-medium">Unidade principal</div>
                <div className="text-xs text-muted-foreground">Padrão para novos agendamentos</div>
              </div>
              <Switch checked={form.principal} onCheckedChange={v => setForm({ ...form, principal: v })} />
            </div>
            <div className="flex items-center justify-between rounded-lg border p-3">
              <div className="text-sm font-medium">Ativa</div>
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
