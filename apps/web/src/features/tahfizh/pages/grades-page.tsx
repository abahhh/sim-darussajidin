import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { PageHeader } from '@/components/layout/page-header';
import { SearchableSelect } from '@/components/searchable-select';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { usePermission } from '@/features/auth/use-me';
import { api } from '@/lib/api';
import { errorText } from '@/lib/error-text';

const path = '/tahfizh/grades';
const key = ['tahfizh','grades'];
const fmt = new Intl.NumberFormat('id-ID',{maximumFractionDigits:2});
const show = (n: number | null) => n === null ? '—' : fmt.format(n);
const monthName = (v: string) => new Intl.DateTimeFormat('id-ID',{month:'long',year:'numeric',timeZone:'UTC'}).format(new Date(v+'-01T00:00:00Z'));
const manualFields = [['tajwid','Tajwid'],['akhlak','Akhlak terhadap guru'],['adab','Adab bermajlis'],['seriousness','Keseriusan']] as const;
type Field = typeof manualFields[number][0];
type Manual = Record<Field,number>;
type Student = {id:string;name:string;nis:string|null};
type Options = { years:{id:string;name:string;isActive:boolean;terms:{id:string;name:string;startDate:string;endDate:string}[]}[]; groups:{id:string;name:string;isActive:boolean;musyrif:{name:string};students:Student[]}[] };
type Month = {month:string;target:number|null;achieved:number|null;present:number|null;absent:number|null;weeks:number;achievement:number|null;attendance:number|null};
type Source = {
  student:Student; halaqah:{id:string;name:string;musyrif:{name:string}};
  term:{id:string;name:string;year:string;start:string;end:string};
  monthly:Month[]; totals:{target:number;achieved:number;present:number;absent:number;incomplete:string[];achievement:number|null;effort:number|null};
  totalBlocks:number|null; fluency:number|null; testedPages:number;
  juzSummaries:{juz:number;count:number;average:number|null}[];
};
type Snapshot = Source & {manual:Manual;level:number|string|null;note:string;result:{score:number;grade:string}};
type GradeData = {source:Source;saved:{snapshot:Snapshot;version:string;publishedAt:string|null}|null};
const gradeLabel = (n:number) => n>89?'MUMTAZ':n>79?'JAYYID JIDDAN':n>69?'JAYYID':n>59?'MAQBUL':n>49?'DHOIF':'MARDUD';
const valid = (s:string) => /^\d+$/.test(s) && Number(s)<=100;
const blocks = (n:number|null) => n===null?'—': [ [Math.floor(n/80),'juz'], [Math.floor(n%80/8),'lembar'], [n%8,'blok'] ].filter(([v])=>v!==0).map(([v,u])=>v+' '+u).join(' ') || '0 blok';

function Monthly({data}:{data:Source}) {
  const t=data.totals;
  return <Card><CardContent className="space-y-3">
    <h2 className="text-lg font-semibold">Rekap bulanan</h2>
    <div className="overflow-x-auto"><table className="w-full min-w-[720px] border-collapse text-sm">
      <thead className="bg-muted/50"><tr>{['Bulan','Target (blok)','Realisasi (blok)','Capaian','Jumlah halaqah','Hadir','Kehadiran'].map(h=><th key={h} className="p-2 text-left">{h}</th>)}</tr></thead>
      <tbody>{data.monthly.map(m=><tr key={m.month} className="border-b">
        <td className="p-2">{monthName(m.month)}{m.weeks===0&&<p className="text-xs text-muted-foreground">Belum ada rekap</p>}</td>
        <td className="p-2">{show(m.target)}</td><td className="p-2">{show(m.achieved)}</td><td className="p-2">{m.achievement===null?'—':show(m.achievement)+'%'}</td>
        <td className="p-2">{m.present===null||m.absent===null?'—':m.present+m.absent}</td><td className="p-2">{show(m.present)}</td><td className="p-2">{m.attendance===null?'—':show(m.attendance)+'%'}</td>
      </tr>)}</tbody>
      <tfoot className="bg-muted/50 font-semibold"><tr><td className="p-2">Total semester</td><td className="p-2">{t.target}</td><td className="p-2">{t.achieved}</td><td className="p-2">{t.achievement===null?'—':show(t.achievement)+'%'}</td><td className="p-2">{t.present+t.absent}</td><td className="p-2">{t.present}</td><td className="p-2">{t.effort===null?'—':show(t.effort)+'%'}</td></tr></tfoot>
    </table></div>
    {t.incomplete.length>0&&<p className="text-sm text-destructive">Lengkapi target dan realisasi: {t.incomplete.map(monthName).join(', ')}. Capaian semester belum dapat dihitung.</p>}
    <p className="text-xs text-muted-foreground">Bulan tanpa target dan tanpa rekap tidak dianggap nol. Persentase semester memakai total realisasi ÷ total target; kehadiran memakai total hadir ÷ jumlah halaqah.</p>
  </CardContent></Card>;
}

