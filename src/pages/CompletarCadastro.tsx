import { useState, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import { motion } from "framer-motion";
import { UserCheck } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";

function maskCPF(value: string): string {
  return value
    .replace(/\D/g, "")
    .slice(0, 11)
    .replace(/(\d{3})(\d)/, "$1.$2")
    .replace(/(\d{3})(\d)/, "$1.$2")
    .replace(/(\d{3})(\d{1,2})$/, "$1-$2");
}

function maskPhone(value: string): string {
  return value
    .replace(/\D/g, "")
    .slice(0, 11)
    .replace(/(\d{2})(\d)/, "($1) $2")
    .replace(/(\d{5})(\d{1,4})$/, "$1-$2");
}

function maskDateInput(value: string): string {
  return value
    .replace(/\D/g, "")
    .slice(0, 8)
    .replace(/(\d{2})(\d)/, "$1/$2")
    .replace(/(\d{2})(\d)/, "$1/$2");
}

function dateDisplayToISO(display: string): string | null {
  const digits = display.replace(/\D/g, "");
  if (digits.length !== 8) return null;
  const day = digits.slice(0, 2);
  const month = digits.slice(2, 4);
  const year = digits.slice(4, 8);
  const d = parseInt(day), m = parseInt(month), y = parseInt(year);
  if (m < 1 || m > 12 || d < 1 || d > 31 || y < 1900 || y > new Date().getFullYear()) return null;
  const date = new Date(y, m - 1, d);
  if (date.getDate() !== d || date.getMonth() !== m - 1 || date > new Date()) return null;
  return `${year}-${month}-${day}`;
}

export default function CompletarCadastro() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [cpf, setCpf] = useState("");
  const [phone, setPhone] = useState("");
  const [birthDateDisplay, setBirthDateDisplay] = useState("");
  const [gender, setGender] = useState("");
  const [saving, setSaving] = useState(false);

  const phoneRef = useRef<HTMLInputElement>(null);
  const dateRef = useRef<HTMLInputElement>(null);

  const cpfDigits = cpf.replace(/\D/g, "");
  const phoneDigits = phone.replace(/\D/g, "");
  const birthDateISO = dateDisplayToISO(birthDateDisplay);
  const isValid = cpfDigits.length === 11 && phoneDigits.length >= 10 && !!birthDateISO && !!gender;

  const handleCpfChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const masked = maskCPF(e.target.value);
    setCpf(masked);
    if (masked.replace(/\D/g, "").length === 11) {
      phoneRef.current?.focus();
    }
  };

  const handlePhoneChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const masked = maskPhone(e.target.value);
    setPhone(masked);
    if (masked.replace(/\D/g, "").length === 11) {
      dateRef.current?.focus();
    }
  };

  const handleDateChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setBirthDateDisplay(maskDateInput(e.target.value));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !isValid || !birthDateISO || saving) return;

    setSaving(true);
    try {
      const { data: savedProfile, error } = await supabase
        .from("profiles")
        .update({
          cpf: cpfDigits,
          phone: phoneDigits,
          birth_date: birthDateISO,
          gender,
        })
        .eq("id", user.id).select("id").single();

      if (error) throw error;
      if (!savedProfile) throw new Error("Não foi possível confirmar os dados salvos");

      await queryClient.refetchQueries({ queryKey: ["profile-complete"] });
      toast.success("Cadastro completo! Bem-vindo(a)!");
      navigate("/", { replace: true });
    } catch (err: any) {
      toast.error(err.message || "Erro ao salvar.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-background flex items-center justify-center px-4">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md"
      >
        <div className="text-center mb-8">
          <div className="w-14 h-14 rounded-2xl gradient-gold flex items-center justify-center shadow-gold mx-auto mb-4">
            <UserCheck className="w-7 h-7 text-primary-foreground" />
          </div>
          <h1 className="text-2xl font-display font-bold text-foreground tracking-wide">
            Completar Cadastro
          </h1>
          <p className="text-sm text-muted-foreground font-body mt-2">
            Precisamos de mais algumas informações para continuar.
          </p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="bg-card rounded-2xl border border-border p-6 shadow-soft space-y-5"
        >
          {/* CPF */}
          <div>
            <Label className="font-body text-sm font-medium">CPF</Label>
            <Input
              value={cpf}
              onChange={handleCpfChange}
              placeholder="000.000.000-00"
              className="mt-1"
              inputMode="numeric"
              autoFocus
            />
          </div>

          {/* Telefone */}
          <div>
            <Label className="font-body text-sm font-medium">Telefone</Label>
            <Input
              ref={phoneRef}
              value={phone}
              onChange={handlePhoneChange}
              placeholder="(00) 00000-0000"
              className="mt-1"
              inputMode="numeric"
            />
          </div>

          {/* Data de Nascimento */}
          <div>
            <Label className="font-body text-sm font-medium">Data de Nascimento</Label>
            <Input
              ref={dateRef}
              value={birthDateDisplay}
              onChange={handleDateChange}
              placeholder="DD/MM/AAAA"
              className="mt-1"
              inputMode="numeric"
              maxLength={10}
            />
            {birthDateDisplay.replace(/\D/g, "").length === 8 && !birthDateISO && (
              <p className="text-xs text-destructive mt-1">Data inválida</p>
            )}
          </div>

          {/* Sexo */}
          <div>
            <Label className="font-body text-sm font-medium">Sexo</Label>
            <Select value={gender} onValueChange={setGender}>
              <SelectTrigger className="mt-1">
                <SelectValue placeholder="Selecione" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="masculino">Masculino</SelectItem>
                <SelectItem value="feminino">Feminino</SelectItem>
                <SelectItem value="outros">Outros</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <Button
            type="submit"
            variant="gold"
            size="lg"
            className="w-full"
            disabled={saving || !isValid}
          >
            {saving ? "Salvando..." : "Salvar e Continuar"}
          </Button>
        </form>
      </motion.div>
    </div>
  );
}


