# Perizinan Santri — tahap 1 (Beta 23 + Tahfizh V13)
Diadaptasi dari modul permits Cipansor IMS, Copyright 2025–2026 Yayasan Pesantren Cipansor, Apache-2.0. Lihat third-party/cipansor/LICENSE dan NOTICE. Kode offCampusOf dan permitCode diadaptasi dari permits.service.ts; model, tipe izin, status, penolakan, overlap dan alur gerbang menjadi rujukan. Implementasi NestJS dan React Router serta tenant scope, permission, dan audit disesuaikan untuk SIM Darussajidin. Tidak menyalin logo, identitas atau data Cipansor.

## Pengujian di Instabox
1. Aktifkan Perizinan Santri pada Pengaturan sistem → Modul. Admin sekolah memperoleh izin baru saat sync-catalog berjalan.
2. Login ulang bila menu belum terlihat. Role khusus dapat diberikan izin Lihat, Ajukan, Setujui/Tolak, serta Gerbang sesuai kebutuhan, dengan cakupan sekolah atau kelas. Pengaturan role Musyrif/Koordinator dan routing otomatis durasi izin menyusul.
3. Ajukan izin pulang atau keluar dari admin; ajukan izin sakit/tidak keluar juga. Izin di luar pondok memerlukan tujuan. Maksimal 60 hari; tanggal berakhir harus lebih besar dari tanggal mulai; jadwal tidak boleh tumpang tindih.
4. Uji persetujuan dan penolakan dengan alasan. Uji kode di Pos Gerbang; keluar hanya sah dalam rentang waktu aktif setelah disetujui; kembali hanya jika sudah keluar. Izin di dalam pondok dapat diselesaikan tanpa gerbang.
5. Uji dua pengajuan beririsan, kode tidak ada, keluar sebelum waktunya, kembali sebelum keluar, dan transaksi ganda.
6. Uji status terlambat (keberangkatan dicatat saat masih berlaku, kemudian waktu batas lewat). Jam ditampilkan WIB.
7. Uji akun santri/wali portal: hanya santri terkait sesi yang bisa melihat atau mengajukan. Portal SIMSchool berbagi akun siswa dan wali; pengajuan portal tidak mengklaim bahwa pengaju adalah wali terverifikasi.
8. Uji kelas/tenant lain serta role yang hanya baca agar tidak dapat mengubah izin. Data Tahfizh lama tidak diubah.
9. Cek audit log. Periksa izin baru di menu setelah migrasi dan sync-catalog. Tidak otomatis menerbitkan versi produksi.

## Batasan tahap 1
- Persetujuan berdasarkan permission yang diberikan admin, bukan aturan otomatis koordinator/musyrif Cipansor. Hak akses tidak otomatis diberikan ke guru.
- Pos gerbang menggunakan kode teks (bisa diketik / dipindai oleh perangkat yang berfungsi sebagai keyboard), bukan kamera QR.
- Notifikasi eksternal, lampiran surat dokter, cetak surat, pengeditan izin pending, pembatalan mandiri oleh akun portal, pengaturan bertingkat dan integrasi absensi belum diimplementasikan. Status izin dapat dilihat dari portal. Tidak menimpa data absensi/halaqah. Belum memetakan mukim/nonmukim, sehingga admin memilih santri dari daftar siswa aktif.
- Riwayat & rekap tahap 1 berupa daftar terfilter dan jumlah pada dashboard, bukan laporan per periode atau Excel.
