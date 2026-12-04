import { useState, useRef } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useActiveClinic } from "@/hooks/useActiveClinic";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Camera, FileEdit, Plus, Trash2, Image as ImageIcon } from "lucide-react";
import { toast } from "sonner";

export function AdminProntuario() {
  const { clinic } = useActiveClinic();
  const qc = useQueryClient();
  const [selClienteId, setSelClienteId] = useState<string>("");
  const [openEvo, setOpenEvo] = useState(false);
  const [evo, setEvo] = useState({ descricao: "", conduta: "", materiais_utilizados: "", proxima_sessao: "" });
  const fileRef = useRef<HTMLInputElement>(null);
  const [uploadTipo, setUploadTipo] = useState<"antes" | "depois" | "durante" | "outros">("antes");
  const [uploadLegenda, setUploadLegenda] = useState("");

  const { data: clientes = [] } = useQuery({
    queryKey: ["clientes-prontuario", clinic?.id],
    enabled: !!clinic,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("clientes_clinica" as any)
        .select("id,nome")
        .eq("clinic_id", clinic!.id)
        .order("nome").limit(500);
      if (error) throw error;
      return (data ?? []) as any[];
    },
  });

  const { data: evolucoes = [] } = useQuery({
    queryKey: ["evolucoes", clinic?.id, selClienteId],
    enabled: !!clinic && !!selClienteId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("evolucoes" as any).select("*")
        .eq("clinic_id", clinic!.id).eq("cliente_id", selClienteId)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data ?? []) as any[];
    },
  });

  const { data: fotos = [] } = useQuery({
    queryKey: ["fotos", clinic?.id, selClienteId],
    enabled: !!clinic && !!selClienteId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("prontuario_fotos" as any).select("*")
        .eq("clinic_id", clinic!.id).eq("cliente_id", selClienteId)
        .order("created_at", { ascending: false });
      if (error) throw error;
      const withUrls = await Promise.all(
        (data ?? []).map(async (f: any) => {
          const { data: signed, error: signedError } = await supabase.storage
            .from("prontuario").createSignedUrl(f.storage_path, 3600);
          if (signedError) throw signedError;
          return { ...f, url: signed?.signedUrl };
        })
      );
      return withUrls;
    },
  });

  const salvarEvo = useMutation({
    mutationFn: async () => {
      if (!evo.descricao.trim()) throw new Error("Descrição obrigatória");
      const { data: u } = await supabase.auth.getUser();
      const { error } = await supabase.from("evolucoes" as any).insert({
        clinic_id: clinic!.id,
        cliente_id: selClienteId,
        autor_id: u.user?.id,
        ...evo,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Evolução registrada");
      setEvo({ descricao: "", conduta: "", materiais_utilizados: "", proxima_sessao: "" });
      setOpenEvo(false);
      qc.invalidateQueries({ queryKey: ["evolucoes"] });
    },
    onError: (e: any) => toast.error(e.message),
  });

  const uploadFoto = useMutation({
    mutationFn: async (file: File) => {
      if (!clinic || !selClienteId) throw new Error("Selecione um cliente antes de enviar a foto");
      const ext = file.name.split(".").pop();
      const path = `${clinic.id}/${selClienteId}/${Date.now()}.${ext}`;
      const { error: upErr } = await supabase.storage.from("prontuario").upload(path, file);
      if (upErr) throw upErr;
      const { data: u } = await supabase.auth.getUser();
      const { error } = await supabase.from("prontuario_fotos" as any).insert({
        clinic_id: clinic.id,
        cliente_id: selClienteId,
        storage_path: path,
        tipo: uploadTipo,
        legenda: uploadLegenda,
        uploaded_by: u.user?.id,
      });
      if (error) {
        const { error: cleanupError } = await supabase.storage.from("prontuario").remove([path]);
        if (cleanupError) throw new Error(`Não foi possível registrar a foto nem desfazer o envio: ${cleanupError.message}`);
        throw error;
      }
    },
    onSuccess: () => {
      toast.success("Foto enviada");
      setUploadLegenda("");
      qc.invalidateQueries({ queryKey: ["fotos"] });
      if (fileRef.current) fileRef.current.value = "";
    },
    onError: (e: any) => toast.error(e.message),
  });

  const removerFoto = useMutation({
    mutationFn: async (foto: any) => {
      const { error: storageError } = await supabase.storage.from("prontuario").remove([foto.storage_path]);
      if (storageError) throw storageError;
      const { error } = await supabase.from("prontuario_fotos" as any).delete().eq("id", foto.id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Foto removida");
      qc.invalidateQueries({ queryKey: ["fotos"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-[30px] leading-tight font-display">Prontuário Clínico</h2>
        <p className="text-sm text-muted-foreground font-body">
          Evoluções e fotos antes/depois — acesso restrito à equipe.
        </p>
      </div>

      <Card>
        <CardHeader><CardTitle>Selecionar cliente</CardTitle></CardHeader>
        <CardContent>
          <Select value={selClienteId} onValueChange={setSelClienteId}>
            <SelectTrigger><SelectValue placeholder="Escolha um cliente" /></SelectTrigger>
            <SelectContent>
              {clientes.map((c: any) => (
                <SelectItem key={c.id} value={c.id}>{c.nome}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </CardContent>
      </Card>

      {selClienteId && (
        <>
          <Card>
            <CardHeader className="flex-row items-center justify-between">
              <CardTitle className="flex items-center gap-2"><FileEdit className="w-4 h-4" /> Evoluções</CardTitle>
              <Dialog open={openEvo} onOpenChange={setOpenEvo}>
                <DialogTrigger asChild><Button size="sm" className="gap-2"><Plus className="w-4 h-4" /> Nova</Button></DialogTrigger>
                <DialogContent>
                  <DialogHeader><DialogTitle>Nova evolução</DialogTitle></DialogHeader>
                  <div className="space-y-3">
                    <div><Label>Descrição *</Label><Textarea value={evo.descricao} onChange={(e) => setEvo({ ...evo, descricao: e.target.value })} /></div>
                    <div><Label>Conduta</Label><Textarea value={evo.conduta} onChange={(e) => setEvo({ ...evo, conduta: e.target.value })} /></div>
                    <div><Label>Materiais utilizados</Label><Input value={evo.materiais_utilizados} onChange={(e) => setEvo({ ...evo, materiais_utilizados: e.target.value })} /></div>
                    <div><Label>Próxima sessão</Label><Input value={evo.proxima_sessao} onChange={(e) => setEvo({ ...evo, proxima_sessao: e.target.value })} /></div>
                    <Button onClick={() => salvarEvo.mutate()} disabled={salvarEvo.isPending} className="w-full">Salvar</Button>
                  </div>
                </DialogContent>
              </Dialog>
            </CardHeader>
            <CardContent className="space-y-3">
              {evolucoes.length === 0 && <p className="text-sm text-muted-foreground">Sem evoluções.</p>}
              {evolucoes.map((e: any) => (
                <div key={e.id} className="border rounded-lg p-3 space-y-1 text-sm">
                  <div className="text-xs text-muted-foreground">{new Date(e.created_at).toLocaleString("pt-BR")}</div>
                  <div><b>Descrição:</b> {e.descricao}</div>
                  {e.conduta && <div><b>Conduta:</b> {e.conduta}</div>}
                  {e.materiais_utilizados && <div><b>Materiais:</b> {e.materiais_utilizados}</div>}
                  {e.proxima_sessao && <div><b>Próxima sessão:</b> {e.proxima_sessao}</div>}
                </div>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle className="flex items-center gap-2"><Camera className="w-4 h-4" /> Fotos antes/depois</CardTitle></CardHeader>
            <CardContent className="space-y-4">
              <div className="grid sm:grid-cols-3 gap-2">
                <Select value={uploadTipo} onValueChange={(v: any) => setUploadTipo(v)}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="antes">Antes</SelectItem>
                    <SelectItem value="depois">Depois</SelectItem>
                    <SelectItem value="durante">Durante</SelectItem>
                    <SelectItem value="outros">Outros</SelectItem>
                  </SelectContent>
                </Select>
                <Input placeholder="Legenda (opcional)" value={uploadLegenda} onChange={(e) => setUploadLegenda(e.target.value)} />
                <Input
                  ref={fileRef}
                  type="file"
                  accept="image/*"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) uploadFoto.mutate(f);
                  }}
                />
              </div>

              {fotos.length === 0 && (
                <div className="text-center py-8 text-muted-foreground">
                  <ImageIcon className="w-10 h-10 mx-auto mb-2 opacity-50" />
                  <p className="text-sm">Nenhuma foto enviada.</p>
                </div>
              )}

              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                {fotos.map((f: any) => (
                  <div key={f.id} className="relative group rounded-lg overflow-hidden border">
                    {f.url ? (
                      <img src={f.url} alt={f.legenda ?? f.tipo} className="w-full h-40 object-cover" loading="lazy" />
                    ) : (
                      <div className="w-full h-40 bg-muted" />
                    )}
                    <div className="absolute top-1 left-1">
                      <Badge variant="secondary" className="text-[11px] capitalize">{f.tipo}</Badge>
                    </div>
                    <Button
                      size="icon" variant="destructive"
                      className="absolute top-1 right-1 h-7 w-7 opacity-0 group-hover:opacity-100 transition"
                      onClick={() => removerFoto.mutate(f)}
                    >
                      <Trash2 className="w-3 h-3" />
                    </Button>
                    {f.legenda && (
                      <div className="absolute bottom-0 inset-x-0 bg-black/60 text-white text-xs px-2 py-1 truncate">
                        {f.legenda}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
