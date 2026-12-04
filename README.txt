WORKSPACE SIHALAL P3H - PAKET PEMBARUAN
======================================

Isi paket:
- index.html   : Workspace hasil pembaruan UI dan tautan Cari RPU/RPA.
- netlify.toml : Konfigurasi Netlify dari file yang diberikan pengguna; dipertahankan tanpa perubahan.

Pemasangan:
1. Backup file index.html lama.
2. Ganti index.html lama dengan index.html dari paket ini.
3. Pertahankan konfigurasi netlify.toml dan file Netlify Edge Function gate yang sudah digunakan proyek.
4. Deploy ulang sesuai alur hosting yang saat ini dipakai.

Catatan:
- Semua prompt bawaan dipertahankan identik.
- Tautan Cari RPU/RPA membuka https://cari-rpu-rpa.netlify.app/ di tab baru.
- Penyimpanan draf, database, Google Sheets API, impor/ekspor, dan alur PPH tetap memakai kode/fungsi asal.
- Untuk pengujian browser otomatis, akses clipboard dibatasi sehingga fitur salin menampilkan fallback Ctrl+C/Cmd+C/menu Salin. Ini bukan kegagalan fungsi aplikasi.
- Permintaan eksternal ke Google Fonts dan Google Apps Script diblokir oleh lingkungan QA saat pengujian; koneksi layanan produksi tidak diuji dari lingkungan ini.
- netlify.toml mengarahkan seluruh path ke Edge Function bernama "gate". Pastikan file Edge Function tersebut tetap tersedia pada proyek Netlify Anda.
