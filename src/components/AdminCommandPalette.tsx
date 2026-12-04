import type { ComponentType } from "react";
import { CommandDialog, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList, CommandSeparator } from "@/components/ui/command";
import { ClipboardList, HelpCircle, Moon, Sun } from "lucide-react";

export interface AdminNavItem {
  key: string;
  label: string;
  icon: ComponentType<{ className?: string }>;
}

export interface AdminNavGroup {
  title: string;
  color: { fill: string; ink: string };
  items: AdminNavItem[];
}

interface AdminCommandPaletteProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  groups: AdminNavGroup[];
  onSelect: (key: string) => void;
  onOpenCatalog: () => void;
  onToggleTheme: () => void;
  onOpenHelp: () => void;
  isDark: boolean;
}

/** Palavras que a equipe costuma usar para cada módulo, além do nome. */
const sinonimos: Record<string, string> = {
  dashboard: "inicio hoje painel resumo",
  calendario: "agenda horarios consultas marcar",
  clientes: "pacientes crm cadastro",
  espera: "fila encaixe",
  financeiro: "faturamento dinheiro receita lucro bi",
  transacoes: "pagamentos caixa entradas saidas",
  relatorios: "exportar planilha comissao",
  pacotes: "sessoes planos",
  descontos: "cupom promocao",
  campanhas: "marketing aniversario reativacao",
  mensagens: "whatsapp lembrete email sms",
  avaliacoes: "nps notas reviews",
  profissionais: "dentistas equipe horarios",
  procedimentos: "servicos precos catalogo",
  salas: "cadeiras equipamentos recursos",
  unidades: "filiais clinicas enderecos",
  anamneses: "formularios ficha questionario",
  prontuario: "fotos antes depois historico",
};

/** Busca rápida do admin (Ctrl/⌘ K): pula para qualquer módulo pelo nome. */
export function AdminCommandPalette({
  open,
  onOpenChange,
  groups,
  onSelect,
  onOpenCatalog,
  onToggleTheme,
  onOpenHelp,
  isDark,
}: AdminCommandPaletteProps) {
  const run = (fn: () => void) => {
    onOpenChange(false);
    fn();
  };

  return (
    <CommandDialog open={open} onOpenChange={onOpenChange}>
      <CommandInput placeholder="Buscar módulo ou ação" />
      <CommandList className="max-h-[min(60vh,420px)]">
        <CommandEmpty>Nada encontrado com esse nome.</CommandEmpty>
        {groups.map((group) => (
          <CommandGroup key={group.title} heading={group.title}>
            {group.items.map((item) => (
              <CommandItem
                key={item.key}
                value={`${item.label} ${group.title} ${sinonimos[item.key] ?? ""}`}
                onSelect={() => run(() => onSelect(item.key))}
                className="gap-3 rounded-xl py-2.5"
              >
                <span
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg"
                  style={{ backgroundColor: group.color.fill, color: group.color.ink }}
                  aria-hidden="true"
                >
                  <item.icon className="h-4 w-4" />
                </span>
                {item.label}
              </CommandItem>
            ))}
          </CommandGroup>
        ))}
        <CommandSeparator />
        <CommandGroup heading="Ações">
          <CommandItem value="Ver catálogo do paciente" onSelect={() => run(onOpenCatalog)} className="gap-3 rounded-xl py-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-muted" aria-hidden="true">
              <ClipboardList className="h-4 w-4" />
            </span>
            Ver catálogo do paciente
          </CommandItem>
          <CommandItem value={isDark ? "Ativar modo claro" : "Ativar modo escuro"} onSelect={() => run(onToggleTheme)} className="gap-3 rounded-xl py-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-muted" aria-hidden="true">
              {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </span>
            {isDark ? "Ativar modo claro" : "Ativar modo escuro"}
          </CommandItem>
          <CommandItem value="Ajuda tutorial do admin" onSelect={() => run(onOpenHelp)} className="gap-3 rounded-xl py-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-muted" aria-hidden="true">
              <HelpCircle className="h-4 w-4" />
            </span>
            Abrir ajuda do admin
          </CommandItem>
        </CommandGroup>
      </CommandList>
    </CommandDialog>
  );
}
