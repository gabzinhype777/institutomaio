import { useState, useMemo } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useActiveClinic } from "@/hooks/useActiveClinic";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { toast } from "sonner";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { Search, Loader2, Plus, Percent, DollarSign, User, Phone, Tag, Power, PowerOff } from "lucide-react";

interface Patient {
  id: string;
  full_name: string;
  phone: string;
}

function formatCpfInput(value: string): string {
  const digits = value.replace(/\D/g, "").slice(0, 11);
  if (digits.length <= 3) return digits;
  if (digits.length <= 6) return `${digits.slice(0, 3)}.${digits.slice(3)}`;
  if (digits.length <= 9) return `${digits.slice(0, 3)}.${digits.slice(3, 6)}.${digits.slice(6)}`;
  return `${digits.slice(0, 3)}.${digits.slice(3, 6)}.${digits.slice(6, 9)}-${digits.slice(9)}`;
}

export function AdminDescontos() {
  const { user } = useAuth();
  const { clinic } = useActiveClinic();
  const queryClient = useQueryClient();

  // CPF search
  const [cpfInput, setCpfInput] = useState("");
  const [searchingCpf, setSearchingCpf] = useState(false);
  const [patient, setPatient] = useState<Patient | null>(null);
  const [patientNotFound, setPatientNotFound] = useState(false);

  // New discount form
  const [showNew, setShowNew] = useState(false);
  const [tipo, setTipo] = useState("percentual");
  const [valor, setValor] = useState("");
  const [motivo, setMotivo] = useState("");
  const [validade, setValidade] = useState("");
  const [saving, setSaving] = useState(false);

  // All discounts list
  const { data: descontos = [], isLoading } = useQuery({
    queryKey: ["admin-descontos"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("descontos_paciente" as any)
        .select("*, profiles:user_id(full_name, phone)")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data as any[];
    },
  });

  const activeDescontos = useMemo(() => descontos.filter((d: any) => d.ativo), [descontos]);
  const inactiveDescontos = useMemo(() => descontos.filter((d: any) => !d.ativo), [descontos]);

  const handleCpfSearch = async () => {
    const digits = cpfInput.replace(/\D/g, "");
    if (digits.length < 11) {
      toast.error("CPF deve ter 11 dígitos.");
      return;
    }
    setSearchingCpf(true);
    setPatient(null);
    setPatientNotFound(false);
    try {
      const { data, error } = await supabase.rpc("buscar_paciente_por_cpf", { _cpf: digits });
      if (error) throw error;
      if (data && (data as any[]).length > 0) {
        const p = (data as any[])[0];
        setPatient({ id: p.id, full_name: p.full_name || "Sem nome", phone: p.phone || "" });
      } else {
        setPatientNotFound(true);
      }
    } catch (err: any) {
      toast.error(err.message || "Erro ao buscar paciente.");
    } finally {
      setSearchingCpf(false);
    }
  };

  const handleCreate = async () => {
    if (!patient || !valor) return;
    const numVal = parseFloat(valor.replace(",", "."));
    if (isNaN(numVal) || numVal <= 0) {
      toast.error("Valor inválido.");
      return;
    }
    if (tipo === "percentual" && numVal > 100) {
      toast.error("Percentual não pode ser maior que 100%.");
      return;
    }
    setSaving(true);
    try {
      if (!clinic) { toast.error("Sem clínica ativa."); setSaving(false); return; }
      const { error } = await supabase.from("descontos_paciente" as any).insert({
        clinic_id: clinic.id,
        user_id: patient.id,
        tipo,
        valor: numVal,
        motivo: motivo || null,
        validade: validade || null,
        criado_por: user?.id || null,
      } as any);
      if (error) throw error;
      toast.success("Desconto criado com sucesso!");
      queryClient.invalidateQueries({ queryKey: ["admin-descontos"] });
      setShowNew(false);
      setPatient(null);
      setCpfInput("");
      setValor("");
      setMotivo("");
      setValidade("");
      setTipo("percentual");
    } catch (err: any) {
      toast.error(err.message || "Erro ao criar desconto.");
    } finally {
      setSaving(false);
    }
  };

  const handleToggle = async (id: string, currentAtivo: boolean) => {
    try {
      const { error } = await supabase
        .from("descontos_paciente" as any)
        .update({ ativo: !currentAtivo } as any)
        .eq("id", id);
      if (error) throw error;
      toast.success(currentAtivo ? "Desconto desativado." : "Desconto reativado.");
      queryClient.invalidateQueries({ queryKey: ["admin-descontos"] });
    } catch (err: any) {
      toast.error(err.message || "Erro ao atualizar desconto.");
    }
  };

  const labelClass = "text-[10px] uppercase tracking-widest font-body font-semibold text-muted-foreground";

  const renderDescontoRow = (d: any) => {
    const profile = d.profiles;
    const isExpired = d.validade && new Date(d.validade) < new Date();
    return (
      <TableRow key={d.id} className={!d.ativo || isExpired ? "opacity-50" : ""}>
        <TableCell className="font-medium">{profile?.full_name || "—"}</TableCell>
        <TableCell>
          <Badge variant="outline" className="gap-1">
            {d.tipo === "percentual" ? <Percent className="w-3 h-3" /> : <DollarSign className="w-3 h-3" />}
            {d.tipo === "percentual" ? `${d.valor}%` : `R$ ${Number(d.valor).toFixed(2).replace(".", ",")}`}
          </Badge>
        </TableCell>
        <TableCell className="text-muted-foreground text-xs">{d.motivo || "—"}</TableCell>
        <TableCell className="text-xs">
          {d.validade ? format(new Date(d.validade), "dd/MM/yyyy") : "Sem expiração"}
          {isExpired && <Badge variant="outline" className="ml-1 text-destructive border-destructive/30 text-[9px]">Expirado</Badge>}
        </TableCell>
        <TableCell>
          <Badge variant={d.ativo ? "default" : "secondary"} className="text-[10px]">
            {d.ativo ? "Ativo" : "Inativo"}
          </Badge>
        </TableCell>
        <TableCell>
          <Button
            variant="ghost"
            size="sm"
            className="gap-1 text-xs"
            onClick={() => handleToggle(d.id, d.ativo)}
          >
            {d.ativo ? <PowerOff className="w-3 h-3" /> : <Power className="w-3 h-3" />}
            {d.ativo ? "Desativar" : "Reativar"}
          </Button>
        </TableCell>
      </TableRow>
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-display font-bold text-foreground tracking-wide">
          Descontos
        </h2>
        <Button variant="gold" size="sm" className="gap-1.5" onClick={() => setShowNew(true)}>
          <Plus className="w-3.5 h-3.5" /> Novo Desconto
        </Button>
      </div>

      {/* Active discounts */}
      {isLoading ? (
        <div className="flex justify-center py-12">
          <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
        </div>
      ) : activeDescontos.length === 0 && inactiveDescontos.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <Tag className="w-10 h-10 text-muted-foreground/40 mx-auto mb-3" />
            <p className="text-sm text-muted-foreground">Nenhum desconto cadastrado.</p>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Paciente</TableHead>
                  <TableHead>Desconto</TableHead>
                  <TableHead>Motivo</TableHead>
                  <TableHead>Validade</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Ação</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {activeDescontos.map(renderDescontoRow)}
                {inactiveDescontos.map(renderDescontoRow)}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}

      {/* New Discount Dialog */}
      <Dialog open={showNew} onOpenChange={setShowNew}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="font-display">Novo Desconto</DialogTitle>
            <DialogDescription>Busque o paciente por CPF e configure o desconto.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            {/* CPF Search */}
            {!patient && (
              <div>
                <Label className={labelClass}>CPF do Paciente</Label>
                <div className="flex gap-2 mt-1.5">
                  <Input
                    placeholder="000.000.000-00"
                    value={cpfInput}
                    onChange={(e) => {
                      setCpfInput(formatCpfInput(e.target.value));
                      setPatientNotFound(false);
                    }}
                    className="bg-accent/30 border-border/50"
                    maxLength={14}
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    onClick={handleCpfSearch}
                    disabled={searchingCpf || cpfInput.replace(/\D/g, "").length < 11}
                  >
                    {searchingCpf ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
                  </Button>
                </div>
                {patientNotFound && (
                  <p className="text-xs text-destructive mt-1">Paciente não encontrado.</p>
                )}
              </div>
            )}

            {/* Patient info */}
            {patient && (
              <Card className="border-primary/30 bg-primary/5">
                <CardContent className="p-3 flex items-center gap-3">
                  <div className="rounded-full bg-primary/10 p-2">
                    <User className="w-4 h-4 text-primary" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-foreground truncate">{patient.full_name}</p>
                    {patient.phone && (
                      <p className="text-xs text-muted-foreground flex items-center gap-1">
                        <Phone className="w-3 h-3" /> {patient.phone}
                      </p>
                    )}
                  </div>
                  <Button variant="ghost" size="sm" className="text-xs" onClick={() => { setPatient(null); setCpfInput(""); }}>
                    Trocar
                  </Button>
                </CardContent>
              </Card>
            )}

            {patient && (
              <>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Label className={labelClass}>Tipo</Label>
                    <Select value={tipo} onValueChange={setTipo}>
                      <SelectTrigger className="mt-1.5 bg-accent/30 border-border/50">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="percentual">Percentual (%)</SelectItem>
                        <SelectItem value="fixo">Valor fixo (R$)</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label className={labelClass}>Valor</Label>
                    <Input
                      value={valor}
                      onChange={(e) => setValor(e.target.value)}
                      placeholder={tipo === "percentual" ? "Ex: 10" : "Ex: 50,00"}
                      className="mt-1.5 bg-accent/30 border-border/50"
                    />
                  </div>
                </div>
                <div>
                  <Label className={labelClass}>Motivo (opcional)</Label>
                  <Input
                    value={motivo}
                    onChange={(e) => setMotivo(e.target.value)}
                    placeholder="Ex: Cliente recorrente, Indicação..."
                    className="mt-1.5 bg-accent/30 border-border/50"
                    maxLength={200}
                  />
                </div>
                <div>
                  <Label className={labelClass}>Validade (opcional)</Label>
                  <Input
                    type="date"
                    value={validade}
                    onChange={(e) => setValidade(e.target.value)}
                    className="mt-1.5 bg-accent/30 border-border/50"
                  />
                  <p className="text-[10px] text-muted-foreground mt-1">Deixe em branco para desconto sem expiração.</p>
                </div>
                <Button
                  variant="gold"
                  className="w-full"
                  onClick={handleCreate}
                  disabled={saving || !valor}
                >
                  {saving ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Tag className="w-4 h-4 mr-2" />}
                  Criar Desconto
                </Button>
              </>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}


