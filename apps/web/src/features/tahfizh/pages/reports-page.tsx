import { useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Printer } from 'lucide-react';
import { toast } from 'sonner';
import { PageHeader } from '@/components/layout/page-header';
import { SearchableSelect } from '@/components/searchable-select';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { usePermission } from '@/features/auth/use-me';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { api } from '@/lib/api';
import { errorText } from '@/lib/error-text';
import { reportHtml, type Report, type PrintSettings } from '../print-rapor';

const path='/tahfizh/grades';
type Options = { years:{id:string;name:string;isActive:boolean;terms:{id:string;name:string}[]}[] };
type Entry = {
  id:string; student:{id:string;name:string;nis:string|null};
  halaqah:{id:string;name:string;musyrif:{name:string}};
  result:{score:number;grade:string}; savedAt:string; publishedAt:string|null;
};

function ReportPreview({report}:{report:Report}) {
  const canPublish=usePermission('tahfizh.grade.publish');
  const qc=useQueryClient();
  const [settings,setSettings]=useState<PrintSettings>(()=>report.publicationSettings??({
    schoolName:report.schoolName, place:'Karanganyar',
    date:new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Jakarta',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date(report.savedAt)),
    coordinator:'',
  }));
  const iframe=useRef<HTMLIFrameElement>(null);
  const html=reportHtml(report,settings);
  const [loaded,setLoaded]=useState('');
  const ready=loaded===html;
  const published=!!report.publishedAt;
  const changePublication=useMutation({
    mutationFn:(action:'publish'|'withdraw')=>api.put(path+'/reports/'+report.id+'/'+action, action==='publish'?{...settings,previousVersion:report.savedAt}:{previousVersion:report.savedAt}),
    onSuccess:async (_data,action)=>{
      await Promise.all([
        qc.invalidateQueries({queryKey:['tahfizh','reports']}),
        qc.invalidateQueries({queryKey:['tahfizh','grades','list']}),
      ]);
      toast.success(action==='publish'?'Rapor diterbitkan ke portal santri':'Rapor ditarik dari portal santri');
    },
    onError:e=>toast.error(errorText(e,'Gagal mengubah status rapor')),
  });
  const publish=()=>{
    if(window.confirm('Terbitkan rapor resmi untuk santri ini? Nilai dan pengaturan cetak dikunci sampai rapor ditarik.'))
      changePublication.mutate('publish');
  };
  const withdraw=()=>{
    if(window.confirm('Tarik rapor dari portal? Salinan PDF yang sudah disimpan tidak dapat ditarik.'))
      changePublication.mutate('withdraw');
  };
  const fields=[['schoolName','Nama lembaga'],['place','Tempat penerbitan'],['date','Tanggal rapor'],['coordinator',"Nama mas’ul Tahfizh"]] as const;
  function print(){
    if(!ready||!iframe.current?.contentWindow){toast.error('Tunggu pratinjau rapor siap');return;}
    iframe.current.contentWindow.focus();
    iframe.current.contentWindow.print();
  }
  return <div className="space-y-4">
    <Card><CardContent className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2"><h2 className="text-lg font-semibold">Pengaturan cetak</h2><Button type="button" onClick={print} disabled={!ready}><Printer className="mr-1 size-4"/>Cetak / Simpan PDF</Button></div>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {fields.map(([field,label])=><div key={field} className="min-w-0 space-y-1"><Label htmlFor={'report-'+field}>{label}</Label><Input id={'report-'+field} type={field==='date'?'date':'text'} maxLength={160} disabled={published||changePublication.isPending} value={settings[field]} onChange={e=>setSettings(old=>({...old,[field]:e.target.value}))}/></div>)}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border p-3">
        <div className="space-y-1"><Badge variant={published?'default':'secondary'}>{published?'Terbit di portal':'Draf (belum terbit)'}</Badge><p className="text-xs text-muted-foreground">{published?'Nilai dan pengaturan resmi dikunci. Tarik rapor sebelum mengubahnya.':'Hanya rapor yang diterbitkan dapat dilihat oleh santri/wali.'}</p></div>
        {canPublish&&(published?<Button variant="outline" disabled={changePublication.isPending} onClick={withdraw}>Tarik rapor</Button>:<Button disabled={changePublication.isPending||!ready||!settings.schoolName.trim()||!settings.date} onClick={publish}>Terbitkan rapor</Button>)}
      </div>
      <p className="text-xs text-muted-foreground">Pengaturan cetak tidak mengubah rekap nilai tersimpan. Gunakan kertas F4, nonaktifkan header/footer browser, lalu cetak atau pilih Save as PDF.</p>
    </CardContent></Card>
    <iframe key={report.id} ref={iframe} title="Pratinjau Rapor Tahfizh" srcDoc={html} sandbox="allow-same-origin allow-modals" className="h-[1100px] w-full rounded-lg border bg-white" onLoad={()=>setLoaded(html)}/>
  </div>;
}

