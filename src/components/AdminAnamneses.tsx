import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useActiveClinic } from "@/hooks/useActiveClinic";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { ClipboardList, Plus, FileText } from "lucide-react";
import { toast } from "sonner";

interface Campo {
  key: string;
  label: string;
  tipo: "text" | "textarea" | "number" | "select" | "checkbox";
  obrigatorio?: boolean;
  opcoes?: string[];
}

export function AdminAnamneses() {
  const { clinic } = useActiveClinic();
  const qc = useQueryClient();
  const [selClienteId, setSelClienteId] = useState<string>("");
  const [tplId, setTplId] = useState<string>("");
  const [respostas, setRespostas] = useState<Record<string, any>>({});
  const [obs, setObs] = useState("");
  const [open, setOpen] = useState(false);

  const { data: clientes = [] } = useQuery({
    queryKey: ["clientes-anamnese", clinic?.id],
    enabled: !!clinic,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("clientes_clinica" as any)
        .select("id,nome,telefone")
        .eq("clinic_id", clinic!.id)
        .order("nome")
        .limit(500);
      if (error) throw error;
      return (data ?? []) as any[];
    },
  });

  const { data: templates = [] } = useQuery({
    queryKey: ["anamnese-tpls", clinic?.id, clinic?.vertical],
    enabled: !!clinic,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("anamnese_templates" as any)
        .select("*")
        .or(`clinic_id.eq.${clinic!.id},and(clinic_id.is.null,vertical.eq.${clinic!.vertical})`)
        .eq("ativo", true);
      if (error) throw error;
      return (data ?? []) as any[];
    },
  });

  const { data: anamneses = [] } = useQuery({
    queryKey: ["anamneses", clinic?.id, selClienteId],
    enabled: !!clinic && !!selClienteId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("anamneses" as any)
        .select("*")
        .eq("clinic_id", clinic!.id)
        .eq("cliente_id", selClienteId)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data ?? []) as any[];
    },
  });

  const tpl = templates.find((t) => t.id === tplId);

  const salvar = useMutation({
    mutationFn: async () => {
      if (!tpl || !selClienteId) throw new Error("Selecione cliente e modelo");
      for (const c of tpl.campos as Campo[]) {
        if (c.obrigatorio && !respostas[c.key]) {
          throw new Error(`Campo obrigatório: ${c.label}`);
        }
      }
      const { error } = await supabase.from("anamneses" as any).insert({
        clinic_id: clinic!.id,
        cliente_id: selClienteId,
        template_id: tplId,
        campos: respostas,
        observacoes: obs,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Anamnese salva");
      setRespostas({});
      setObs("");
      setOpen(false);
      qc.invalidateQueries({ queryKey: ["anamneses"] });
    },
    onError: (e: any) => toast.error(e.message),
  });

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-[30px] leading-tight font-display">Anamneses</h2>
        <p className="text-sm text-muted-foreground font-body">
          Modelos por especialidade — preencha e consulte o histórico do cliente.
        </p>
      </div>

      <Card>
        <CardHeader><CardTitle>Selecionar cliente</CardTitle></CardHeader>
        <CardContent className="space-y-3">
          <Select value={selClienteId} onValueChange={setSelClienteId}>
            <SelectTrigger><SelectValue placeholder="Escolha um cliente" /></SelectTrigger>
            <SelectContent>
              {clientes.map((c: any) => (
                <SelectItem key={c.id} value={c.id}>{c.nome}</SelectItem>
              ))}
            </SelectContent>
          </Select>

          {selClienteId && (
            <Dialog open={open} onOpenChange={setOpen}>
              <DialogTrigger asChild>
                <Button className="gap-2"><Plus className="w-4 h-4" /> Nova anamnese</Button>
              </DialogTrigger>
              <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
                <DialogHeader>
                  <DialogTitle>Nova anamnese</DialogTitle>
                </DialogHeader>
                <div className="space-y-4">
                  <div>
                    <Label>Modelo</Label>
                    <Select value={tplId} onValueChange={(v) => { setTplId(v); setRespostas({}); }}>
                      <SelectTrigger><SelectValue placeholder="Escolha o modelo" /></SelectTrigger>
                      <SelectContent>
                        {templates.map((t) => (
                          <SelectItem key={t.id} value={t.id}>{t.nome}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  {tpl && (tpl.campos as Campo[]).map((c) => (
                    <div key={c.key} className="space-y-1.5">
                      <Label>{c.label}{c.obrigatorio && " *"}</Label>
                      {c.tipo === "textarea" && (
                        <Textarea
                          value={respostas[c.key] ?? ""}
                          onChange={(e) => setRespostas({ ...respostas, [c.key]: e.target.value })}
                        />
                      )}
                      {c.tipo === "text" && (
                        <Input
                          value={respostas[c.key] ?? ""}
                          onChange={(e) => setRespostas({ ...respostas, [c.key]: e.target.value })}
                        />
                      )}
                      {c.tipo === "number" && (
                        <Input type="number"
                          value={respostas[c.key] ?? ""}
                          onChange={(e) => setRespostas({ ...respostas, [c.key]: e.target.value })}
                        />
                      )}
                      {c.tipo === "select" && (
                        <Select
                          value={respostas[c.key] ?? ""}
                          onValueChange={(v) => setRespostas({ ...respostas, [c.key]: v })}
                        >
                          <SelectTrigger><SelectValue placeholder="Selecione..." /></SelectTrigger>
                          <SelectContent>
                            {c.opcoes?.map((o) => (
                              <SelectItem key={o} value={o}>{o}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      )}
                      {c.tipo === "checkbox" && (
                        <div className="flex items-center gap-2">
                          <Checkbox
                            checked={!!respostas[c.key]}
                            onCheckedChange={(v) => setRespostas({ ...respostas, [c.key]: !!v })}
                          />
                          <span className="text-sm text-muted-foreground">Sim</span>
                        </div>
                      )}
                    </div>
                  ))}

                  {tpl && (
                    <div>
                      <Label>Observações gerais</Label>
                      <Textarea value={obs} onChange={(e) => setObs(e.target.value)} />
                    </div>
                  )}

                  <Button onClick={() => salvar.mutate()} disabled={!tpl || salvar.isPending} className="w-full">
                    {salvar.isPending ? "Salvando..." : "Salvar anamnese"}
                  </Button>
                </div>
              </DialogContent>
            </Dialog>
          )}
        </CardContent>
      </Card>

      {selClienteId && (
        <Card>
          <CardHeader><CardTitle>Histórico de anamneses</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            {anamneses.length === 0 && (
              <p className="text-sm text-muted-foreground">Nenhuma anamnese registrada.</p>
            )}
            {anamneses.map((a: any) => (
              <details key={a.id} className="border rounded-lg p-3">
                <summary className="cursor-pointer flex items-center gap-2 font-medium">
                  <ClipboardList className="w-4 h-4 text-primary" />
                  {new Date(a.created_at).toLocaleString("pt-BR")}
                </summary>
                <div className="mt-3 space-y-2 text-sm">
                  {Object.entries(a.campos ?? {}).map(([k, v]) => (
                    <div key={k}>
                      <span className="font-medium">{k}:</span>{" "}
                      <span className="text-muted-foreground">{String(v)}</span>
                    </div>
                  ))}
                  {a.observacoes && (
                    <div className="pt-2 border-t">
                      <span className="font-medium">Observações:</span>{" "}
                      {a.observacoes}
                    </div>
                  )}
                </div>
              </details>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
