# Portal Aplikasi 734 — KPP Pratama Batulicin

Dashboard portal aplikasi internal berbasis **TypeScript** (React + Vite + Node.js HTTP server tanpa database tambahan) untuk mengelola daftar menu aplikasi kantor KPP Pratama Batulicin.

Daftar aplikasi bawaan:
1. **SIPPAT** — `http://10.29.4.101:8000/`
2. **MPN-Info NG** — `http://10.29.4.101:8080/`

## Fitur Utama

- **Editable langsung dari browser**: klik **Mode Edit** untuk menambah, mengedit, duplikat, menyembunyikan, menghapus, dan mengubah urutan menu (drag & drop atau tombol panah).
- **Penyimpanan terpusat di server**: semua perubahan tersimpan otomatis di `data/portal-config.json` sehingga langsung tampil di seluruh komputer kantor.
- **Status Online/Offline otomatis**: server melakukan pengecekan koneksi lokal ke tiap URL aplikasi (tanpa kendala CORS) beserta waktu respons (`ms`).
- **Autentikasi Pengelola (1 akun)**:
  - Username default: `pkd`
  - Password default: `pkd123` (disimpan sebagai hash `scrypt` di server, dapat diganti di menu **Pengaturan Dashboard**)
  - Pengunjung biasa hanya melihat aplikasi yang aktif. Setelah login, `pkd` bisa menambah/edit/duplikat/sembunyikan/hapus/reorder menu, mengatur elemen apa saja yang tampil (jam, pencarian, filter kategori, status Online/Offline, pengumuman), serta mengunggah **logo aplikasi**, **gambar banner kartu**, **logo portal**, dan **background header** (PNG/JPG/WebP, maks. 2 MB).
- **Backup & Restore JSON** dari menu **Pengaturan Dashboard** (khusus setelah login).
- **Siap offline di LAN**: font `Plus Jakarta Sans` dan `IBM Plex Mono` dibundel lokal.

## Cara Hosting di Server Windows

### Opsi 1: Installer Windows (`.exe`) — Disarankan (Tanpa Perlu Instal Node.js)

1. Unduh **`Portal-Aplikasi-734-Setup-v1.0.0.exe`** dari halaman **Releases** (atau artifact tab **Actions → Build Windows Installer**) di repositori GitHub ini.
2. Jalankan installer sebagai Administrator di komputer server Windows.
3. Installer otomatis:
   - Memasang aplikasi beserta runtime `node.exe` bawaan ke `C:\PortalAplikasi734` (tanpa menghapus folder `data\` saat upgrade).
   - Membuka port `8070` di Windows Firewall (opsional, tercentang default).
   - Mendaftarkan auto-start di Task Scheduler saat Windows menyala (opsional, tercentang default).
4. Akses dari jaringan kantor melalui:
   ```
   http://10.29.4.101:8070/
   ```

Tersedia juga arsip **Portable ZIP** (`Portal-Aplikasi-734-Portable-*-win-x64.zip`) — cukup ekstrak lalu jalankan `start-portal.bat`.

### Opsi 2: Dari Source Code

1. Pastikan **Node.js LTS** (versi 18+) sudah terinstal di komputer server Windows.
2. Salin seluruh folder `734-aplikasi` ke server Windows (misal `C:\apps\734-aplikasi`).
3. Klik dua kali **`setup-windows.bat`** (hanya sekali saat pertama kali instal atau setelah update kode).
4. Buka port `8070` di Windows Firewall (jalankan PowerShell **Run as Administrator**):
   ```powershell
   New-NetFirewallRule -DisplayName "Portal Aplikasi 734 (Port 8070)" -Direction Inbound -Protocol TCP -LocalPort 8070 -Action Allow
   ```
5. Klik dua kali **`start-server.bat`**.
6. Portal dapat diakses dari seluruh jaringan kantor melalui:
   ```
   http://10.29.4.101:8070/
   ```

### Mengganti Port

Edit baris `set PORT=8070` di [start-server.bat](start-server.bat), atau jalankan:
```cmd
set PORT=8090 && node dist-server\index.js
```

### Menjalankan Otomatis Saat Windows Nyala (Opsional)

Gunakan **Task Scheduler** di Windows:
- Trigger: *At startup* (atau *At log on*)
- Action: *Start a program* -> `C:\apps\734-aplikasi\start-server.bat`
- Start in: `C:\apps\734-aplikasi`

## Development Lokal

```bash
npm install
# Terminal 1: API & health check server (port 8070)
npm run build:server && npm start
# Terminal 2: Vite dev server (port 5173, proxy /api ke 8070)
npm run dev
```

## Validasi & Build

```bash
npm run check   # TypeScript check (client + server)
npm run build   # Build frontend (dist/) & backend (dist-server/)
npm start       # Jalankan server produksi
```
