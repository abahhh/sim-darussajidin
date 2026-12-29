import { useState } from 'react';
import { useLocation } from 'react-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus, Search } from 'lucide-react';
import { toast } from 'sonner';
import { api, type Paginated } from '@/lib/api';
import { errorText } from '@/lib/error-text';
import { usePermission } from '@/features/auth/use-me';
import { PageHeader } from '@/components/layout/page-header';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { DataTable, type DataTableColumn } from '@/components/data-table';
import { PaginationBar } from '@/components/pagination-bar';
import { SearchableSelect } from '@/components/searchable-select';
import { PermitForm } from './permit-form';
import { dateTime, isOverdue, STATUS_LABELS, TYPE_LABELS, type Permit, type StudentOption } from './types';

type Action = 'approve'|'reject'|'cancel'|'depart'|'return'|'complete';
const ACTION_LABEL: Record<Action,string> = {approve:'Setujui',reject:'Tolak',cancel:'Batalkan',depart:'Catat keluar',return:'Catat kembali',complete:'Selesaikan'};
const TITLES: Record<string,string> = { '/perizinan':'Dashboard Perizinan', '/perizinan/pengajuan':'Pengajuan Izin', '/perizinan/persetujuan':'Persetujuan Izin', '/perizinan/gerbang':'Pos Gerbang', '/perizinan/luar':'Santri di Luar Pondok', '/perizinan/riwayat':'Riwayat & Rekapitulasi' };
type Summary = { pending: number; approved: number; outside: number; overdue: number; completed: number };

