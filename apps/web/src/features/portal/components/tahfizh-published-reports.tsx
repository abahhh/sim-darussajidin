import { useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { FileText, Printer } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { api } from '@/lib/api';
import { reportHtml, type Report } from '@/features/tahfizh/print-rapor';
import { softCard } from '../styles';

type Entry = { id: string; term: { id: string; name: string; year: string }; result: { score: number; grade: string }; publishedAt: string };
const fmt = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 2 });

function ReportPreview({report}: {report: Report}) {
  const iframe = useRef<HTMLIFrameElement>(null);
  const [loaded, setLoaded] = useState('');
  const html = report.publicationSettings ? reportHtml(report, report.publicationSettings) : '';
  const ready = !!html && loaded === html;
  if (!html) return <p role="alert" className="text-sm text-destructive">Pengaturan rapor tidak tersedia. Hubungi admin.</p>;
  function print() {
    if (!ready || !iframe.current?.contentWindow) return;
    iframe.current.contentWindow.focus();
    iframe.current.contentWindow.print();
  }
  return <div className="space-y-3">
    <Button className="w-full" disabled={!ready} onClick={print}><Printer className="size-4" aria-hidden="true"/> Cetak / Simpan PDF (F4)</Button>
    <p className="text-xs text-muted-foreground">Pilih F4 (210 × 330 mm) pada pengaturan cetak, atau Save as PDF untuk menyimpan salinan.</p>
    <iframe ref={iframe} title="Rapor Tahfizh resmi" srcDoc={html} sandbox="allow-same-origin allow-modals" onLoad={()=>setLoaded(html)} className="h-[850px] w-full rounded-lg border bg-white"/>
  </div>;
}

export function TahfizhPublishedReports({schoolId, studentId}: {schoolId:string;studentId:string}) {
  const [selected, setSelected] = useState('');
  const key = ['portal','tahfizh-reports',schoolId,studentId];
  const list = useQuery({
    queryKey: [...key,'list'], queryFn:()=>api.get<{reports:Entry[]}>('/portal/tahfizh/reports'),
    retry:false, gcTime:0, refetchOnMount:'always', refetchInterval:30000,
  });
  const entries = list.data?.reports ?? [];
  const visible = !list.isError && entries.some(r=>r.id===selected);
  const detail = useQuery({
    queryKey:[...key,'detail',selected], queryFn:()=>api.get<Report>('/portal/tahfizh/reports/'+selected),
    enabled:visible && !list.isLoading, retry:false, gcTime:0, refetchOnMount:'always', refetchInterval:30000,
  });
  return <Card className={softCard}><CardContent>
    <div className="flex items-center justify-between gap-2">
      <h2 className="flex items-center gap-2 font-semibold"><FileText className="size-5 text-primary" aria-hidden="true"/> Rapor Tahfizh</h2>
      <Button variant="ghost" size="sm" disabled={list.isFetching} onClick={()=>void list.refetch()}>Muat ulang</Button>
    </div>
    {list.isLoading?<p className="text-sm text-muted-foreground">Memuat daftar rapor…</p>:list.isError?<p role="alert" className="text-sm text-destructive">Gagal memuat daftar rapor.</p>:!entries.length?<p className="text-sm text-muted-foreground">Belum ada rapor yang diterbitkan.</p>:<div className="space-y-2">
      {entries.map(entry=><div key={entry.id} className="flex items-center justify-between gap-2 rounded-lg border p-3">
        <div className="min-w-0"><p className="text-sm font-semibold">{entry.term.year} · {entry.term.name}</p><p className="mt-1 text-xs text-muted-foreground">Nilai akhir {fmt.format(entry.result.score)}</p><Badge variant="secondary">{entry.result.grade}</Badge></div>
        <Button size="sm" variant="outline" onClick={()=>setSelected(selected===entry.id?'':entry.id)}>{selected===entry.id?'Tutup':'Lihat'}</Button>
      </div>)}
    </div>}
    {visible&&detail.isLoading&&<p className="text-sm text-muted-foreground">Memuat rapor…</p>}
    {visible&&detail.isError&&<p role="alert" className="text-sm text-destructive">{detail.error.message||'Rapor tidak tersedia.'}</p>}
    {visible&&!detail.isError&&detail.data&&<ReportPreview key={detail.data.id+':'+detail.data.savedAt} report={detail.data}/>}
    {selected&&!visible&&!list.isLoading&&!list.isError&&<p className="text-xs text-muted-foreground">Rapor tidak lagi tersedia.</p>}
  </CardContent></Card>;
}
