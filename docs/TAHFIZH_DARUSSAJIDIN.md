# Tahfizh Darussajidin — tahap 1 (rancangan kode pengujian)

Modifikasi 25 Desember 2026, berdasarkan SIMSchool v0.1.0-beta.12.
Kode asli dan perubahan tetap tunduk pada AGPL-3.0-only. Pertahankan LICENSE
dan sediakan corresponding source versi yang benar saat digunakan melalui jaringan.

## Sudah ditambahkan
- Modul Tahfizh dengan menu Setoran harian; izin baca, catat, batalkan.
- Tahsin: jilid Ummi dan halaman awal–akhir.
- Ziyadah: halaman dan blok awal–akhir. Empat blok setiap halaman.
- Murojaah Baid: halaman awal–akhir.
- Murojaah Qarib: nama surah dan ayat awal–akhir; satu surah per catatan.
- Jayyid (ج) = mengulang; Mumtaz (مز) = lulus.
- Percobaan diulang tetap tersimpan, rentang Ziyadah Mumtaz tidak boleh
  bertumpang-tindih untuk santri yang sama. Pembatalan beralasan dan diaudit.
- Pemisahan sekolah dan scope kelas dengan guard yang sudah ada.
- Admin mendapat seluruh permission; Kepala sekolah hanya baca secara bawaan.
  Role musyrif dan pembatasan per halaqah belum dibuat.
- Migrasi menambah tabel dan enum baru, tidak menghapus tabel/kolom lama.

## Belum termasuk
Target bulanan, hafalan awal, dashboard/rekap, tasmi' dan portal wali.
Jumlah ayat belum diverifikasi per surah; nama surah masih input teks.
Satuan halaman dan blok harus memakai edisi mushaf yang konsisten.
Tahap ini belum siap produksi.

## Verifikasi
Patch diperiksa terhadap source beta.12 asli. Perubahan tidak dijalankan di server.
Ada unit test dan E2E test untuk alur, validasi, duplikasi, pembatalan dan isolasi.
Build TypeScript, lint, Prisma migration serta test database belum terverifikasi
karena dependency proyek tidak tersedia di lingkungan offline. Jalankan di
lingkungan staging terpisah. Jangan jalankan test E2E terhadap database sekolah.

Sebelum menerapkan: periksa branch dan git apply --check pada staging. Jangan
gunakan patch langsung pada /opt/simschool (produksi). Jangan menggunakan
perintah simschool update untuk deploy fork ini karena bisa menimpa versi kustom.

## Tahap 2 — master kelompok halaqah
Menu Tahfizh → Kelompok halaqah. Nama kelompok bebas, satu musyrif utama
dari data guru aktif, satu kelompok aktif per santri. Satu guru boleh
membina lebih dari satu kelompok. Penempatan dan perubahan diaudit.
Untuk memindah santri, keluarkan dari kelompok lama, lalu tambahkan ke
kelompok baru. Kelompok kosong bisa dinonaktifkan; tidak ada penghapusan
kelompok di UI. Izin baca dan kelola tingkat sekolah ditambahkan, dengan
admin dapat mengelola dan kepala sekolah dapat membaca secara bawaan.
Penugasan musyrif tidak otomatis memberikan akun atau hak akses; pembatasan
pencatatan per halaqah, histori penempatan terstruktur dan target per periode
belum dibuat. Formulir setoran tahap 1 tidak berubah.

Migrasi hanya menambah tabel tahfizh_halaqahs dan tahfizh_memberships,
beserta indeks dan foreign key. Data kelompok masih kosong setelah migrasi.
Uji create/edit, konflik anggota, pemindahan, nonaktif, dan pemisahan sekolah
ada pada tahfizh-halaqahs.e2e-spec.ts; jalankan hanya pada database tes kosong,
bukan database staging yang berisi data santri. Periksa build dan migrasi di
Instabox terlebih dahulu, dengan backup database sebelum menjalankan image baru.

