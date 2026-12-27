import { escapeHtml as esc } from '@/lib/print/print-document';

export type ReportSnapshot = {
  student:{id:string;name:string;nis:string|null;nisn?:string|null};
  halaqah:{id:string;name:string;musyrif:{name:string}};
  term:{id:string;name:string;year:string;start:string;end:string};
  monthly:{month:string;target:number|null;achieved:number|null;present:number|null;absent:number|null;weeks:number;achievement:number|null;attendance:number|null}[];
  totals:{target:number;achieved:number;present:number;absent:number;achievement:number|null;effort:number|null};
  totalBlocks:number|null;fluency:number|null;testedPages:number;
  juzSummaries:{juz:number;count:number;average:number|null}[];
  manual:{tajwid:number;akhlak:number;adab:number;seriousness:number};
  note:string;result:{score:number;grade:string};
};
export type Report = {id:string;snapshot:ReportSnapshot;savedAt:string;schoolName:string;publishedAt?:string|null;publicationSettings?:PrintSettings|null};
export type PrintSettings = {schoolName:string;place:string;date:string;coordinator:string};
const fmt = new Intl.NumberFormat('id-ID',{maximumFractionDigits:2});
const num = (n:number|null|undefined) => n == null ? '—' : fmt.format(n);
const pct = (n:number|null|undefined) => n == null ? '—' : num(n)+'%';
export function juzPredicate(n:number|null|undefined) { return n == null ? '—' : n>=90?'A':n>=80?'B':n>=70?'C':'D'; }
export function formatReportBlocks(n:number|null) {
  if(n===null)return '—';
  return [[Math.floor(n/80),'juz'],[Math.floor(n%80/8),'lembar'],[n%8,'blok']].filter(([v])=>v!==0).map(([v,u])=>v+' '+u).join(' ')||'0 blok';
}
const monthLabel=(m:string)=>new Intl.DateTimeFormat('id-ID',{month:'short',timeZone:'UTC'}).format(new Date(m+'-01T00:00:00Z'));
function dateLabel(date:string) {
  if(!date)return '';
  const value=new Date(date+'T00:00:00Z');
  return Number.isNaN(value.getTime())?'':new Intl.DateTimeFormat('id-ID',{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'}).format(value);
}

const CSS = `
@page{size:210mm 330mm;margin:10mm}
*{box-sizing:border-box}
html,body{margin:0;padding:0;background:#fff;color:#14201e;font-family:Arial,Helvetica,sans-serif;font-size:10.2pt;line-height:1.24}
.sheet{width:190mm;max-width:100%;margin:0 auto;padding:0}
h1{font-size:17pt;margin:0 0 2mm;text-align:center;letter-spacing:.03em;color:#153f32}
.school{text-align:center;font-size:10.5pt;font-weight:700;margin-bottom:3mm}
.rule{border-top:2px solid #1e5945;margin-bottom:3mm}
.meta{display:grid;grid-template-columns:1.6fr 1fr;gap:1mm 5mm;margin-bottom:2.5mm;font-size:9.8pt}
.meta div{display:grid;grid-template-columns:29mm 1fr;gap:1mm;align-items:start}
.meta b{font-weight:600}
h2{font-size:10.4pt;margin:3mm 0 1.2mm;padding:1mm 1.5mm;background:#dcebe2;border-left:3px solid #285f49;break-after:avoid}
h3{font-size:10pt;margin:2mm 0 1mm}
table{width:100%;border-collapse:collapse;font-size:9.25pt;table-layout:fixed}
th,td{border:1px solid #82948b;padding:1.05mm 1.4mm;vertical-align:middle;overflow-wrap:anywhere}
th{font-weight:700;background:#eef4ef;text-align:center}
td{text-align:center}
tr{break-inside:avoid}
.left{text-align:left}
.juz-grid td,.juz-grid th{padding:.85mm 1.1mm}
.juz-grid .split{border-left:2px solid #527264}
.total{font-weight:700;background:#eef4ef}
.twocol{display:grid;grid-template-columns:1.05fr .95fr;gap:3mm;align-items:start}
.summary td:first-child{text-align:left;width:74%}
.note{border:1px solid #82948b;padding:2mm;min-height:18mm;white-space:pre-wrap;overflow-wrap:anywhere}
.note-label{font-weight:bold;margin:0 0 1mm}
.final{margin-top:1.5mm;padding:2mm;border:1px solid #477b60;background:#e6f0e7;display:flex;align-items:center;justify-content:space-between;font-weight:700}
.final strong{font-size:12pt}
.signatures{display:grid;grid-template-columns:repeat(3,1fr);gap:4mm;text-align:center;margin-top:2mm;break-inside:avoid}
.signatures div{display:flex;flex-direction:column;min-height:20mm;gap:12mm;justify-content:space-between}
.signatures b{font-weight:600;overflow-wrap:anywhere}
.signature-date{text-align:right;font-size:9.4pt;margin:3mm 0 1mm;overflow-wrap:anywhere}
.legend{font-size:8pt;color:#47564d;margin:1mm 0}
@media screen{body{background:#e8eae9;padding:10mm 6mm}.sheet{background:#fff;box-shadow:0 1px 7px #bfc5c1;width:210mm;max-width:100%;padding:8mm 10mm}}
@media print{html,body{background:#fff} .sheet{width:100%;max-width:none;margin:0;padding:0;box-shadow:none} *{-webkit-print-color-adjust:exact;print-color-adjust:exact}}
`;

export function reportHtml(report:Report,settings:PrintSettings) {
  const s=report.snapshot;
  const level=s.totalBlocks===null?'—':String(Math.min(6,Math.max(1,Math.ceil(s.totalBlocks/400))));
  const juzById=new Map(s.juzSummaries.map(j=>[j.juz,j]));
  const juzRows=Array.from({length:10},(_,i)=>'<tr>'+[i+1,i+11,i+21].map((j,index)=>{
    const score=juzById.get(j)?.average;
    return '<td'+(index?' class="split"':'')+'>'+j+'</td><td>'+num(score)+'</td><td>'+juzPredicate(score)+'</td>';
  }).join('')+'</tr>').join('');
  const head='<th class="left" style="width:26%">Bulan</th>'+s.monthly.map(m=>'<th>'+esc(monthLabel(m.month))+'</th>').join('')+'<th>Total</th>';
  const row=(label:string,values:(number|null)[],total:number|null,percent=false)=>'<tr><td class="left">'+esc(label)+'</td>'+values.map(v=>'<td>'+(percent?pct(v):num(v))+'</td>').join('')+'<td class="total">'+(percent?pct(total):num(total))+'</td></tr>';
  const t=s.totals;
  const achievement=row('Target (blok)',s.monthly.map(m=>m.target),t.target)+row('Realisasi (blok)',s.monthly.map(m=>m.achieved),t.achieved)+row('Persentase',s.monthly.map(m=>m.achievement),t.achievement,true);
  const attendance=row('Target kehadiran',s.monthly.map(m=>m.present===null||m.absent===null?null:m.present+m.absent),t.present+t.absent)+row('Jumlah kehadiran',s.monthly.map(m=>m.present),t.present)+row('Persentase',s.monthly.map(m=>m.attendance),t.effort,true);
  const values:[string,number|null][]=[
    ['Capaian hafalan',t.achievement],['Usaha dan ikhtiar',t.effort],['Kelancaran',s.fluency],['Tajwid',s.manual.tajwid],['Akhlak terhadap guru',s.manual.akhlak],['Adab bermajlis',s.manual.adab],['Keseriusan',s.manual.seriousness],
  ];
  const gradeRows=values.map(([name,value])=>'<tr><td class="left">'+esc(name)+'</td><td>'+num(value)+'</td></tr>').join('');
  const identity=(label:string,value:string)=>'<div><b>'+esc(label)+'</b><span>: '+esc(value)+'</span></div>';
  const groupHead=(split:boolean)=>'<th'+(split?' class="split"':'')+'>Juz</th><th>Nilai</th><th>Predikat</th>';
  const dateLine=[settings.place.trim(),dateLabel(settings.date)].filter(Boolean).join(', ');
  return `<!doctype html><html lang="id"><head><meta charset="utf-8"><title>Rapor Tahfizh - ${esc(s.student.name)}</title><style>${CSS}</style></head>
<body><main class="sheet">
<h1>RAPOR TAHFIZH SANTRI</h1><div class="school">${esc(settings.schoolName||report.schoolName)}</div><div class="rule"></div>
<div class="meta">
${identity('Nama santri',s.student.name)}${identity('Tingkat Tahfizh',level)}
${identity('NIS / NISN',[s.student.nis,s.student.nisn].filter(Boolean).join(' / ')||'—')}${identity('Semester',s.term.name)}
${identity('Halaqah',s.halaqah.name)}${identity('Tahun pelajaran',s.term.year)}
${identity('Jumlah hafalan',formatReportBlocks(s.totalBlocks))}${identity('Musyrif',s.halaqah.musyrif.name)}
</div>
<h2>I. NILAI UJIAN SEMESTER</h2>
<table class="juz-grid"><thead><tr>${groupHead(false)+groupHead(true)+groupHead(true)}</tr></thead><tbody>${juzRows}</tbody></table>
<div class="legend">— = belum diuji; A ≥ 90, B ≥ 80, C ≥ 70, D &lt; 70. Kelancaran dihitung dari ${num(s.testedPages)} halaman yang diuji.</div>
<h2>II. PERKEMBANGAN SANTRI</h2>
<h3>A. Capaian hafalan baru</h3><table><thead><tr>${head}</tr></thead><tbody>${achievement}</tbody></table>
<h3>B. Kehadiran halaqah</h3><table><thead><tr>${head}</tr></thead><tbody>${attendance}</tbody></table>
<h2>III. NILAI AKHIR DAN CATATAN</h2>
<div class="twocol">
<div><table class="summary"><thead><tr><th>Komponen penilaian</th><th>Nilai</th></tr></thead><tbody>${gradeRows}</tbody></table>
<div class="final"><span>${esc(s.result.grade)}</span><strong>${num(s.result.score)}</strong></div></div>
<div><table><tbody><tr><td class="left">Tidak hadir (sesi)</td><td>${num(t.absent)}</td></tr></tbody></table><p class="note-label" style="margin-top:2mm">Catatan musyrif</p><div class="note">${esc(s.note||'—')}</div></div>
</div>
<div class="signature-date">${esc(dateLine)}</div>
<div class="signatures"><div><span>Orang tua / wali santri</span><b>(________________)</b></div><div><span>Musyrif Tahfizh</span><b>(${esc(s.halaqah.musyrif.name)})</b></div><div><span>Mas'ul Tahfizh</span><b>(${esc(settings.coordinator.trim()||'________________')})</b></div></div>
</main></body></html>`;
}
