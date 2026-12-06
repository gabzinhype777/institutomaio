import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { motion, AnimatePresence } from "framer-motion";
import { Lock, Mail, User, Eye, EyeOff, Loader2 } from "lucide-react";
import { FeitoComLotada } from "@/components/LotadaLogo";

interface AuthFormProps {
  /** Frase curta sob o título explicando por que entrar nesta tela. */
  description?: string;
  /** Frase sob "Crie sua conta". */
  descricaoCadastro?: string;
  /** Abre já no cadastro (ex.: quem chega pela página de vendas). */
  comecarNoCadastro?: boolean;
  /** Para onde o link de confirmação do e-mail leva. Padrão: a página atual. */
  redirectTo?: string;
}

/** Mensagens do Supabase Auth em português, com o que fazer. */
function erroDeAcesso(mensagem = ""): string {
  const m = mensagem.toLowerCase();
  if (m.includes("invalid login credentials")) return "E-mail ou senha incorretos.";
  if (m.includes("email not confirmed")) return "Confirme seu e-mail pelo link que enviamos e entre de novo.";
  if (m.includes("already registered") || m.includes("already been registered")) return "Este e-mail já tem conta. Entre com ele.";
  if (m.includes("password") && (m.includes("weak") || m.includes("pwned") || m.includes("leaked")))
    return "Essa senha é fraca ou já vazou em outro site. Escolha outra.";
  if (m.includes("rate limit") || m.includes("too many")) return "Muitas tentativas. Espere um minuto e tente de novo.";
  return mensagem || "Não foi possível entrar. Tente de novo.";
}

export function AuthForm({ description, descricaoCadastro, comecarNoCadastro = false, redirectTo }: AuthFormProps) {
  const [isLogin, setIsLogin] = useState(!comecarNoCadastro);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      if (isLogin) {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        toast.success("Você entrou na sua conta.");
      } else {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: { full_name: fullName },
            emailRedirectTo: redirectTo ?? window.location.href,
          },
        });
        if (error) throw error;
        if (!data.session) {
          toast.success("Conta criada. Confirme pelo link que enviamos para o seu e-mail.", { duration: 8000 });
        } else {
          toast.success("Conta criada.");
        }
      }
    } catch (error: any) {
      toast.error(erroDeAcesso(error?.message));
    } finally {
      setLoading(false);
    }
  };

  const inputClass = "h-12 rounded-xl pl-11 text-base md:text-[15px]";
  const iconClass = "pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground";

  return (
    <div className="mx-auto w-full max-w-[440px]">
      <div className="rounded-3xl border border-border bg-card p-7 sm:p-9">
        <div className="mb-7">
          <h2 className="font-display text-[32px] leading-tight text-foreground">
            {isLogin ? "Entre na sua conta" : "Crie sua conta"}
          </h2>
          <p className="mt-2 text-[15px] leading-relaxed text-muted-foreground">
            {isLogin
              ? description ?? "Acesse sua conta para gerenciar seus agendamentos."
              : descricaoCadastro ?? "Cadastre-se para agendar seus procedimentos."}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <AnimatePresence initial={false}>
            {!isLogin && (
              <motion.div
                key="name"
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.2 }}
                className="overflow-hidden"
              >
                <Label htmlFor="fullName" className="text-sm font-medium text-foreground">
                  Nome completo
                </Label>
                <div className="relative mt-1.5">
                  <User className={iconClass} aria-hidden="true" />
                  <Input
                    id="fullName"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Seu nome completo"
                    autoComplete="name"
                    className={inputClass}
                    required={!isLogin}
                  />
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          <div>
            <Label htmlFor="email" className="text-sm font-medium text-foreground">
              E-mail
            </Label>
            <div className="relative mt-1.5">
              <Mail className={iconClass} aria-hidden="true" />
              <Input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="seu@email.com"
                autoComplete="email"
                className={inputClass}
                required
              />
            </div>
          </div>

          <div>
            <Label htmlFor="password" className="text-sm font-medium text-foreground">
              Senha
            </Label>
            <div className="relative mt-1.5">
              <Lock className={iconClass} aria-hidden="true" />
              <Input
                id="password"
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={isLogin ? "Sua senha" : "Mínimo de 6 caracteres"}
                autoComplete={isLogin ? "current-password" : "new-password"}
                className={`${inputClass} pr-12`}
                required
                minLength={6}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                aria-label={showPassword ? "Ocultar senha" : "Mostrar senha"}
                className="absolute right-1.5 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <Button type="submit" size="lg" className="!mt-6 w-full" disabled={loading}>
            {loading && <Loader2 className="animate-spin" aria-hidden="true" />}
            {loading ? "Aguarde…" : isLogin ? "Entrar" : "Criar conta"}
          </Button>

        </form>

        <div className="mt-6 border-t border-border pt-5 text-center text-sm text-muted-foreground">
          {isLogin ? "Ainda não tem conta?" : "Já tem conta?"}{" "}
          <button
            type="button"
            onClick={() => setIsLogin(!isLogin)}
            className="rounded font-semibold text-primary underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            {isLogin ? "Cadastre-se" : "Entrar"}
          </button>
        </div>
      </div>
      <div className="mt-5 flex justify-center">
        <FeitoComLotada />
      </div>
    </div>
  );
}
