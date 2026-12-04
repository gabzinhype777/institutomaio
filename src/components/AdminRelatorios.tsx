import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useActiveClinic } from "@/hooks/useActiveClinic";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Download, FileText, TrendingUp, Users } from "lucide-react";
import { format, startOfMonth, endOfMonth } from "date-fns";
import { ptBR } from "date-fns/locale";

function downloadCSV(filename: string, rows: any[]) {
  if (!rows.length) return;
  const headers = Object.keys(rows[0]);
  const csv = [
    headers.join(","),
    ...rows.map((r) =>
      headers
        .map((h) => {
          const v = r[h];
          if (v === null || v === undefined) return "";
          const s = String(v).replace(/"/g, '""');
          return /[",\n;]/.test(s) ? `"${s}"` : s;
        })
        .join(",")
    ),
  ].join("\n");
  const blob = new Blob(["\ufeff" + csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

function printAsPDF(title: string, html: string) {
  const w = window.open("", "_blank");
  if (!w) return;
  w.document.write(`
    <html><head><title>${title}</title>
    <style>
      body{font-family:system-ui,Arial;padding:32px;color:#111}
      h1{font-size:22px;margin-bottom:4px}
      .meta{color:#666;font-size:12px;margin-bottom:24px}
      table{width:100%;border-collapse:collapse;margin-top:12px}
      th,td{border:1px solid #ddd;padding:6px 10px;text-align:left;font-size:12px}
      th{background:#f5f5f5}
      .total{font-weight:bold}
      @media print{button{display:none}}
    </style></head><body>
    <h1>${title}</h1>
    <div class="meta">Gerado em ${new Date().toLocaleString("pt-BR")}</div>
    ${html}
    <button onclick="window.print()" style="margin-top:24px;padding:8px 16px">Imprimir / Salvar PDF</button>
    </body></html>`);
  w.document.close();
}

const fmtBRL = (v: number) =>
  (v ?? 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

export function AdminRelatorios() {
  const { clinic } = useActiveClinic();
  const today = new Date();
  const [mes, setMes] = useState(today.getMonth() + 1);
  const [ano, setAno] = useState(today.getFullYear());
  const [dataInicio, setDataInicio] = useState(
    format(startOfMonth(today), "yyyy-MM-dd")
  );
  const [dataFim, setDataFim] = useState(format(endOfMonth(today), "yyyy-MM-dd"));

  const { data: dre } = useQuery({
    queryKey: ["dre", clinic?.id, ano, mes],
    enabled: !!clinic,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("dre_mensal" as any, {
        _clinic_id: clinic!.id,
        _ano: ano,
        _mes: mes,
      });
      if (error) throw error;
      return data as any;
    },
  });

  const { data: fluxo = [] } = useQuery({
    queryKey: ["fluxo", clinic?.id, dataInicio, dataFim],
    enabled: !!clinic,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("fluxo_caixa_periodo" as any, {
        _clinic_id: clinic!.id,
        _data_inicio: dataInicio,
        _data_fim: dataFim,
      });
      if (error) throw error;
      return (data ?? []) as any[];
    },
  });

  const { data: comissoes = [] } = useQuery({
    queryKey: ["comissoes-rel", clinic?.id, dataInicio, dataFim],
    enabled: !!clinic,
    queryFn: async () => {
      const { data, error } = await supabase.rpc(
        "relatorio_comissoes_clinica" as any,
        { _clinic_id: clinic!.id, _data_inicio: dataInicio, _data_fim: dataFim }
      );
      if (error) throw error;
      return (data ?? []) as any[];
    },
  });

  const receitas = (dre?.receitas_por_categoria ?? {}) as Record<string, number>;
  const despesas = (dre?.despesas_por_categoria ?? {}) as Record<string, number>;

  const exportDRE = (asPdf: boolean) => {
    const rows = [
      ...Object.entries(receitas).map(([cat, v]) => ({
        tipo: "Receita",
        categoria: cat,
        valor: v,
      })),
      ...Object.entries(despesas).map(([cat, v]) => ({
        tipo: "Despesa",
        categoria: cat,
        valor: v,
      })),
    ];
    if (asPdf) {
      const html = `
        <h2>Receitas</h2>
        <table><tr><th>Categoria</th><th>Valor</th></tr>
        ${Object.entries(receitas)
          .map(([k, v]) => `<tr><td>${k}</td><td>${fmtBRL(v as number)}</td></tr>`)
          .join("")}
        <tr class="total"><td>Total</td><td>${fmtBRL(dre?.total_receitas ?? 0)}</td></tr>
        </table>
        <h2>Despesas</h2>
        <table><tr><th>Categoria</th><th>Valor</th></tr>
        ${Object.entries(despesas)
          .map(([k, v]) => `<tr><td>${k}</td><td>${fmtBRL(v as number)}</td></tr>`)
          .join("")}
        <tr class="total"><td>Total</td><td>${fmtBRL(dre?.total_despesas ?? 0)}</td></tr>
        </table>
        <h2>Lucro líquido: ${fmtBRL(dre?.lucro_liquido ?? 0)}</h2>`;
      printAsPDF(`DRE ${mes}/${ano}`, html);
    } else {
      downloadCSV(`dre_${ano}_${mes}.csv`, rows);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-[30px] leading-tight font-display">Relatórios</h2>
        <p className="text-sm text-muted-foreground font-body">
          DRE, fluxo de caixa e comissões com exportação CSV/PDF.
        </p>
      </div>

      <Tabs defaultValue="dre" className="space-y-4">
        <TabsList>
          <TabsTrigger value="dre" className="gap-2">
            <FileText className="w-4 h-4" /> DRE Mensal
          </TabsTrigger>
          <TabsTrigger value="fluxo" className="gap-2">
            <TrendingUp className="w-4 h-4" /> Fluxo de Caixa
          </TabsTrigger>
          <TabsTrigger value="comissoes" className="gap-2">
            <Users className="w-4 h-4" /> Comissões
          </TabsTrigger>
        </TabsList>

        <TabsContent value="dre" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>DRE — Demonstrativo de Resultados</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex flex-wrap gap-3 items-end">
                <div>
                  <Label>Mês</Label>
                  <Input
                    type="number"
                    min={1}
                    max={12}
                    value={mes}
                    onChange={(e) => setMes(Number(e.target.value))}
                    className="w-20"
                  />
                </div>
                <div>
                  <Label>Ano</Label>
                  <Input
                    type="number"
                    value={ano}
                    onChange={(e) => setAno(Number(e.target.value))}
                    className="w-28"
                  />
                </div>
                <Button onClick={() => exportDRE(false)} variant="outline" className="gap-2">
                  <Download className="w-4 h-4" /> CSV
                </Button>
                <Button onClick={() => exportDRE(true)} className="gap-2">
                  <FileText className="w-4 h-4" /> PDF
                </Button>
              </div>

              <div className="grid md:grid-cols-2 gap-4">
                <Card>
                  <CardHeader><CardTitle className="text-base">Receitas</CardTitle></CardHeader>
                  <CardContent>
                    {Object.entries(receitas).length === 0 && (
                      <p className="text-sm text-muted-foreground">Sem receitas no período.</p>
                    )}
                    {Object.entries(receitas).map(([k, v]) => (
                      <div key={k} className="flex justify-between py-1 text-sm">
                        <span className="capitalize">{k}</span>
                        <span className="font-medium">{fmtBRL(v as number)}</span>
                      </div>
                    ))}
                    <div className="flex justify-between pt-2 mt-2 border-t font-bold">
                      <span>Total</span>
                      <span>{fmtBRL(dre?.total_receitas ?? 0)}</span>
                    </div>
                  </CardContent>
                </Card>
                <Card>
                  <CardHeader><CardTitle className="text-base">Despesas</CardTitle></CardHeader>
                  <CardContent>
                    {Object.entries(despesas).length === 0 && (
                      <p className="text-sm text-muted-foreground">Sem despesas no período.</p>
                    )}
                    {Object.entries(despesas).map(([k, v]) => (
                      <div key={k} className="flex justify-between py-1 text-sm">
                        <span className="capitalize">{k}</span>
                        <span className="font-medium">{fmtBRL(v as number)}</span>
                      </div>
                    ))}
                    <div className="flex justify-between pt-2 mt-2 border-t font-bold">
                      <span>Total</span>
                      <span>{fmtBRL(dre?.total_despesas ?? 0)}</span>
                    </div>
                  </CardContent>
                </Card>
              </div>

              <Card className="bg-primary/5">
                <CardContent className="py-4 flex justify-between items-center">
                  <span className="font-display text-lg">Lucro Líquido</span>
                  <span className={`text-2xl font-bold ${(dre?.lucro_liquido ?? 0) >= 0 ? "text-emerald-600" : "text-destructive"}`}>
                    {fmtBRL(dre?.lucro_liquido ?? 0)}
                  </span>
                </CardContent>
              </Card>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="fluxo" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Fluxo de Caixa</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex flex-wrap gap-3 items-end">
                <div>
                  <Label>De</Label>
                  <Input type="date" value={dataInicio} onChange={(e) => setDataInicio(e.target.value)} />
                </div>
                <div>
                  <Label>Até</Label>
                  <Input type="date" value={dataFim} onChange={(e) => setDataFim(e.target.value)} />
                </div>
                <Button
                  onClick={() => downloadCSV(`fluxo_${dataInicio}_${dataFim}.csv`, fluxo)}
                  variant="outline"
                  className="gap-2"
                >
                  <Download className="w-4 h-4" /> CSV
                </Button>
                <Button
                  onClick={() => {
                    const html = `<table><tr><th>Dia</th><th>Entradas</th><th>Saídas</th><th>Saldo</th></tr>
                    ${fluxo
                      .map(
                        (r: any) =>
                          `<tr><td>${format(new Date(r.dia), "dd/MM/yyyy")}</td><td>${fmtBRL(Number(r.entradas))}</td><td>${fmtBRL(Number(r.saidas))}</td><td>${fmtBRL(Number(r.saldo))}</td></tr>`
                      )
                      .join("")}
                    </table>`;
                    printAsPDF("Fluxo de Caixa", html);
                  }}
                  className="gap-2"
                >
                  <FileText className="w-4 h-4" /> PDF
                </Button>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b">
                      <th className="text-left py-2">Dia</th>
                      <th className="text-right py-2">Entradas</th>
                      <th className="text-right py-2">Saídas</th>
                      <th className="text-right py-2">Saldo</th>
                    </tr>
                  </thead>
                  <tbody>
                    {fluxo.map((r: any) => (
                      <tr key={r.dia} className="border-b">
                        <td className="py-1.5">{format(new Date(r.dia), "dd/MM", { locale: ptBR })}</td>
                        <td className="text-right text-emerald-600">{fmtBRL(Number(r.entradas))}</td>
                        <td className="text-right text-destructive">{fmtBRL(Number(r.saidas))}</td>
                        <td className={`text-right font-medium ${Number(r.saldo) >= 0 ? "" : "text-destructive"}`}>
                          {fmtBRL(Number(r.saldo))}
                        </td>
                      </tr>
                    ))}
                    {!fluxo.length && (
                      <tr><td colSpan={4} className="text-center py-6 text-muted-foreground">Sem dados</td></tr>
                    )}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="comissoes" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Comissões por Profissional</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex flex-wrap gap-3 items-end">
                <div>
                  <Label>De</Label>
                  <Input type="date" value={dataInicio} onChange={(e) => setDataInicio(e.target.value)} />
                </div>
                <div>
                  <Label>Até</Label>
                  <Input type="date" value={dataFim} onChange={(e) => setDataFim(e.target.value)} />
                </div>
                <Button
                  onClick={() => downloadCSV(`comissoes_${dataInicio}_${dataFim}.csv`, comissoes)}
                  variant="outline"
                  className="gap-2"
                >
                  <Download className="w-4 h-4" /> CSV
                </Button>
                <Button
                  onClick={() => {
                    const html = `<table><tr><th>Profissional</th><th>Atendimentos</th><th>Faturamento</th><th>Comissão</th></tr>
                    ${comissoes
                      .map(
                        (r: any) =>
                          `<tr><td>${r.nome}</td><td>${r.total_atendimentos}</td><td>${fmtBRL(Number(r.faturamento))}</td><td>${fmtBRL(Number(r.comissao))}</td></tr>`
                      )
                      .join("")}
                    </table>`;
                    printAsPDF("Relatório de Comissões", html);
                  }}
                  className="gap-2"
                >
                  <FileText className="w-4 h-4" /> PDF
                </Button>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b">
                      <th className="text-left py-2">Profissional</th>
                      <th className="text-right py-2">Atend.</th>
                      <th className="text-right py-2">Faturamento</th>
                      <th className="text-right py-2">Comissão</th>
                    </tr>
                  </thead>
                  <tbody>
                    {comissoes.map((r: any) => (
                      <tr key={r.profissional_id} className="border-b">
                        <td className="py-1.5">{r.nome}</td>
                        <td className="text-right">{r.total_atendimentos}</td>
                        <td className="text-right">{fmtBRL(Number(r.faturamento))}</td>
                        <td className="text-right font-bold text-primary">{fmtBRL(Number(r.comissao))}</td>
                      </tr>
                    ))}
                    {!comissoes.length && (
                      <tr><td colSpan={4} className="text-center py-6 text-muted-foreground">Sem dados</td></tr>
                    )}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
