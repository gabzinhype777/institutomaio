import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Loader2, ChevronRight } from "lucide-react";
import { categoryTheme } from "@/lib/categoryTheme";

interface Props {
  procedimentos: any[] | undefined;
  onSelect: (p: any) => void;
  /** Clínica do catálogo: a IA só sugere procedimentos dela e usa a cota do plano dela. */
  clinicId?: string | null;
}

const exemplos = ["Quero dentes mais brancos", "Linhas de expressão na testa", "Meu sorriso mostra muita gengiva"];

export function AssistenteProcedimentos({ procedimentos, onSelect, clinicId }: Props) {
  const [texto, setTexto] = useState("");
  const [loading, setLoading] = useState(false);
  const [erro, setErro] = useState("");
  const [res, setRes] = useState<{ mensagem: string; sugestoes: { id: number; motivo: string }[] } | null>(null);

  async function consultar(pergunta: string) {
    if (pergunta.trim().length < 3 || loading) return;
    setLoading(true); setErro(""); setRes(null);
    const { data, error } = await supabase.functions.invoke("assistente-procedimentos", { body: { texto: pergunta, clinicId } });
    setLoading(false);
    if (error || data?.error) {
      // Respostas 4xx trazem a mensagem no corpo (limite do mês, fora do plano)
      const corpo = error ? await (error as any).context?.json?.().catch(() => null) : null;
      setErro(data?.error ?? corpo?.error ?? "Não foi possível consultar o assistente. Tente novamente.");
      return;
    }
    setRes(data);
  }

  function perguntar(e: React.FormEvent) {
    e.preventDefault();
    consultar(texto);
  }

  return (
    <section aria-labelledby="assistente-titulo" className="relative mb-4 overflow-hidden rounded-3xl bg-deep p-6 text-deep-foreground md:p-10">
      <span aria-hidden="true" className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full border border-deep-foreground/10" />
      <span aria-hidden="true" className="pointer-events-none absolute -right-8 -top-8 h-40 w-40 rounded-full border border-deep-foreground/10" />

      <div className="relative grid gap-6 md:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] md:items-center md:gap-10">
        <div>
          <h3 id="assistente-titulo" className="font-display text-[30px] leading-[1.05] md:text-[40px]">
            Não sabe por onde começar?
          </h3>
          <p className="mt-3 max-w-[30rem] text-[15px] leading-relaxed text-deep-foreground/75">
            Conte o que você quer melhorar e sugerimos procedimentos do catálogo.
          </p>
        </div>

        <div>
          <form onSubmit={perguntar} className="flex items-center gap-2 rounded-full bg-card p-1.5 pl-5 shadow-elevated">
            <label htmlFor="assistente-texto" className="sr-only">O que você gostaria de melhorar?</label>
            <input
              id="assistente-texto"
              value={texto}
              maxLength={500}
              onChange={(e) => setTexto(e.target.value)}
              placeholder="Ex.: quero dentes mais brancos"
              className="h-11 min-w-0 flex-1 bg-transparent text-base text-foreground outline-none placeholder:text-muted-foreground md:text-[15px]"
            />
            <button
              type="submit"
              disabled={loading || texto.trim().length < 3}
              className="inline-flex h-11 shrink-0 items-center gap-2 rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
            >
              {loading && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
              {loading ? "Buscando…" : "Sugerir"}
            </button>
          </form>
          <div className="mt-3 flex flex-wrap gap-2">
            {exemplos.map((ex) => (
              <button
                key={ex}
                type="button"
                onClick={() => { setTexto(ex); consultar(ex); }}
                className="rounded-full border border-deep-foreground/20 px-3 py-1.5 text-xs font-medium text-deep-foreground/85 transition-colors hover:border-deep-foreground/50 hover:text-deep-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-mint"
              >
                {ex}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div aria-live="polite" className="relative">
        {erro && <p role="alert" className="mt-5 rounded-2xl bg-card px-4 py-3 text-sm text-destructive">{erro}</p>}
        {res && (
          <div className="mt-7 rounded-2xl bg-card p-5 text-foreground md:p-6">
            <p className="text-[15px] leading-relaxed">{res.mensagem}</p>
            <ul className="mt-4 grid gap-2 md:grid-cols-2">
              {res.sugestoes.map((s) => {
                const p = procedimentos?.find((x) => x.id === s.id);
                if (!p) return null;
                const cat = categoryTheme(p.especialidade);
                return (
                  <li key={s.id}>
                    <button
                      type="button"
                      onClick={() => onSelect(p)}
                      className="flex h-full w-full items-center gap-3 rounded-2xl border border-border p-3.5 text-left transition-colors hover:border-foreground/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: cat.ink }} aria-hidden="true" />
                      <span className="min-w-0 flex-1">
                        <span className="block font-display text-[18px] leading-snug">{p.nome_popular || p.procedimento}</span>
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