export function Component(){
  const options=useQuery({queryKey:['tahfizh','grades','options'],queryFn:()=>api.get<Options>(path+'/options')});
  const [yearChoice,setYear]=useState('');
  const [termId,setTerm]=useState('');
  const [groupId,setGroup]=useState('');
  const [reportId,setReport]=useState('');
  const year=options.data?.years.find(y=>y.id===yearChoice)||options.data?.years.find(y=>y.isActive)||options.data?.years[0];
  const list=useQuery({
    queryKey:['tahfizh','reports','list',termId],
    queryFn:()=>api.get<{reports:Entry[]}>(path+'/reports?'+new URLSearchParams({termId})),
    enabled:!!termId,
  });
  const entries=list.data?.reports??[];
  const groups=[...new Map(entries.map(r=>[r.halaqah.id,r.halaqah])).values()].sort((a,b)=>a.name.localeCompare(b.name,'id'));
  const visible=entries.filter(r=>!groupId||r.halaqah.id===groupId);
  const selected=visible.find(r=>r.id===reportId);
  const report=useQuery({
    queryKey:['tahfizh','reports','detail',reportId],
    queryFn:()=>api.get<Report>(path+'/reports/'+reportId),
    enabled:!!selected,
  });
  return <div className="space-y-5">
    <PageHeader title="Rapor Tahfizh" description="Pratinjau, cetak, dan terbitkan rapor semester ke portal santri."/>
    <Card><CardContent className="overflow-x-auto"><div className="grid min-w-[650px] grid-cols-[1fr_1fr_1.3fr_1.5fr] items-end gap-3">
      <div className="min-w-0 space-y-1"><Label htmlFor="report-year">Tahun pelajaran</Label><SearchableSelect id="report-year" value={year?.id??''} onValueChange={v=>{setYear(v);setTerm('');setGroup('');setReport('');}} options={(options.data?.years??[]).map(y=>({value:y.id,label:y.name}))}/></div>
      <div className="min-w-0 space-y-1"><Label htmlFor="report-term">Semester</Label><SearchableSelect id="report-term" value={termId} onValueChange={v=>{setTerm(v);setGroup('');setReport('');}} options={(year?.terms??[]).map(t=>({value:t.id,label:t.name}))}/></div>
      <div className="min-w-0 space-y-1"><Label htmlFor="report-group">Halaqah</Label><SearchableSelect id="report-group" value={groupId||'all'} disabled={!termId} onValueChange={v=>{setGroup(v==='all'?'':v);setReport('');}} options={[{value:'all',label:'Semua halaqah'},...groups.map(g=>({value:g.id,label:g.name,description:g.musyrif.name}))]}/></div>
      <div className="min-w-0 space-y-1"><Label htmlFor="report-student">Nama santri</Label><SearchableSelect id="report-student" value={reportId} disabled={!visible.length} placeholder="Pilih santri" searchPlaceholder="Cari nama / NIS" onValueChange={setReport} options={visible.map(r=>({value:r.id,label:r.student.name,description:[r.student.nis,r.halaqah.name,r.publishedAt?'Terbit':'Draf'].filter(Boolean).join(' · ')}))}/></div>
    </div></CardContent></Card>
    {options.isLoading&&<p>Memuat pilihan...</p>}
    {options.error&&<p role="alert">{errorText(options.error,'Gagal memuat pilihan')} <Button size="sm" variant="outline" onClick={()=>void options.refetch()}>Coba lagi</Button></p>}
    {!termId?<p className="text-sm text-muted-foreground">Pilih semester terlebih dahulu.</p>:list.isLoading?<p>Memuat daftar rapor...</p>:list.error?<p role="alert">{errorText(list.error,'Gagal memuat daftar rapor')} <Button size="sm" variant="outline" onClick={()=>void list.refetch()}>Coba lagi</Button></p>:!entries.length?<p className="text-sm text-muted-foreground">Belum ada rekap nilai yang disimpan untuk semester ini. Simpan melalui menu Rekap Nilai terlebih dahulu.</p>:!selected?<p className="text-sm text-muted-foreground">{visible.length} rapor tersedia. Pilih santri untuk membuka rapor.</p>:null}
    {selected&&report.isLoading&&<p>Memuat rapor...</p>}
    {selected&&report.error&&<p role="alert">{errorText(report.error,'Gagal membuka rapor')} <Button size="sm" variant="outline" onClick={()=>void report.refetch()}>Coba lagi</Button></p>}
    {selected&&report.data&&<ReportPreview key={report.data.id+':'+report.data.savedAt+':'+(report.data.publishedAt??'draft')} report={report.data}/>}
  </div>;
}