function GradeEditor({initial,canManage,groupId,studentId,termId}:{initial:GradeData;canManage:boolean;groupId:string;studentId:string;termId:string}) {
  const qc=useQueryClient();
  const [data,setData]=useState(initial);
  const [editing,setEditing]=useState(!initial.saved);
  const [manual,setManual]=useState<Record<Field,string>>({
    tajwid:initial.saved?String(initial.saved.snapshot.manual.tajwid):'',
    akhlak:initial.saved?String(initial.saved.snapshot.manual.akhlak):'',
    adab:initial.saved?String(initial.saved.snapshot.manual.adab):'',
    seriousness:initial.saved?String(initial.saved.snapshot.manual.seriousness):'',
  });
  const [note,setNote]=useState(initial.saved?.snapshot.note??'');
  const published=!!data.saved?.publishedAt;
  const view=editing||!data.saved?data.source:data.saved.snapshot;
  const level=view.totalBlocks===null?null:Math.min(6,Math.max(1,Math.ceil(view.totalBlocks/400)));
  const automatic=[['Capaian hafalan',view.totals.achievement],['Usaha dan ikhtiar',view.totals.effort],['Kelancaran',view.fluency]] as const;
  const ready=automatic.every(([,v])=>v!==null)&&manualFields.every(([f])=>valid(manual[f]));
  const score=ready?Math.round((automatic.reduce((s,[,v])=>s+(v??0),0)+manualFields.reduce((s,[f])=>s+Number(manual[f]),0))*100/7)/100:null;
  const displayed=!editing&&data.saved?data.saved.snapshot.result.score:score;
  const mutation=useMutation({
    mutationFn:()=>api.put<GradeData>(path+'/'+studentId,{ termId,halaqahId:groupId,tajwid:Number(manual.tajwid),akhlak:Number(manual.akhlak),adab:Number(manual.adab),seriousness:Number(manual.seriousness),note,previousVersion:data.saved?.version??null }),
    onSuccess:(result)=>{void qc.invalidateQueries({queryKey:['tahfizh','reports']});setData(result);setEditing(false);qc.setQueryData([...key,'list',termId,groupId,studentId],result);qc.removeQueries({queryKey:[...key,'list'],type:'inactive'});toast.success('Rekap nilai semester tersimpan');},
    onError:(e)=>toast.error(errorText(e,'Gagal menyimpan nilai')),
  });
  const refresh=async()=>{
    if(!window.confirm('Muat nilai sumber terkini? Rekap lama tidak berubah hingga disimpan kembali.'))return;
    try{
      const result=await api.get<GradeData>(path+'?'+new URLSearchParams({termId,halaqahId:groupId,studentId}));
      setData(result);
      if(result.saved){setManual({tajwid:String(result.saved.snapshot.manual.tajwid),akhlak:String(result.saved.snapshot.manual.akhlak),adab:String(result.saved.snapshot.manual.adab),seriousness:String(result.saved.snapshot.manual.seriousness)});setNote(result.saved.snapshot.note);}
      setEditing(!result.saved?.publishedAt);
    }catch(e){toast.error(errorText(e,'Gagal memuat nilai terbaru'));}
  };
  return <div className="space-y-4">
    <Card><CardContent className="space-y-3">
      <div className="flex flex-wrap justify-between gap-3"><div><h2 className="text-lg font-semibold">{view.student.name}</h2><p className="text-sm text-muted-foreground">{view.halaqah.name} · {view.term.year} · {view.term.name}</p></div>
      {data.saved&&!editing&&canManage&&!published&&<Button type="button" variant="outline" onClick={()=>void refresh()}>Perbarui nilai</Button>}</div>
      {published&&<p className="rounded-md border p-2 text-sm font-medium">Rapor telah diterbitkan. Tarik rapor di menu Rapor Tahfizh sebelum mengubah nilai.</p>}
      <p className="text-sm">{editing?'Pratinjau nilai terkini (belum disimpan)':data.saved?'Rekap semester tersimpan — tidak berubah otomatis':'Belum ada rekap tersimpan'}</p>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <div className="rounded-lg border p-3"><p className="text-xs text-muted-foreground">Total hafalan</p><p className="text-lg font-semibold">{blocks(view.totalBlocks)}</p></div>
        <div className="rounded-lg border p-3"><p className="text-xs text-muted-foreground">Tingkat Tahfizh</p><p className="text-lg font-semibold">{level===null?'—':'Tingkat '+level}</p></div>
        <div className="rounded-lg border p-3"><p className="text-xs text-muted-foreground">Halaman telah diuji</p><p className="text-lg font-semibold">{view.testedPages}/600</p></div>
        <div className="rounded-lg border p-3"><p className="text-xs text-muted-foreground">Nilai akhir</p><p className="text-2xl font-semibold tabular-nums">{show(displayed)}</p><p className="text-sm font-medium">{displayed===null?'Belum lengkap':gradeLabel(displayed)}</p></div>
      </div>
    </CardContent></Card>
    <Monthly data={view}/>
    <Card><CardContent className="space-y-3">
      <h2 className="text-lg font-semibold">Komponen nilai semester</h2>
      <form className="space-y-3" onSubmit={e=>{e.preventDefault();if(canManage&&editing&&ready&&!mutation.isPending&&(!data.saved||window.confirm('Ganti rekap semester yang tersimpan dengan nilai terbaru?')))mutation.mutate();}}>
        <div className="grid gap-3 sm:grid-cols-3">{automatic.map(([label,value])=><div key={label} className="rounded-lg border bg-muted/30 p-3"><p className="text-sm">{label}</p><p className="text-xl font-semibold tabular-nums">{show(value)}</p><p className="text-xs text-muted-foreground">Otomatis</p></div>)}</div>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">{manualFields.map(([field,label])=><div key={field} className="space-y-1"><Label htmlFor={'grade-'+field}>{label}</Label><Input id={'grade-'+field} type="number" min={0} max={100} step={1} inputMode="numeric" placeholder="0–100" value={!editing&&data.saved?String(data.saved.snapshot.manual[field]):manual[field]} disabled={!canManage||!editing||mutation.isPending} onChange={e=>setManual(old=>({...old,[field]:e.target.value}))}/></div>)}</div>
        <div className="space-y-1"><Label htmlFor="grade-note">Catatan musyrif (opsional)</Label><textarea id="grade-note" className="min-h-20 w-full rounded-md border bg-background p-2 text-sm" maxLength={2000} value={!editing&&data.saved?data.saved.snapshot.note:note} disabled={!editing||!canManage||mutation.isPending} onChange={e=>setNote(e.target.value)}/></div>
        <p className="text-sm text-muted-foreground">Nilai akhir = rata-rata tujuh komponen. Capaian hafalan boleh melebihi 100. Kelancaran menggunakan semua halaman yang telah diuji saat penyimpanan.</p>
        {!ready&&editing&&<p className="text-sm text-muted-foreground">Lengkapi ketiga nilai otomatis dan empat isian musyrif sebelum menyimpan.</p>}
        {canManage&&editing&&<div className="flex justify-end gap-2">{data.saved&&<Button type="button" variant="outline" disabled={mutation.isPending} onClick={()=>setEditing(false)}>Batal</Button>}<Button type="submit" disabled={!ready||mutation.isPending}>{mutation.isPending?'Menyimpan...':'Simpan nilai semester'}</Button></div>}
        {mutation.error&&<p role="alert" className="text-sm text-destructive">{errorText(mutation.error,'Gagal menyimpan nilai')}</p>}
      </form>
    </CardContent></Card>
    <Card><CardContent className="space-y-3"><h2 className="text-lg font-semibold">Nilai ujian per juz</h2><div className="grid grid-cols-3 gap-2 sm:grid-cols-5 lg:grid-cols-10">{view.juzSummaries.map(j=><div key={j.juz} className="rounded-md border p-2 text-sm"><p>Juz {j.juz}</p><p className="text-lg font-semibold">{show(j.average)}</p><p className="text-xs text-muted-foreground">{j.count}/20 halaman</p></div>)}</div></CardContent></Card>
  </div>;
}