## Tahap 3 — Rekapitulasi Tahfizh
Menu Setoran harian diganti Rekapitulasi Tahfizh. Data setoran lama dan
endpoint lama dipertahankan agar tidak ada data hilang, tetapi tidak
dipakai dalam total rekap baru (hindari menghitung ganda).
Rekap jumlah sesi hadir/tidak hadir, jumlah setoran Baid, Qarib, Ziyadah,
dan blok hafalan baru yang sudah lulus diinput langsung satu kali per pekan.
Tidak ada kolom nilai Jayyid/Mumtaz. Semua angka harus diisi, termasuk 0
bila memang tidak ada. Rekap kosong bukan ketidakhadiran.
Kalender pekan Senin–Minggu dipotong pada pergantian bulan, tanggal
tertera pada filter. Capaian bulanan dan total dihitung sampai pekan yang
dipilih; tidak ada persentase ketika denominator 0 atau rekap belum ada.
Hafalan awal sebelum bulan pertama rekap dimasukkan satu kali per santri;
bulan awal tidak digeser otomatis. Target terpisah per bulan per santri.
1 juz = 80 blok; 1 lembar = 8 blok; 1 halaman = 4 blok. Total hafalan
maksimum 2400 blok (30 juz). Target 0 berarti tidak ada target. Persentase
capaian boleh lebih dari 100%, belum dikonversi menjadi nilai rapor.
Rekap yang sudah tersimpan tetap pada halaqah pencatat saat santri pindah;
santri hanya punya satu rekap per periode. Data historis yang belum dicatat
tidak direkonstruksi dari penempatan saat ini. Admin/izin sekolah mengelola;
role musyrif terbatas belum diaktifkan. Audit mencatat setiap perubahan.
Migrasi menambah tiga tabel; tidak menghapus data. Build/typecheck dan
migrasi harus diverifikasi di Instabox. Test E2E hanya untuk database tes,
bukan staging atau produksi.

## Tahap 4 — Penyederhanaan input blok
Hafalan awal, target bulanan, dan capaian pekanan menggunakan satu input
angka blok. Konversi otomatis menggunakan 80 blok/juz dan 8 blok/lembar,
dengan sisa 0–7 blok. Contoh 175 blok = 2 juz 1 lembar 7 blok.
Tombol Isi rekap tidak lagi terkunci saat target/hafalan awal kosong.
Form rekap meminta isian yang belum ada dan menyimpan pengaturan serta
rekap secara atomik. Target yang sudah ada tidak diubah oleh form rekap;
gunakan Atur target untuk koreksi. Tidak ada migrasi schema tambahan.

## Tahap 5 — Tombol aksi rekap
Tombol Isi/Ubah rekap selalu tampil di sebelah nama santri pada kedua tabel.
Jika tidak dapat digunakan, alasan ditampilkan (izin, pekan mendatang,
bulan sebelum hafalan awal, dll.). Pemeriksaan bulan awal menggunakan bulan
kalender, bukan jam dalam timestamp; rekap yang telah tersimpan tetap bisa
dikoreksi di halaqah asal. Penyimpanan menyegarkan daftar tanpa memuat ulang
pilihan pekan/bulan/halaqah. Pengamanan akses server tetap berlaku.
Tidak ada perubahan schema. Uji regresi E2E ditambahkan; jalankan di DB tes.

## Tahap 7 — Ujian Tahfizh
Filter horizontal halaqah/musyrif, santri aktif dari halaqah terpilih,
dan juz 1–30. Menggunakan konvensi Darussajidin 20 halaman per juz:
juz 1 halaman 2–21, juz 2 halaman 22–41, juz 30 halaman 582–601.
Nilai bilangan bulat 0–100. Kosong berarti belum diuji; nilai 0 valid.
Rata-rata juz dan kumulatif adalah jumlah nilai dibagi jumlah halaman yang
telah diujikan (bukan rata-rata dari 30 rata-rata juz); tanpa nilai tampil
tanda —. Pratinjau langsung diperbarui saat input. Rekap 30 juz menampilkan
nilai tersimpan; koreksi nilai tidak memperbanyak jumlah halaman.
Satu nilai aktif per santri/halaman, tetap mengikuti santri bila pindah
halaqah. Tidak ada riwayat percobaan ujian terpisah, tetapi audit menyimpan
perubahan. Nilai tersimpan dapat dikoreksi, tidak dihapus lewat formulir.
Admin berhak mengelola; kepala sekolah dapat melihat; role khusus harus
diberi izin tingkat sekolah. Pembatasan musyrif per halaqah belum dibuat.
Penyimpanan memeriksa perubahan bersamaan dan mencatat audit. Migrasi
menambah satu tabel tanpa menghapus rekap dan data sebelumnya.
Uji E2E hanya pada database tes; jangan jalankan pada staging/produksi.

