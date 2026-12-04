import { useEffect, useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { format, addDays, startOfWeek, endOfWeek, isSameDay, startOfMonth, endOfMonth } from "date-fns";
import { ptBR } from "date-fns/locale";
import { ChevronLeft, ChevronRight, CalendarDays, DollarSign, LogOut, Loader2, Phone, MessageCircle, Stethoscope } from "lucide-react";
import { toast } from "sonner";

interface ProfFicha { id: string; clinic_id: string; nome: string; especialidade: string; }
interface AgendaItem {
  id: string;
  data_horario: string;
  data_horario_fim: string | null;
  status: string;
  observacoes: string | null;
  procedimento_nome: string;
  duracao_minutos: number;
  cliente_nome: string | null;
  cliente_telefone: string | null;
}

const statusBadge: Record<string, string> = {
  pendente: "bg-amber-500/15 text-amber-700 border-amber-500/30",
  confirmado: "bg-emerald-500/15 text-emerald-700 border-emerald-500/30",
  presenca_confirmada: "bg-blue-500/15 text-blue-700 border-blue-500/30",
  concluido: "bg-primary/15 text-primary border-primary/30",
  realizado: "bg-primary/15 text-primary border-primary/30",
  cancelado: "bg-destructive/15 text-destructive border-destructive/30",
  no_show: "bg-muted text-muted-foreground border-border",
};

export default function ProfissionalPortal() {
  const navigate = useNavigate();
  const { user, loading: authLoading, signOut } = useAuth();
  const [fichas, setFichas] = useState<ProfFicha[]>([]);
  const [profSel, setProfSel] = useState<string>("");
  const [loadingFichas, setLoadingFichas] = useState(true);

  const [weekStart, setWeekStart] = useState(() => startOfWeek(new Date(), { weekStartsOn: 1 }));
  const [agenda, setAgenda] = useState<AgendaItem[]>([]);
  const [loadingAgenda, setLoadingAgenda] = useState(false);

  const [comInicio, setComInicio] = useState(() => format(startOfMonth(new Date()), "yyyy-MM-dd"));
  const [comFim, setComFim] = useState(() => format(endOfMonth(new Date()), "yyyy-MM-dd"));
  const [comissao, setComissao] = useState<{ total_atendimentos: number; faturamento: number; comissao_total: number } | null>(null);
  const [loadingCom, setLoadingCom] = useState(false);

  useEffect(() => {
    if (!authLoading && !user) navigate("/", { replace: true });
  }, [user, authLoading, navigate]);

  // Carrega fichas do profissional logado
  useEffect(() => {
    (async () => {
      if (!user) return;
      setLoadingFichas(true);
      const { data, error } = await supabase.rpc("meus_profissionais");
      if (error) toast.error(error.message);
      const arr = (data as ProfFicha[]) || [];
      setFichas(arr);
      if (arr.length > 0 && !profSel) setProfSel(arr[0].id);
      setLoadingFichas(false);
    })();
  }, [user]);

  // Carrega agenda da semana
  useEffect(() => {
    if (!profSel) return;
    (async () => {
      setLoadingAgenda(true);
      const ini = format(weekStart, "yyyy-MM-dd");
      const fim = format(endOfWeek(weekStart, { weekStartsOn: 1 }), "yyyy-MM-dd");
      const { data, error } = await supabase.rpc("agenda_profissional_logado", {
        _profissional_id: profSel, _data_inicio: ini, _data_fim: fim,
      });
      if (error) toast.error(error.message);
      setAgenda((data as AgendaItem[]) || []);
      setLoadingAgenda(false);
    })();
  }, [profSel, weekStart]);

  const calcularComissao = async () => {
    if (!profSel) return;
    setLoadingCom(true);
    const { data, error } = await supabase.rpc("comissoes_profissional_periodo", {
      _profissional_id: profSel, _data_inicio: comInicio, _data_fim: comFim,
    });
    if (error) { toast.error(error.message); setLoadingCom(false); return; }
    const row = (data as any[])?.[0];
    setComissao(row ? {
      total_atendimentos: Number(row.total_atendimentos),
      faturamento: Number(row.faturamento),
      comissao_total: Number(row.comissao_total),
    } : null);
    setLoadingCom(false);
  };

  useEffect(() => { if (profSel) calcularComissao(); }, [profSel]);

  const dias = useMemo(() => Array.from({ length: 7 }, (_, i) => addDays(weekStart, i)), [weekStart]);

  if (authLoading || loadingFichas) {
    return <div className="min-h-screen flex items-center justify-center"><Loader2 className="w-6 h-6 animate-spin" /></div>;
  }

  if (fichas.length === 0) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center px-4">
        <Card className="p-8 max-w-md text-center space-y-3">
          <Stethoscope className="w-12 h-12 mx-auto text-muted-foreground" />
          <h2 className="text-xl font-display font-semibold">Acesso de profissional não configurado</h2>
          <p className="text-sm text-muted-foreground">
            Sua conta ainda não está vinculada a uma ficha de profissional. Peça ao administrador da clínica para vincular seu usuário em Profissionais → Editar.
          </p>
          <Button onClick={() => navigate("/")} variant="outline">Voltar ao app</Button>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-40 bg-card/90 backdrop-blur-xl border-b">
        <div className="max-w-6xl mx-auto px-4 py-3 flex items-center justify-between gap-3 flex-wrap">
          <div>
            <div className="text-sm text-muted-foreground">Portal do Profissional</div>
            <div className="font-display font-semibold text-lg">
              {fichas.find(f => f.id === profSel)?.nome ?? "—"}
              <span className="text-sm font-normal text-muted-foreground ml-2">
                {fichas.find(f => f.id === profSel)?.especialidade}
              </span>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {fichas.length > 1 && (
              <select
                value={profSel}
                onChange={e => setProfSel(e.target.value)}
                className="text-sm border rounded-md px-2 py-1.5 bg-background"
              >
                {fichas.map(f => <option key={f.id} value={f.id}>{f.nome}</option>)}
              </select>
            )}
            <Button size="sm" variant="ghost" onClick={() => navigate("/")}>App cliente</Button>
            <Button size="sm" variant="ghost" onClick={signOut}><LogOut className="w-4 h-4" /></Button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 py-6">
        <Tabs defaultValue="agenda">
          <TabsList>
            <TabsTrigger value="agenda" className="gap-1.5"><CalendarDays className="w-4 h-4" /> Minha Agenda</TabsTrigger>
            <TabsTrigger value="comissao" className="gap-1.5"><DollarSign className="w-4 h-4" /> Comissões</TabsTrigger>
          </TabsList>

          <TabsContent value="agenda" className="mt-4 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Button size="icon" variant="outline" onClick={() => setWeekStart(addDays(weekStart, -7))}><ChevronLeft className="w-4 h-4" /></Button>
                <div className="text-sm font-medium">
                  {format(weekStart, "d 'de' MMM", { locale: ptBR })} — {format(endOfWeek(weekStart, { weekStartsOn: 1 }), "d 'de' MMM 'de' yyyy", { locale: ptBR })}
                </div>
                <Button size="icon" variant="outline" onClick={() => setWeekStart(addDays(weekStart, 7))}><ChevronRight className="w-4 h-4" /></Button>
              </div>
              <Button size="sm" variant="ghost" onClick={() => setWeekStart(startOfWeek(new Date(), { weekStartsOn: 1 }))}>Hoje</Button>
            </div>

            {loadingAgenda ? (
              <div className="text-center py-8 text-muted-foreground"><Loader2 className="w-5 h-5 animate-spin inline mr-2" /> Carregando...</div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-7 gap-2">
                {dias.map(dia => {
                  const items = agenda.filter(a => isSameDay(new Date(a.data_horario), dia));
                  const hoje = isSameDay(dia, new Date());
                  return (
                    <Card key={dia.toISOString()} className={`p-3 min-h-[180px] ${hoje ? "ring-2 ring-primary" : ""}`}>
                      <div className="text-xs font-medium text-muted-foreground mb-2">
                        {format(dia, "EEE d", { locale: ptBR })}
                      </div>
                      {items.length === 0 ? (
                        <div className="text-xs text-muted-foreground italic">Livre</div>
                      ) : (
                        <div className="space-y-1.5">
                          {items.map(it => (
                            <div key={it.id} className="rounded-md border p-2 text-xs space-y-1 hover:bg-accent/50 transition">
                              <div className="font-semibold">{format(new Date(it.data_horario), "HH:mm")} · {it.duracao_minutos}min</div>
                              <div className="truncate">{it.cliente_nome ?? "—"}</div>
                              <div className="text-muted-foreground truncate">{it.procedimento_nome}</div>
                              <Badge variant="outline" className={`text-[9px] ${statusBadge[it.status] ?? ""}`}>{it.status}</Badge>
                              {it.cliente_telefone && (
                                <div className="flex gap-1 mt-1">
                                  <a href={`tel:+55${it.cliente_telefone.replace(/\D/g, "")}`} className="p-1 rounded hover:bg-accent">
                                    <Phone className="w-3 h-3" />
                                  </a>
                                  <a href={`https://wa.me/55${it.cliente_telefone.replace(/\D/g, "")}`} target="_blank" rel="noreferrer" className="p-1 rounded hover:bg-accent">
                                    <MessageCircle className="w-3 h-3 text-green-600" />
                                  </a>
                                </div>
                              )}
                            </div>
                          ))}
                        </div>
                      )}
                    </Card>
                  );
                })}
              </div>
            )}
          </TabsContent>

          <TabsContent value="comissao" className="mt-4 space-y-4">
            <Card className="p-4">
              <div className="flex items-end gap-2 flex-wrap">
                <div>
                  <Label className="text-xs">De</Label>
                  <Input type="date" value={comInicio} onChange={e => setComInicio(e.target.value)} />
                </div>
                <div>
                  <Label className="text-xs">Até</Label>
                  <Input type="date" value={comFim} onChange={e => setComFim(e.target.value)} />
                </div>
                <Button onClick={calcularComissao} disabled={loadingCom}>
                  {loadingCom && <Loader2 className="w-4 h-4 animate-spin mr-1" />} Calcular
                </Button>
              </div>
            </Card>

            {comissao && (
              <div className="grid sm:grid-cols-3 gap-3">
                <Card className="p-4">
                  <div className="text-xs text-muted-foreground">Atendimentos</div>
                  <div className="text-3xl font-body font-semibold tracking-tight tabular-nums">{comissao.total_atendimentos}</div>
                </Card>
                <Card className="p-4">
                  <div className="text-xs text-muted-foreground">Faturamento gerado</div>
                  <div className="text-3xl font-body font-semibold tracking-tight tabular-nums">R$ {comissao.faturamento.toFixed(2)}</div>
                </Card>
                <Card className="p-4 bg-primary/5 border-primary/30">
                  <div className="text-xs text-muted-foreground">Sua comissão</div>
                  <div className="text-3xl font-body font-semibold tracking-tight tabular-nums text-primary">R$ {comissao.comissao_total.toFixed(2)}</div>
                </Card>
              </div>
            )}

            <p className="text-xs text-muted-foreground">
              Cálculo baseado em atendimentos concluídos com transações pagas. Consulte o admin se a regra de comissão não estiver configurada.
            </p>
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
}
