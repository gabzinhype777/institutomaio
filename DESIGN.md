# Design e marca

Duas marcas convivem no app:

- **Lotada** é o produto (quem vende o sistema). Aparece no cadastro de novos negócios (`/onboarding`), no rodapé do catálogo, abaixo do login e no fim do menu do admin. Nome, slogan e cores ficam em `src/lib/brand.ts`; logotipo e ícone em `src/components/LotadaLogo.tsx` e em `public/brand/`.
- **A clínica** (hoje o Instituto Maio) é a marca de cada cliente. Nome, especialidade, logo e cor vêm da tabela `clinics`. Nunca escrever o nome de uma clínica direto no código: usar `clinic.name` ou `CLINICA_PADRAO` (`src/lib/brand.ts`).

## Logotipo Lotada

"lotada" em traço geométrico arredondado, com o "o" cheio: a agenda lotada. É SVG puro, não depende de fonte.

- Fundo claro: traço verde `#0F4A3A`, "o" verde `#2E9E78` (`public/brand/lotada-logo.svg`).
- Fundo escuro: traço papel `#F5F3EE`, "o" menta `#BEE6D3` (`public/brand/lotada-logo-negativo.svg`).
- Ícone de app: "lo" num quadrado verde (`public/brand/lotada-icone.svg`).

## Cor (tokens em `src/index.css`)

| Token | Papel |
| --- | --- |
| `--background` porcelana (branco frio puxado pro verde, `#F1F4F3`) | fundo das telas; nada de creme quente |
| `--card` branco | cartões e campos |
| `--foreground` tinta verde-escura | texto principal |
| `--primary` Verde Maio | botões de ação, links, item ativo |
| `--deep` verde profundo | blocos de destaque (assistente, menu do admin, indicador principal) |
| `--mint` / `--peach` | superfícies de apoio; status "confirmado" e "pendente" |
| `--cat-1` a `--cat-9` | uma cor fixa por especialidade (`src/lib/categoryTheme.ts`) |
| `--brand` | detalhe da clínica (anel do logo, selo); recebe a cor cadastrada da clínica |

Modo escuro: "verde-noite" (`#0D1714`), não preto neutro.

Status de agendamento: pendente = pêssego, confirmado = menta, presença confirmada = `--cat-3` (azul), realizado = verde profundo, faltou = cinza, cancelado = vermelho suave.

## Tipografia

- Títulos: Marcellus (um peso só; não usar negrito nela).
- Interface e números: Figtree. Preços, horários e indicadores sempre em Figtree com `tabular-nums` (o zero da Marcellus parece a letra O).
- Rótulos em frase normal, sem CAIXA ALTA.

## Forma

- Botões em pílula (`rounded-full`); campos `rounded-xl`; cartões `rounded-2xl` (16px); blocos grandes e faixas de categoria `rounded-3xl` (24px).
- Fotos em arco (`.shape-arch`), o formato da arcada dentária.
- Cartão tem borda OU sombra, nunca as duas. Sombra só em coisa que flutua (menus, diálogos).
- Sem círculos decorativos, sem barra colorida de um lado só, sem desfoque de vidro, sem etiqueta acima do título.

## Movimento

- Responde a uma ação: trocar de aba, abrir, confirmar. Nada se mexe sozinho.
- Troca de aba: 240ms, opacidade + 8px, curva `cubic-bezier(0.16, 1, 0.3, 1)`. A pílula do item ativo desliza entre os itens.
- Com "reduzir movimento" ligado no sistema, só opacidade.