## Tahap 8 — Rekap nilai semester
Pilih tahun ajaran, semester dari master Akademik, halaqah, dan santri aktif.
Rekap pekanan dijumlahkan per bulan kalender yang tercakup semester.
Capaian = total realisasi/total target × 100; dapat melebihi 100.
Usaha dan ikhtiar = total hadir/(hadir+tidak hadir) × 100.
Bulan tanpa data tidak dianggap nol; target positif tanpa rekap atau
realisasi tanpa target harus dilengkapi sebelum menyimpan nilai akhir.
Kelancaran = rata-rata kumulatif halaman yang telah diuji pada saat simpan
(belum ada riwayat ujian tersendiri per semester).
Tajwid, akhlak terhadap guru, adab bermajlis, dan keseriusan 0–100 diinput
manual. Tingkat Tahfizh dan catatan musyrif opsional. Ketujuh nilai berbobot
sama; predikat memakai ambang pada Excel (lebih dari 89 = MUMTAZ, >79 =
JAYYID JIDDAN, >69 = JAYYID, >59 = MAQBUL, >49 = DHOIF, sisanya MARDUD).
Simpan snapshot per santri/semester, termasuk data bulanan dan nilai
juz; perubahan rekap/ujian tidak mengubah snapshot otomatis. Perbarui nilai
secara eksplisit untuk koreksi. Snapshot ini belum merupakan dokumen rapor
cetak. Saat ini pilihan santri mengikuti halaqah aktif; nilai tersimpan
untuk santri pindah tetap tersimpan di database, belum ada arsip santri
nonaktif. Pembagian sakit/izin/alfa belum ditambahkan.
Gunakan semester dengan bulan kalender yang tidak tumpang tindih.
Migrasi menambah satu tabel, tanpa menghapus isi modul lain.

## Tahap 9 — Tingkat Tahfizh otomatis
Tingkat dihitung dari total hafalan yang sudah dicatat, bukan nilai ujian.
0–400 blok tingkat 1; 401–800 tingkat 2; 801–1200 tingkat 3;
1201–1600 tingkat 4; 1601–2000 tingkat 5; 2001–2400 tingkat 6.
Hafalan tidak tercatat berarti tingkat belum diketahui (—).
Snapshot semester baru menyimpan tingkat otomatis. Tampilan snapshot lama
menghitung tingkat dari total blok yang tersimpan, bukan isian manual lama.
Tidak ada migrasi basis data tambahan.

## Tahap 10 — Rapor Tahfizh
Menu Rapor Tahfizh menampilkan arsip nilai semester yang telah disimpan,
bukan perhitungan ulang dari data terkini. Pilih tahun pelajaran, semester,
halaqah pada saat simpan (atau semua), dan santri. Arsip tetap dapat dibuka
sesudah santri pindah atau keluar halaqah. Endpoint dibatasi izin baca
tingkat sekolah dan schoolId; data sekolah lain tidak dapat diakses.
Tampilan cetak A4 portrait mengikuti sheet rapot: identitas dan tingkat
otomatis per lima juz; nilai dan predikat 30 juz (A >=90, B >=80, C >=70,
D <70, kosong tetap —); capaian dan kehadiran per bulan serta total semester;
ketujuh nilai, nilai akhir, predikat, catatan, jumlah sesi tidak hadir dan
tiga tanda tangan. Sakit/izin/alfa belum tersedia karena belum dicatat.
Nama lembaga, tempat, tanggal dan nama Mas'ul dapat disesuaikan saat
mencetak; tidak mengubah snapshot dan belum tersimpan sebagai pengaturan
global. Nilai musyrif dan identitas santri berasal dari snapshot. Nama
lembaga awal diambil dari nama sekolah saat cetak. Pratinjau dan cetak
menggunakan HTML yang sama, dengan teks di-escape.
Tidak ada migrasi database tambahan. Lakukan uji cetak A4 di browser;
catatan panjang bisa membuat rapor menjadi lebih dari satu halaman.