export function Component() {
  const { pathname } = useLocation();
  return <PermitPage key={pathname} path={pathname}/>;
}
function PermitPage({ path }: {path:string}) {
  const qc = useQueryClient();
  const canCreate = usePermission('perizinan.permit.create');
  const canDecide = usePermission('perizinan.permit.decide');
  const canGate = usePermission('perizinan.permit.gate');
  const gate = path.endsWith('/gerbang');
  const approval = path.endsWith('/persetujuan');
  const outside = path.endsWith('/luar');
  const history = path.endsWith('/riwayat');
  const [creating,setCreating] = useState(false);
  const [studentId,setStudentId] = useState('');
  const [type,setType] = useState('');
  const [status,setStatus] = useState('');
  const [overdue,setOverdue] = useState(false);
  const [codeInput,setCodeInput] = useState('');
  const [code,setCode] = useState('');
  const [page,setPage] = useState(1);
  const [pageSize,setPageSize] = useState(20);
  const [detail,setDetail] = useState<Permit|null>(null);
  const [confirm,setConfirm] = useState<{row:Permit; action:Action}|null>(null);
  const [note,setNote] = useState('');
  const [busy,setBusy] = useState(false);
  const params = new URLSearchParams({page:String(page),pageSize:String(pageSize)});
  if (studentId) params.set('studentId',studentId);
  if (type) params.set('type',type);
  if (approval) params.set('status','PENDING');
  else if (status) params.set('status',status);
  if (outside) params.set('view',overdue?'overdue':'outside');
  if (history) params.set('view','history');
  if (gate && code) params.set('code',code);
  const query = useQuery({queryKey:['perizinan','list',params.toString()],queryFn:()=>api.get<Paginated<Permit>>('/perizinan?'+params),enabled:!gate||!!code,refetchInterval:30000});
  const summary = useQuery({queryKey:['perizinan','summary'],queryFn:()=>api.get<Summary>('/perizinan/summary'),refetchInterval:30000});
  const options = useQuery({queryKey:['perizinan','options'],queryFn:()=>api.get<StudentOption[]>('/perizinan/options')});
  async function refresh(){await qc.invalidateQueries({queryKey:['perizinan']});}
  function action(r:Permit,a:Action) {setDetail(null);setNote('');setConfirm({row:r,action:a});}
  async function execute(){
    if(!confirm)return;
    setBusy(true);
    try { await api.post('/perizinan/'+confirm.row.id+'/action',{action:confirm.action,...(note.trim()?{note}: {})}); setConfirm(null); toast.success('Status izin diperbarui'); await refresh(); }
    catch(e){toast.error(errorText(e,'Gagal memperbarui izin'));}
    finally{setBusy(false);}
  }
  function actions(r:Permit){
    const now=Date.now();const valid=now>=Date.parse(r.startDate)&&now<Date.parse(r.endDate);
    return <div className="flex flex-wrap gap-1.5">
      <Button size="sm" variant="outline" onClick={()=>setDetail(r)}>Detail</Button>
      {r.status==='PENDING'&&canDecide&&<><Button size="sm" disabled={now>=Date.parse(r.endDate)} onClick={()=>action(r,'approve')}>Setujui</Button><Button size="sm" variant="outline" onClick={()=>action(r,'reject')}>Tolak</Button></>}
      {r.status==='PENDING'&&canCreate&&<Button size="sm" variant="outline" onClick={()=>action(r,'cancel')}>Batalkan</Button>}
      {r.status==='APPROVED'&&canGate&&r.offCampus&&!r.departedAt&&<Button size="sm" disabled={!valid} onClick={()=>action(r,'depart')}>Keluar</Button>}
      {r.status==='APPROVED'&&canGate&&r.offCampus&&r.departedAt&&!r.returnedAt&&<Button size="sm" onClick={()=>action(r,'return')}>Kembali</Button>}
      {r.status==='APPROVED'&&canGate&&!r.offCampus&&<Button size="sm" disabled={now<Date.parse(r.startDate)} onClick={()=>action(r,'complete')}>Selesaikan</Button>}
    </div>;
  }
  const columns:DataTableColumn<Permit>[] = [
    {id:'student',header:'Santri',mobile:'title',cell:r=><div><div className="font-medium">{r.student.name}</div><div className="text-xs text-muted-foreground">{r.student.nis ?? '—'}</div></div>},
    {id:'type',header:'Jenis & tujuan',cell:r=><div>{TYPE_LABELS[r.type]}<div className="text-xs text-muted-foreground">{r.destination || (r.offCampus?'—':'Dalam pondok')}</div></div>},
    {id:'period',header:'Jadwal (WIB)',cell:r=><div className="text-xs">{dateTime(r.startDate)}<div className="text-muted-foreground">s.d. {dateTime(r.endDate)}</div></div>},
    {id:'status',header:'Status',cell:r=><Badge variant={isOverdue(r)?'destructive':r.status==='APPROVED'?'default':'secondary'}>{isOverdue(r)?'Terlambat':r.status==='APPROVED'&&r.departedAt?'Di luar pondok':STATUS_LABELS[r.status]}</Badge>},
    {id:'code',header:'Kode izin',cell:r=><span className="font-mono text-xs">{r.code}</span>},
    {id:'action',header:'Aksi',mobile:'actions',cell:actions},
  ];
  return <div className="flex flex-col gap-5">
    <PageHeader title={TITLES[path] ?? 'Perizinan Santri'} description={gate?'Ketik atau pindai kode izin dengan pemindai keyboard.':'Pengajuan, persetujuan dan pemantauan izin santri.'} actions={canCreate&&!gate&&<Button disabled={!options.data} onClick={()=>setCreating(true)}><Plus/> Ajukan izin</Button>}/>
    {path==='/perizinan'&&<><div className="grid grid-cols-2 gap-3 lg:grid-cols-5">{(['pending','approved','outside','overdue','completed'] as const).map((k,i)=><Card key={k}><CardContent><div className="text-xs text-muted-foreground">{['Menunggu','Disetujui (aktif)','Di luar pondok','Terlambat kembali','Selesai'][i]}</div><div className={'text-3xl font-semibold mt-2 '+(k==='overdue'?'text-destructive':'text-primary')}>{summary.data?.[k]??'—'}</div></CardContent></Card>)}</div>{summary.error&&<p role="alert" className="text-destructive text-sm">{errorText(summary.error,'Gagal memuat rekap')}</p>}</>}
    {gate?<Card><CardContent><form className="flex flex-wrap items-end gap-3" onSubmit={e=>{e.preventDefault();setPage(1);setCode(codeInput.trim());}}><div className="flex-1 space-y-1"><Label htmlFor="gate-code">Kode izin</Label><Input id="gate-code" value={codeInput} onChange={e=>setCodeInput(e.target.value.toUpperCase())} placeholder="PMT-..."/></div><Button type="submit" disabled={!codeInput.trim()}><Search/> Cari</Button></form></CardContent></Card>:
    <Card><CardContent className="flex flex-wrap items-end gap-3">
      <div className="min-w-48 flex-1 space-y-1"><Label>Santri</Label><SearchableSelect value={studentId||'all'} onValueChange={v=>{setStudentId(v==='all'?'':v);setPage(1);}} options={[{value:'all',label:'Semua santri'},...(options.data??[]).map(s=>({value:s.id,label:s.name}))]}/></div>
      <div className="space-y-1"><Label htmlFor="filter-type">Jenis izin</Label><select id="filter-type" className="border-input bg-background h-9 rounded-md border px-2 text-sm" value={type} onChange={e=>{setType(e.target.value);setPage(1);}}><option value="">Semua jenis</option>{Object.entries(TYPE_LABELS).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></div>
      {!approval&&!outside&&<div className="space-y-1"><Label htmlFor="filter-status">Status</Label><select id="filter-status" className="border-input bg-background h-9 rounded-md border px-2 text-sm" value={status} onChange={e=>{setStatus(e.target.value);setPage(1);}}><option value="">Semua status</option>{Object.entries(STATUS_LABELS).filter(([k])=>!history||['COMPLETED','REJECTED','CANCELLED'].includes(k)).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></div>}
      {outside&&<label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={overdue} onChange={e=>{setOverdue(e.target.checked);setPage(1);}}/> Hanya terlambat</label>}
    </CardContent></Card>}
    {options.error&&!gate&&<p role="alert" className="text-destructive text-sm">{errorText(options.error,'Gagal memuat santri')}</p>}
    {(!gate||code)&&<><DataTable data={query.data?.data??[]} columns={columns} getRowId={r=>r.id} isLoading={query.isLoading} error={query.error} onRetry={()=>void query.refetch()} emptyMessage={gate?'Kode tidak ditemukan':'Belum ada izin.'}/><PaginationBar page={page} pageSize={pageSize} total={query.data?.meta.total??0} onPageChange={setPage} onPageSizeChange={v=>{setPageSize(v);setPage(1);}}/></>}
    {creating&&options.data&&<PermitForm students={options.data} close={()=>setCreating(false)} save={async (input,id)=>{await api.post('/perizinan',{...input,studentId:id});toast.success('Izin diajukan');await refresh();}}/>}
    {detail&&<Dialog open onOpenChange={v=>{if(!v)setDetail(null);}}><DialogContent><DialogHeader><DialogTitle>Detail izin {detail.code}</DialogTitle></DialogHeader><dl className="grid grid-cols-[auto_1fr] gap-2 text-sm"><dt>Santri</dt><dd>{detail.student.name}</dd><dt>Jenis</dt><dd>{TYPE_LABELS[detail.type]}</dd><dt>Alasan</dt><dd className="break-words">{detail.reason}</dd><dt>Tujuan</dt><dd>{detail.destination??'—'}</dd><dt>Pengajuan</dt><dd>{detail.source==='PORTAL'?'Portal santri/wali':'Petugas'}</dd><dt>Mulai</dt><dd>{dateTime(detail.startDate)}</dd><dt>Batas kembali</dt><dd>{dateTime(detail.endDate)}</dd><dt>Keluar aktual</dt><dd>{dateTime(detail.departedAt)}</dd><dt>Kembali aktual</dt><dd>{dateTime(detail.returnedAt)}</dd><dt>Alasan ditolak</dt><dd className="break-words">{detail.rejectionNote??'—'}</dd></dl></DialogContent></Dialog>}
    {confirm&&<Dialog open onOpenChange={v=>{if(!v&&!busy)setConfirm(null);}}><DialogContent><DialogHeader><DialogTitle>{ACTION_LABEL[confirm.action]} izin?</DialogTitle></DialogHeader><p className="text-sm">{confirm.row.student.name} · {confirm.row.code}</p>{confirm.action==='reject'&&<div className="space-y-1"><Label htmlFor="reject-note">Alasan penolakan</Label><Input id="reject-note" value={note} maxLength={500} onChange={e=>setNote(e.target.value)}/></div>}<DialogFooter><Button variant="outline" disabled={busy} onClick={()=>setConfirm(null)}>Kembali</Button><Button disabled={busy||(confirm.action==='reject'&&!note.trim())} onClick={()=>void execute()}>{ACTION_LABEL[confirm.action]}</Button></DialogFooter></DialogContent></Dialog>}
  </div>;
}
