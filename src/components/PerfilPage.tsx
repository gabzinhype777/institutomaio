import { useState, useEffect } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import { motion } from "framer-motion";
import { Pencil, Save, User, Eye, EyeOff, MessageCircle, Mail } from "lucide-react";

function maskCPFInput(value: string): string {
  return value
    .replace(/\D/g, "")
    .slice(0, 11)
    .replace(/(\d{3})(\d)/, "$1.$2")
    .replace(/(\d{3})(\d)/, "$1.$2")
    .replace(/(\d{3})(\d{1,2})$/, "$1-$2");
}

function maskPhoneInput(value: string): string {
  return value
    .replace(/\D/g, "")
    .slice(0, 11)
    .replace(/(\d{2})(\d)/, "($1) $2")
    .replace(/(\d{5})(\d{1,4})$/, "$1-$2");
}

function maskCPFPrivacy(cpf: string): string {
  if (!cpf || cpf.length < 5) return "***.***.***-**";
  const digits = cpf.replace(/\D/g, "");
  if (digits.length !== 11) return "***.***.***-**";
  return `***.${digits.slice(3, 6)}.${digits.slice(6, 9)}-**`;
}

function maskPhonePrivacy(phone: string): string {
  if (!phone || phone.length < 4) return "(••) •••••-••••";
  const digits = phone.replace(/\D/g, "");
  if (digits.length < 10) return "(••) •••••-••••";
  return `(${digits.slice(0, 2)}) •••••-${digits.slice(-4)}`;
}

function formatCPFDisplay(cpf: string): string {
  const digits = cpf.replace(/\D/g, "");
  if (digits.length !== 11) return cpf;
  return `${digits.slice(0, 3)}.${digits.slice(3, 6)}.${digits.slice(6, 9)}-${digits.slice(9)}`;
}

