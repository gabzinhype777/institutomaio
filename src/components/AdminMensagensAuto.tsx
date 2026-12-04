import { useState } from "react";
import { FunctionsHttpError } from "@supabase/supabase-js";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useActiveClinic } from "@/hooks/useActiveClinic";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { MessageSquare, Send, Save, Inbox } from "lucide-react";
import { toast } from "sonner";

const EVENTOS = [
  { key: "lembrete_24h", label: "Lembrete 24h antes" },
  { key: "confirmacao", label: "Confirmação ao agendar" },
  { key: "agradecimento", label: "Agradecimento pós-atendimento" },
  { key: "aniversario", label: "Mensagem de aniversário" },
  { key: "reativacao", label: "Reativação (90 dias sem voltar)" },
];

const PLACEHOLDERS = `Variáveis disponíveis: {{nome}} {{data}} {{hora}} {{servico}} {{profissional}} {{clinica}}`;

export function AdminMensagensAuto() {
  const { clinic } = useActiveClinic();
  const qc = useQueryClient();
  const [draft, setDraft] = useState<Record<string, { corpo: string; canal: string; ativo: boolean }>>({});

  const { data: templates = {} } = useQuery({
    queryKey: ["msg-tpls", clinic?.id],
    enabled: !!clinic,
    queryFn: async () => {
      if (!clinic) return {};
      const { data, error } = await supabase
        .from("mensagens_templates").select("*").eq("clinic_id", clinic.id);
      if (error) throw error;
      const map: Record<string, any> = {};
      (data ?? []).forEach((t) => (map[`${t.evento}:${t.canal}`] = t));
      return map;
    },
  });

  const { data: fila = [] } = useQuery({
    queryKey: ["msg-fila", clinic?.id],
    enabled: !!clinic,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("mensagens_fila" as any).select("*")
        .eq("clinic_id", clinic!.id)
        .order("created_at", { ascending: false }).limit(100);
      if (error) throw error;
      return (data ?? []) as any[];
    },
  });

  const salvar = useMutation({
    mutationFn: async ({ evento, corpo, canal, ativo }: any) => {
      const { error } = await supabase.from("mensagens_templates" as any).upsert({
        clinic_id: clinic!.id,
        evento, canal, corpo, ativo,
      }, { onConflict: "clinic_id,evento,canal" });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Template salvo");
      qc.invalidateQueries({ queryKey: ["msg-tpls"] });
    },
    onError: (e: any) => toast.error(e.message),
  });

  const processar = useMutation({
    mutationFn: async () => {
      if (!clinic) throw new Error("Selecione uma clínica");
      const { data, error } = await supabase.functions.invoke("processar-mensagens", {
        body: { clinic_id: clinic.id },
      });
      if (error instanceof FunctionsHttpError) {
        const details = await error.context.json().catch(() => null);
        throw new Error(details?.error ?? "Não foi possível processar a fila. Nenhum envio foi confirmado.");
      }
      if (error) throw error;
      if (!data?.ok) throw new Error(data?.error ?? "Nenhum envio foi confirmado.");
      return data;
    },
    onSuccess: (d: any) => {
      toast.success(`Fila processada: ${d?.enviadas ?? 0} enviada(s)`);
      qc.invalidateQueries({ queryKey: ["msg-fila"] });
    },
    onError: (e: any) => toast.error(e.message),
  });

  const getValue = (evento: string, field: "corpo" | "canal" | "ativo") => {
    if (draft[evento]?.[field] !== undefined) return draft[evento][field];
    const canal = draft[evento]?.canal ?? "whatsapp";
    const t = (templates as any)[`${evento}:${canal}`];
    if (field === "ativo") return t?.ativo ?? true;
    if (field === "canal") return t?.canal ?? "whatsapp";
    return t?.corpo ?? "";
  };

  const setField = (evento: string, field: string, val: any) => {
    if (field === "canal") {
      const t = (templates as any)[`${evento}:${val}`];
      setDraft((prev) => ({ ...prev, [evento]: { canal: val, corpo: t?.corpo ?? "", ativo: t?.ativo ?? true } }));
      return;
    }
    setDraft({
      ...draft,
      [evento]: {
        corpo: getValue(evento, "corpo") as string,
        canal: getValue(evento, "canal") as string,
        ativo: getValue(evento, "ativo") as boolean,
        [field]: val,
      },
    });
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-[30px] leading-tight font-display">Automação de Mensagens</h2>
        <p className="text-sm text-muted-foreground font-body">
          Configure templates por evento e acompanhe a fila de envio.
        </p>
      </div>

      <Tabs defaultValue="templates" className="space-y-4">
        <TabsList>
          <TabsTrigger value="templates" className="gap-2"><MessageSquare className="w-4 h-4" /> Templates</TabsTrigger>
          <TabsTrigger value="fila" className="gap-2"><Inbox className="w-4 h-4" /> Fila ({fila.length})</TabsTrigger>
        </TabsList>

        <TabsContent value="templates" className="space-y-4">
          <p className="text-xs text-muted-foreground">{PLACEHOLDERS}</p>
          {EVENTOS.map((ev) => (
            <Card key={ev.key}>
              <CardHeader className="flex-row items-center justify-between pb-2">
                <CardTitle className="text-base">{ev.label}</CardTitle>
                <div className="flex items-center gap-2">
                  <span className="text-xs text-muted-foreground">Ativo</span>
                  <Switch
                    checked={getValue(ev.key, "ativo") as boolean}
                    onCheckedChange={(v) => setField(ev.key, "ativo", v)}
                  />
                </div>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="grid sm:grid-cols-2 gap-3">
                  <div>
                    <Label>Canal</Label>
                    <Select
                      value={getValue(ev.key, "canal") as string}
                      onValueChange={(v) => setField(ev.key, "canal", v)}
                    >
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="whatsapp">WhatsApp</SelectItem>
                        <SelectItem value="email">E-mail</SelectItem>
                        <SelectItem value="sms">SMS</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div>
                  <Label>Mensagem</Label>
                  <Textarea
                    rows={3}
                    placeholder="Olá {{nome}}, lembrando do seu agendamento em {{data}} às {{hora}}."
                    value={getValue(ev.key, "corpo") as string}
                    onChange={(e) => setField(ev.key, "corpo", e.target.value)}
                  />
                </div>
                <Button
                  size="sm"
                  className="gap-2"
                  onClick={() =>
                    salvar.mutate({
                      evento: ev.key,
                      corpo: getValue(ev.key, "corpo"),
                      canal: getValue(ev.key, "canal"),
                      ativo: getValue(ev.key, "ativo"),
                    })
                  }
                >
                  <Save className="w-4 h-4" /> Salvar
                </Button>
              </CardContent>
            </Card>
          ))}
        </TabsContent>

        <TabsContent value="fila" className="space-y-3">
          <div className="flex justify-end">
            <Button onClick={() => processar.mutate()} disabled={processar.isPending} className="gap-2">
              <Send className="w-4 h-4" /> Processar fila agora
            </Button>
          </div>
          {fila.length === 0 && <p className="text-center text-muted-foreground py-8">Fila vazia.</p>}
          <div className="space-y-2">
            {fila.map((m: any) => (
              <Card key={m.id}>
                <CardContent className="py-3 flex items-center justify-between gap-3">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                      <Badge variant="outline">{m.evento}</Badge>
                      <Badge variant="secondary">{m.canal}</Badge>
                      <span>{new Date(m.agendado_para).toLocaleString("pt-BR")}</span>
                    </div>
                    <div className="text-sm mt-1 truncate">→ {m.destino}</div>
                    <div className="text-xs text-muted-foreground truncate">{m.conteudo}</div>
                  </div>
                  <Badge variant={m.status === "enviado" ? "default" : m.status === "erro" ? "destructive" : "outline"}>
                    {m.status}
                  </Badge>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
