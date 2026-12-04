import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Sparkles, Loader2, ChevronRight } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

interface Props {
  procedimentos: any[] | undefined;
  onSelect: (p: any) => void;
}

export function AssistenteProcedimentos({ procedimentos, onSelect }: Props) {
  const [texto, setTexto] = useState("");
  const [loading, setLoading] = useState(false);
  const [erro, setErro] = useState("");
  const [res, setRes] = useState<{ mensagem: string; sugestoes: { id: number; motivo: string }[] } | null>(null);

  async function perguntar(e: React.FormEvent) {
    e.preventDefault();
    if (texto.trim().length < 3 || loading) return;
    setLoading(true); setErro(""); setRes(null);
    const { data, error } = await supabase.functions.invoke("assistente-procedimentos", { body: { texto } });
    setLoading(false);
    if (error || data?.error) { setErro(data?.error ?? "Não foi possível consultar o assistente. Tente novamente."); return; }
    setRes(data);
  }

  return (
    <section aria-labelledby="assistente-titulo" className="mb-8 rounded-2xl border border-border bg-card p-5 shadow-card md:p-6">
      <div className="grid gap-4 md:grid-cols-[minmax(0,320px)_minmax(0,1fr)] md:items-center md:gap-8">
        <div className="flex items-start gap-3">
          <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary" aria-hidden="true">
            <Sparkles className="h-[18px] w-[18px]" />
          </span>
          <div className="min-w-0">
            <h3 id="assistente-titulo" className="font-display text-xl leading-tight text-foreground">Não sabe por onde começar?</h3>
            <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
              Conte o que você quer melhorar e sugerimos procedimentos do catálogo.
            </p>
          </div>
        </div>

        <form onSubmit={perguntar} className="flex flex-col gap-2.5 sm:flex-row">
          <label htmlFor="assistente-texto" className="sr-only">O que você gostaria de melhorar?</label>
          <Input
            id="assistente-texto"
            value={texto}
            maxLength={500}
            onChange={(e) => setTexto(e.target.value)}
            placeholder="Ex.: quero dentes mais brancos"
            className="h-12 flex-1 rounded-xl bg-background px-4 text-base md:text-[15px]"
          />
          <Button type="submit" disabled={loading || texto.trim().length < 3} className="h-12 rounded-xl px-6">
            {loading && <Loader2 className="animate-spin" aria-hidden="true" />}
            {loading ? "Buscando…" : "Sugerir"}
          </Button>
        </form>
      </div>

      <div aria-live="polite">
        {erro && <p role="alert" className="mt-4 text-sm text-destructive">{erro}</p>}
        {res && (
          <div className="mt-5 border-t border-border pt-5">
            <p className="text-[15px] leading-relaxed text-foreground">{res.mensagem}</p>
            <ul className="mt-3 grid gap-2 md:grid-cols-2">
              {res.sugestoes.map((s) => {
                const p = procedimentos?.find((x) => x.id === s.id);
                if (!p) return null;
                return (
                  <li key={s.id}>
                    <button
                      type="button"
                      onClick={() => onSelect(p)}
                      className="flex h-full w-full items-center gap-3 rounded-xl border border-border bg-background p-3.5 text-left transition-colors hover:border-primary/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      <span className="min-w-0 flex-1">
                        <span className="block font-display text-[17px] leading-snug text-foreground">{p.nome_popular || p.procedimento}</span>
                        <span className="mt-0.5 block text-[13px] leading-snug text-muted-foreground">{s.motivo}</span>
                      </span>
                      <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                    </button>
                  </li>
                );
              })}
            </ul>
            <p className="mt-3 text-xs text-muted-foreground">Sugestões automáticas; não substituem a avaliação de um profissional.</p>
          </div>
        )}
      </div>
    </section>
  );
}