function formatPhoneDisplay(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  if (digits.length === 11) return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`;
  if (digits.length === 10) return `(${digits.slice(0, 2)}) ${digits.slice(2, 6)}-${digits.slice(6)}`;
  return phone;
}

const genderLabels: Record<string, string> = {
  masculino: "Masculino",
  feminino: "Feminino",
  outros: "Outros",
};

const staggerItem = {
  hidden: { opacity: 0, y: 8 },
  show: { opacity: 1, y: 0 },
};

export function PerfilPage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [showCpf, setShowCpf] = useState(false);
  const [showPhone, setShowPhone] = useState(false);

  const [cpf, setCpf] = useState("");
  const [phone, setPhone] = useState("");
  const [birthDate, setBirthDate] = useState("");
  const [gender, setGender] = useState("");
  const [acceptsWhatsapp, setAcceptsWhatsapp] = useState(false);
  const [acceptsEmail, setAcceptsEmail] = useState(true);

  const { data: profile, isLoading } = useQuery({
    queryKey: ["profile-detail", user?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("profiles")
        .select("full_name, email, cpf, phone, birth_date, gender, accepts_whatsapp, accepts_email")
        .eq("id", user!.id)
        .single();
      if (error) throw error;
      return data;
    },
    enabled: !!user,
  });

  useEffect(() => {
    if (profile) {
      setCpf(profile.cpf || "");
      setPhone(profile.phone || "");
      setBirthDate(profile.birth_date || "");
      setGender(profile.gender || "");
      setAcceptsWhatsapp(profile.accepts_whatsapp ?? false);
      setAcceptsEmail(profile.accepts_email ?? true);
    }
  }, [profile]);

  const handleSave = async () => {
    if (!user || saving) return;
    const cpfDigits = cpf.replace(/\D/g, "");
    const phoneDigits = phone.replace(/\D/g, "");

    if (cpfDigits.length !== 11) {
      toast.error("CPF deve ter 11 dígitos.");
      return;
    }
    if (phoneDigits.length < 10) {
      toast.error("Telefone inválido.");
      return;
    }
    if (!birthDate || !gender) {
      toast.error("Preencha todos os campos obrigatórios.");
      return;
    }

    setSaving(true);
    try {
      const { error } = await supabase
        .from("profiles")
        .update({
          cpf: cpfDigits,
          phone: phoneDigits,
          birth_date: birthDate,
          gender,
          accepts_whatsapp: acceptsWhatsapp,
          accepts_email: acceptsEmail,
        })
        .eq("id", user.id);
      if (error) throw error;
      toast.success("Perfil atualizado com sucesso!");
      setEditing(false);
      queryClient.invalidateQueries({ queryKey: ["profile-detail"] });
      queryClient.invalidateQueries({ queryKey: ["profile-complete"] });
    } catch (err: any) {
      toast.error(err.message || "Erro ao salvar perfil.");
    } finally {
      setSaving(false);
    }
  };

  const handleCancel = () => {
    if (profile) {
      setCpf(profile.cpf || "");
      setPhone(profile.phone || "");
      setBirthDate(profile.birth_date || "");
      setGender(profile.gender || "");
      setAcceptsWhatsapp(profile.accepts_whatsapp ?? false);
      setAcceptsEmail(profile.accepts_email ?? true);
    }
    setEditing(false);
  };

  if (isLoading) {
    return (
      <div className="flex justify-center py-16">
        <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <motion.div
      initial="hidden"
      animate="show"
      transition={{ staggerChildren: 0.07 }}
      className="space-y-6"
    >
      {/* Header */}
      <motion.div variants={staggerItem} className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-full p-[2px] gradient-gold shadow-gold">
            <div className="w-full h-full rounded-full bg-card flex items-center justify-center">
              <User className="w-5 h-5 text-primary" />
            </div>
          </div>
          <div>
            <h2 className="text-xl font-display font-bold text-foreground tracking-wide">
              {profile?.full_name || "Meu Perfil"}
            </h2>
            <p className="text-xs text-muted-foreground font-body">{profile?.email}</p>
          </div>
        </div>
        {!editing && (
          <Button variant="gold-outline" size="sm" onClick={() => setEditing(true)} className="gap-1.5">
            <Pencil className="w-3.5 h-3.5" />
            Editar
          </Button>
        )}
      </motion.div>

      <div className="bg-card rounded-2xl border border-border/60 p-5 shadow-card space-y-5">
        {/* CPF */}
        <motion.div variants={staggerItem} className="group">
          <Label className="text-[10px] uppercase tracking-widest font-body font-semibold text-muted-foreground">CPF</Label>
          {editing ? (
            <Input
              value={maskCPFInput(cpf)}
              onChange={(e) => setCpf(e.target.value)}
              placeholder="000.000.000-00"
              className="mt-1.5 bg-accent/30 border-border/50 focus:ring-primary/30 focus:border-primary/50 transition-all duration-300"
              inputMode="numeric"
            />
          ) : (
            <div className="flex items-center gap-2 mt-1.5 rounded-lg px-3 py-2 group-hover:bg-accent/20 transition-colors duration-200">
              <p className="text-sm font-body text-foreground font-medium">
                {showCpf ? formatCPFDisplay(cpf) : maskCPFPrivacy(cpf)}
              </p>
              <button
                type="button"
                onClick={() => setShowCpf(!showCpf)}
                className="text-muted-foreground hover:text-foreground transition-colors"
              >
                {showCpf ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          )}
        </motion.div>

        {/* Telefone */}
        <motion.div variants={staggerItem} className="group">
          <Label className="text-[10px] uppercase tracking-widest font-body font-semibold text-muted-foreground">Telefone</Label>
          {editing ? (
            <Input
              value={maskPhoneInput(phone)}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="(00) 00000-0000"
              className="mt-1.5 bg-accent/30 border-border/50 focus:ring-primary/30 focus:border-primary/50 transition-all duration-300"
              inputMode="numeric"
            />
          ) : (
            <div className="flex items-center gap-2 mt-1.5 rounded-lg px-3 py-2 group-hover:bg-accent/20 transition-colors duration-200">
              <p className="text-sm font-body text-foreground font-medium">
                {showPhone ? formatPhoneDisplay(phone) : maskPhonePrivacy(phone)}
              </p>
              <button
                type="button"
                onClick={() => setShowPhone(!showPhone)}
                className="text-muted-foreground hover:text-foreground transition-colors"
              >
                {showPhone ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          )}
        </motion.div>

        {/* Data de Nascimento */}
        <motion.div variants={staggerItem} className="group">
          <Label className="text-[10px] uppercase tracking-widest font-body font-semibold text-muted-foreground">Data de Nascimento</Label>
          {editing ? (
            <Input
              type="date"
              value={birthDate}
              onChange={(e) => setBirthDate(e.target.value)}
              className="mt-1.5 bg-accent/30 border-border/50 focus:ring-primary/30 focus:border-primary/50 transition-all duration-300"
              max={new Date().toISOString().split("T")[0]}
            />
          ) : (
            <div className="mt-1.5 rounded-lg px-3 py-2 group-hover:bg-accent/20 transition-colors duration-200">
              <p className="text-sm font-body text-foreground font-medium">
                {birthDate
                  ? new Date(birthDate + "T12:00:00").toLocaleDateString("pt-BR")
                  : "Não informado"}
              </p>
            </div>
          )}
        </motion.div>

        {/* Sexo */}
        <motion.div variants={staggerItem} className="group">
          <Label className="text-[10px] uppercase tracking-widest font-body font-semibold text-muted-foreground">Sexo</Label>
          {editing ? (
            <Select value={gender} onValueChange={setGender}>
              <SelectTrigger className="mt-1.5 bg-accent/30 border-border/50 focus:ring-primary/30 focus:border-primary/50 transition-all duration-300">
                <SelectValue placeholder="Selecione" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="masculino">Masculino</SelectItem>
                <SelectItem value="feminino">Feminino</SelectItem>
                <SelectItem value="outros">Outros</SelectItem>
              </SelectContent>
            </Select>
          ) : (
            <div className="mt-1.5 rounded-lg px-3 py-2 group-hover:bg-accent/20 transition-colors duration-200">
              <p className="text-sm font-body text-foreground font-medium">
                {genderLabels[gender] || "Não informado"}
              </p>
            </div>
          )}
        </motion.div>

        {/* Gold line separator */}
        <motion.div variants={staggerItem}>
          <div className="gold-line" />
        </motion.div>

        {/* Preferências de Notificação */}
        <motion.div variants={staggerItem} className="space-y-3">
          <Label className="text-[10px] uppercase tracking-widest font-body font-semibold text-muted-foreground">
            Preferências de Notificação
          </Label>
          <div className="flex items-center justify-between rounded-lg px-3 py-2.5 hover:bg-accent/20 transition-colors duration-200">
            <div className="flex items-center gap-2.5">
              <MessageCircle className="w-4 h-4 text-primary" />
              <span className="text-sm font-body text-foreground">WhatsApp</span>
            </div>
            <Switch
              checked={acceptsWhatsapp}
              onCheckedChange={setAcceptsWhatsapp}
              disabled={!editing}
            />
          </div>
          <div className="flex items-center justify-between rounded-lg px-3 py-2.5 hover:bg-accent/20 transition-colors duration-200">
            <div className="flex items-center gap-2.5">
              <Mail className="w-4 h-4 text-primary" />
              <span className="text-sm font-body text-foreground">E-mail</span>
            </div>
            <Switch
              checked={acceptsEmail}
              onCheckedChange={setAcceptsEmail}
              disabled={!editing}
            />
          </div>
        </motion.div>

        {/* Botões de ação */}
        {editing && (
          <motion.div variants={staggerItem} className="flex gap-3 pt-2">
            <Button variant="outline" className="flex-1" onClick={handleCancel} disabled={saving}>
              Cancelar
            </Button>
            <Button variant="gold" className="flex-1 gap-1.5" onClick={handleSave} disabled={saving}>
              <Save className="w-4 h-4" />
              {saving ? "Salvando..." : "Salvar"}
            </Button>
          </motion.div>
        )}
      </div>
    </motion.div>
  );
}


