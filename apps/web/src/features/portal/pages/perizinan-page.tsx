import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus } from 'lucide-react';
import { toast } from 'sonner';
import { api, type Paginated } from '@/lib/api';
import { errorText } from '@/lib/error-text';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { PaginationBar } from '@/components/pagination-bar';
import { PermitForm } from '@/features/perizinan/permit-form';
import { dateTime, isOverdue, STATUS_LABELS, TYPE_LABELS, type Permit } from '@/features/perizinan/types';
import { PortalPageHeader } from '../components/portal-ui';
export function Component(){
  const [creating,setCreating]=useState(false);
  const [page,setPage]=useState(1);
  const [pageSize,setPageSize]=useState(20);
  const qc=useQueryClient();
  const q=useQuery({queryKey:['portal','perizinan',page,pageSize],queryFn:()=>api.get<Paginated<Permit>>('/portal/perizinan?page='+page+'&pageSize='+pageSize),refetchInterval:30000});
  return <div className="space-y-4"><PortalPageHeader title="Perizinan" description="Ajukan izin dan pantau keluar-masuk santri." action={<Button size="sm" onClick={()=>setCreating(true)}><Plus/> Ajukan izin</Button>}/>
    {q.isLoading&&<p className="text-sm text-muted-foreground">Memuat izin…</p>}
    {q.error&&<p role="alert" className="text-sm text-destructive">{errorText(q.error,'Gagal memuat izin')}</p>}
    {q.data?.data.length===0&&<p className="text-sm text-muted-foreground">Belum ada pengajuan izin.</p>}
    {q.data?.data.map(r=><Card key={r.id}><CardContent className="space-y-2"><div className="flex justify-between gap-2"><strong>{TYPE_LABELS[r.type]}</strong><Badge variant={isOverdue(r)?'destructive':'secondary'}>{isOverdue(r)?'Terlambat':r.status==='APPROVED'&&r.departedAt?'Di luar pondok':STATUS_LABELS[r.status]}</Badge></div><div className="text-sm">{r.reason}</div><div className="text-xs text-muted-foreground">Tujuan: {r.destination??'Dalam pondok'} • {dateTime(r.startDate)} – {dateTime(r.endDate)} WIB</div><div className="text-xs">Keluar: {dateTime(r.departedAt)} • Kembali: {dateTime(r.returnedAt)}</div>{r.status==='APPROVED'&&<div className="rounded-md bg-muted p-2 font-mono text-sm">{r.code}</div>}{r.rejectionNote&&<div className="text-sm text-destructive">Ditolak: {r.rejectionNote}</div>}</CardContent></Card>)}
    <PaginationBar page={page} pageSize={pageSize} total={q.data?.meta.total??0} onPageChange={setPage} onPageSizeChange={v=>{setPageSize(v);setPage(1);}}/>
    {creating&&<PermitForm close={()=>setCreating(false)} save={async input=>{await api.post('/portal/perizinan',input);toast.success('Pengajuan terkirim');await qc.invalidateQueries({queryKey:['portal','perizinan']});}}/>}
  </div>;
}