export function Component(){
  const canManage=usePermission('tahfizh.grade.manage');
  const options=useQuery({queryKey:[...key,'options'],queryFn:()=>api.get<Options>(path+'/options')});
  const [yearChoice,setYear]=useState('');
  const [termId,setTerm]=useState('');
  const [groupId,setGroup]=useState('');
  const [studentId,setStudent]=useState('');
  const year=options.data?.years.find(y=>y.id===yearChoice)||options.data?.years.find(y=>y.isActive)||options.data?.years[0];
  const group=options.data?.groups.find(g=>g.id===groupId);
  const student=group?.students.find(s=>s.id===studentId);
  const query=useQuery({queryKey:[...key,'list',termId,groupId,studentId],queryFn:()=>api.get<GradeData>(path+'?'+new URLSearchParams({termId,halaqahId:groupId,studentId})),enabled:!!(termId&&student&&group)});
  return <div className="space-y-5">
    <PageHeader title="Rekap Nilai Tahfizh" description="Akumulasi capaian, kehadiran, ujian dan penilaian musyrif per semester."/>
    <Card><CardContent className="overflow-x-auto"><div className="grid min-w-[650px] grid-cols-[1fr_1fr_1.3fr_1.5fr] items-end gap-3">
      <div className="min-w-0 space-y-1"><Label htmlFor="grade-year">Tahun pelajaran</Label><SearchableSelect id="grade-year" value={year?.id??''} onValueChange={v=>{setYear(v);setTerm('');}} options={(options.data?.years??[]).map(y=>({value:y.id,label:y.name}))}/></div>
      <div className="min-w-0 space-y-1"><Label htmlFor="grade-term">Semester</Label><SearchableSelect id="grade-term" value={termId} onValueChange={setTerm} options={(year?.terms??[]).map(t=>({value:t.id,label:t.name}))}/></div>
      <div className="min-w-0 space-y-1"><Label htmlFor="grade-group">Halaqah / musyrif</Label><SearchableSelect id="grade-group" value={groupId} onValueChange={v=>{if(v!==groupId){setGroup(v);setStudent('');}}} options={(options.data?.groups??[]).filter(g=>g.isActive).map(g=>({value:g.id,label:g.name,description:g.musyrif.name}))}/></div>
      <div className="min-w-0 space-y-1"><Label htmlFor="grade-student">Santri</Label><SearchableSelect id="grade-student" value={studentId} onValueChange={setStudent} options={(group?.students??[]).map(s=>({value:s.id,label:s.name,description:s.nis??undefined}))}/></div>
    </div></CardContent></Card>
    {options.isLoading&&<p>Memuat pilihan...</p>}
    {options.error&&<p role="alert">{errorText(options.error,'Gagal memuat pilihan')} <Button variant="outline" onClick={()=>void options.refetch()}>Coba lagi</Button></p>}
    {!termId||!student?<p className="text-sm text-muted-foreground">Pilih tahun pelajaran, semester, halaqah, dan santri.</p>:query.isLoading?<p>Memuat rekap nilai...</p>:query.error?<p role="alert">{errorText(query.error,'Gagal memuat rekap nilai')} <Button variant="outline" onClick={()=>void query.refetch()}>Coba lagi</Button></p>:query.data?<GradeEditor key={termId+':'+groupId+':'+studentId+':'+(query.data.saved?.version??'new')+':'+(query.data.saved?.publishedAt??'draft')} initial={query.data} canManage={canManage} groupId={groupId} studentId={studentId} termId={termId}/>:null}
  </div>;
}
