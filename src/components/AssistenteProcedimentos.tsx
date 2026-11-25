import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Sparkles, Loader2, ArrowRight } from "lucide-react";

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
    <section aria-labelledby="assistente-titulo" className="mb-7 rounded-xl border border-border bg-card p-5">
      <div className="flex items-center gap-2">
        <Sparkles className="w-4 h-4 text-gold-dark" aria-hidden="true" />
        <h3 id="assistente-titulo" className="font-display text-lg text-foreground">Não sabe por onde começar?</h3>
      </div>
      <p className="mt-1 text-sm font-body text-muted-foreground">Conte o que você gostaria de melhorar e indicamos procedimentos do nosso catálogo.</p>
      <form onSubmit={perguntar} className="mt-4 flex flex-col sm:flex-row gap-3">
        <label htmlFor="assistente-texto" className="sr-only">O que você gostaria de melhorar?</label>
        <input id="assistente-texto" value={texto} maxLength={500} onChange={(e) => setTexto(e.target.value)}
          placeholder="Ex.: quero dentes mais brancos"
          className="flex-1 h-[46px] rounded-lg border border-border bg-background px-4 text-base sm:text-sm font-body text-foreground placeholder:text-muted-foreground" />
        <button type="submit" disabled={loading || texto.trim().length < 3}
          className="h-[46px] px-5 rounded-lg bg-primary text-primary-foreground text-sm font-body font-medium inline-flex items-center justify-center gap-2 disabled:opacity-50">
          {loading && <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />}
          {loading ? "Buscando..." : "Sugerir"}
        </button>
      </form>
      <div aria-live="polite">
        {erro && <p role="alert" className="mt-3 text-sm font-body text-destructive">{erro}</p>}
        {res && (
          <div className="mt-4 space-y-3">
            <p className="text-sm font-body text-foreground">{res.mensagem}</p>
            {res.sugestoes.map((s) => {
              const p = procedimentos?.find((x) => x.id === s.id);
              if (!p) return null;
              return (
                <button key={s.id} type="button" onClick={() => onSelect(p)}
                  className="w-full text-left rounded-lg border border-border p-3 hover:border-primary transition-colors flex items-center gap-3">
                  <span className="flex-1">
                    <span className="block font-display text-foreground">{p.nome_popular || p.procedimento}</span>
                    <span className="block text-xs font-body text-muted-foreground mt-0.5">{s.motivo}</span>
                  </span>
                  <ArrowRight className="w-4 h-4 text-primary shrink-0" aria-hidden="true" />
                </button>
              );
            })}
            <p className="text-[11px] font-body text-muted-foreground">Sugestões automáticas; não substituem a avaliação de um profissional.</p>
          </div>
        )}
      </div>
    </section>
  );
}
