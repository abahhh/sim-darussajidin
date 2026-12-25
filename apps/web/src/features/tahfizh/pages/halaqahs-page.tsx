import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus } from 'lucide-react';
import { toast } from 'sonner';
import { PageHeader } from '@/components/layout/page-header';
import { DataTable, type DataTableColumn } from '@/components/data-table';
import { PaginationBar } from '@/components/pagination-bar';
import { SearchableSelect } from '@/components/searchable-select';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { usePermission } from '@/features/auth/use-me';
import { api, type Paginated } from '@/lib/api';
import { errorText } from '@/lib/error-text';

type Person = { id: string; name: string; status: string };
type Student = Person & { nis: string | null };
type Halaqah = {
  id: string; name: string; teacherId: string; isActive: boolean; musyrif: Person;
  members: { studentId: string; student: Student }[];
};
type Options = {
  teachers: Person[];
  students: (Student & { halaqah: { id: string; name: string } | null })[];
};
type InputData = { name: string; teacherId: string; isActive: boolean; studentIds: string[] };
const key = ['tahfizh', 'halaqahs'];
const path = '/tahfizh/halaqahs';

function HalaqahEditor({ group, options, close }: { group: Halaqah | null; options: Options; close: () => void }) {
  const [name, setName] = useState(group?.name ?? '');
  const [teacherId, setTeacherId] = useState(group?.teacherId ?? '');
  const [isActive, setActive] = useState(group?.isActive ?? true);
  const [studentIds, setStudents] = useState(group?.members.map((m) => m.studentId) ?? []);
  const [search, setSearch] = useState('');
  const [onlySelected, setOnlySelected] = useState(false);
  const client = useQueryClient();
  const save = useMutation({
    mutationFn: (data: InputData) => group ? api.put<Halaqah>(path + '/' + group.id, data) : api.post<Halaqah>(path, data),
    onSuccess: async () => { await client.invalidateQueries({ queryKey: key }); toast.success('Halaqah tersimpan'); close(); },
    onError: (e) => toast.error(errorText(e, 'Gagal menyimpan halaqah')),
  });
  const teachers = options.teachers.filter((t) => t.status === 'ACTIVE' || t.id === group?.teacherId);
  const students = options.students.filter((s) => {
    const selected = studentIds.includes(s.id);
    return (s.status === 'ACTIVE' || selected) && (!onlySelected || selected) &&
      (s.name + ' ' + (s.nis ?? '')).toLowerCase().includes(search.trim().toLowerCase());
  });
  const invalid = !name.trim() || !teacherId || (!isActive && studentIds.length > 0) ||
    (isActive && !teachers.some((t) => t.id === teacherId && t.status === 'ACTIVE'));
  return (
    <Dialog open onOpenChange={(open) => { if (!open && !save.isPending) close(); }}>
      <DialogContent className="sm:max-w-2xl max-h-[90dvh] overflow-y-auto">
        <DialogHeader><DialogTitle>{group ? 'Ubah halaqah' : 'Tambah halaqah'}</DialogTitle><DialogDescription>Kelola penempatan musyrif dan anggota halaqah.</DialogDescription></DialogHeader>
        <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); if (!invalid && !save.isPending) save.mutate({ name: name.trim(), teacherId, isActive, studentIds }); }}>
          <div className="space-y-1">
            <Label htmlFor="halaqah-name">Nama halaqah</Label>
            <Input id="halaqah-name" value={name} maxLength={100} required disabled={save.isPending} onChange={(e) => setName(e.target.value)} placeholder="Contoh: Halaqah Abu Bakar"/>
          </div>
          <div className="space-y-1">
            <Label htmlFor="halaqah-teacher">Musyrif</Label>
            <SearchableSelect id="halaqah-teacher" value={teacherId} onValueChange={setTeacherId} disabled={save.isPending} placeholder="Pilih musyrif dari data guru" options={teachers.map((t) => ({ value: t.id, label: t.name, description: t.status === 'ACTIVE' ? undefined : 'Tidak aktif' }))}/>
            {!teachers.length && <p className="text-sm text-muted-foreground">Tambahkan guru aktif pada Data Sekolah terlebih dahulu.</p>}
          </div>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={isActive} disabled={save.isPending} onChange={(e) => setActive(e.target.checked)}/> Halaqah aktif</label>
          <section className="space-y-2">
            <div className="flex items-center justify-between gap-2"><Label htmlFor="halaqah-search">Anggota santri</Label><Badge variant="secondary">{studentIds.length} dipilih</Badge></div>
            <Input id="halaqah-search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Cari nama atau NIS"/>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={onlySelected} onChange={(e) => setOnlySelected(e.target.checked)}/> Tampilkan yang dipilih saja</label>
            <div className="max-h-60 overflow-y-auto rounded-md border divide-y">
              {students.map((s) => {
                const occupied = !!s.halaqah && s.halaqah.id !== group?.id;
                const selected = studentIds.includes(s.id);
                return <label key={s.id} className="flex items-center gap-3 px-3 py-2 text-sm">
                  <input type="checkbox" checked={selected} disabled={save.isPending || occupied || (!selected && s.status !== 'ACTIVE')} onChange={(e) => setStudents((ids) => e.target.checked ? [...ids, s.id] : ids.filter((id) => id !== s.id))}/>
                  <span className="min-w-0 flex-1"><span className="block font-medium">{s.name}</span><span className="block text-xs text-muted-foreground">{[s.nis, occupied ? 'Halaqah: ' + s.halaqah?.name : '', s.status !== 'ACTIVE' ? 'Tidak aktif' : ''].filter(Boolean).join(' · ')}</span></span>
                </label>;
              })}
              {!students.length && <p className="p-3 text-sm text-muted-foreground">Tidak ada santri yang sesuai.</p>}
            </div>
            <p className="text-xs text-muted-foreground">Santri yang sudah berada di halaqah lain harus dikeluarkan dari kelompok lama terlebih dahulu.</p>
            {!isActive && !!studentIds.length && <p className="text-sm text-destructive">Keluarkan semua anggota sebelum menonaktifkan halaqah.</p>}
          </section>
          <DialogFooter><Button type="button" variant="outline" disabled={save.isPending} onClick={close}>Batal</Button><Button type="submit" disabled={invalid || save.isPending}>{save.isPending ? 'Menyimpan...' : 'Simpan halaqah'}</Button></DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function Component() {
  const canManage = usePermission('tahfizh.halaqah.manage');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [editing, setEditing] = useState<Halaqah | null | undefined>(undefined);
  const [detail, setDetail] = useState<Halaqah | null>(null);
  const list = useQuery({ queryKey: [...key, 'list', page, pageSize], queryFn: () => api.get<Paginated<Halaqah>>(path + '?' + new URLSearchParams({ page: String(page), pageSize: String(pageSize) })) });
  const options = useQuery({ queryKey: [...key, 'options'], queryFn: () => api.get<Options>(path + '/options'), enabled: canManage });
  const columns: DataTableColumn<Halaqah>[] = [
    { id: 'name', header: 'Nama halaqah', mobile: 'title', cell: (g) => g.name },
    { id: 'musyrif', header: 'Musyrif', cell: (g) => <>{g.musyrif.name}{g.musyrif.status !== 'ACTIVE' && <span className="text-xs text-destructive"> (tidak aktif)</span>}</> },
    { id: 'members', header: 'Jumlah santri', cell: (g) => g.members.length },
    { id: 'status', header: 'Status', cell: (g) => <Badge variant={g.isActive ? 'default' : 'secondary'}>{g.isActive ? 'Aktif' : 'Nonaktif'}</Badge> },
    { id: 'actions', header: 'Aksi', cell: (g) => <div className="flex flex-wrap gap-2"><Button size="sm" variant="outline" onClick={() => setDetail(g)}>Lihat anggota</Button>{canManage && <Button size="sm" variant="outline" disabled={!options.data} onClick={() => setEditing(g)}>Ubah</Button>}</div> },
  ];
  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Kelompok halaqah" description="Atur musyrif dan anggota santri setiap kelompok tahfizh."/>
      {canManage && <div className="flex justify-end"><Button disabled={!options.data} onClick={() => setEditing(null)}><Plus/> Tambah halaqah</Button></div>}
      {canManage && options.error && <div role="alert" className="text-sm">{errorText(options.error, 'Gagal memuat pilihan guru dan santri')} <Button variant="outline" size="sm" onClick={() => void options.refetch()}>Coba lagi</Button></div>}
      <DataTable data={list.data?.data ?? []} columns={columns} getRowId={(g) => g.id} isLoading={list.isLoading} error={list.error} onRetry={() => void list.refetch()} emptyMessage="Belum ada kelompok halaqah."/>
      <PaginationBar page={page} pageSize={pageSize} total={list.data?.meta.total ?? 0} onPageChange={setPage} onPageSizeChange={(value) => { setPageSize(value); setPage(1); }}/>
      {canManage && editing !== undefined && options.data && <HalaqahEditor group={editing} options={options.data} close={() => setEditing(undefined)}/>}
      {detail && <Dialog open onOpenChange={(open) => { if (!open) setDetail(null); }}><DialogContent className="max-h-[90dvh] overflow-y-auto"><DialogHeader><DialogTitle>{detail.name}</DialogTitle><DialogDescription>Kelola penempatan musyrif dan anggota halaqah.</DialogDescription></DialogHeader><p className="text-sm">Musyrif: {detail.musyrif.name} · {detail.members.length} santri</p><ol className="max-h-80 overflow-y-auto divide-y">{[...detail.members].sort((a, b) => a.student.name.localeCompare(b.student.name)).map((m, i) => <li key={m.studentId} className="py-2 text-sm">{i + 1}. {m.student.name} {m.student.nis ? '(' + m.student.nis + ')' : ''}</li>)}</ol>{!detail.members.length && <p className="text-sm text-muted-foreground">Belum ada anggota.</p>}<DialogFooter><Button variant="outline" onClick={() => setDetail(null)}>Tutup</Button></DialogFooter></DialogContent></Dialog>}
    </div>
  );
}
