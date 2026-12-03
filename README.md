# PERSONAL PORTFOLIO WEBSITE
## Development Guide & Project Requirements

## 1. Project Overview

Membangun website portofolio pribadi untuk keperluan pendaftaran program magang, dengan fokus utama pada posisi **Frontend Developer Intern**.

Website ini digunakan untuk memperkenalkan profil, menampilkan kemampuan teknis, mendokumentasikan project, serta menyediakan CV digital yang dapat dilihat dan diunduh oleh recruiter.

Website juga memiliki halaman Admin Dashboard khusus untuk mengelola dan memperbarui informasi CV tanpa harus mengubah source code secara manual.

## 2. Main Objectives

- Membuat portofolio yang profesional dan mudah digunakan.
- Menampilkan kemampuan serta perkembangan dalam bidang Frontend Development.
- Menampilkan project kuliah dan project pribadi.
- Menyediakan CV digital yang selalu bisa diperbarui.
- Memberikan pengalaman navigasi yang nyaman bagi recruiter.
- Membuat website yang responsif di desktop maupun mobile.

## 3. Target Audience

- Recruiter dan HRD perusahaan.
- Perusahaan yang membuka program magang.
- Tim IT dan software development.
- Calon rekan kerja atau kolaborator.

## 4. Design Direction

Gunakan konsep **Modern Minimalist Dark**.

Website harus terlihat profesional, modern, bersih, dan tidak terlalu banyak dekorasi.

### Design Guidelines

- Background utama menggunakan warna dark navy atau charcoal.
- Gunakan biru elektrik sebagai warna aksen.
- Typography modern dan mudah dibaca.
- Gunakan whitespace yang cukup.
- Animasi sederhana dan tidak berlebihan.
- Hover effect yang halus.
- Layout responsif.
- Hindari desain yang terlihat seperti template portofolio generik.

### Recommended Color Palette

| Element | Color |
|---|---|
| Background | #0B0E14 |
| Secondary Background | #111722 |
| Primary Text | #EDF2FA |
| Secondary Text | #9AA7BA |
| Accent Blue | #5B9CFF |
| Border | #263143 |

### Typography

- Heading: Space Grotesk
- Body: DM Sans

## 5. Technology Stack

Gunakan teknologi berikut:

### Frontend
- HTML5
- CSS3
- JavaScript

### Backend & Database
- Supabase Authentication
- Supabase Database

### Deployment
- GitHub untuk version control.
- Vercel untuk hosting website.

Gunakan vanilla HTML, CSS, dan JavaScript terlebih dahulu. Jangan menggunakan framework tambahan jika tidak benar-benar diperlukan.

## 6. Website Structure

Website utama terdiri dari beberapa section berikut.

### A. Home / Hero

Halaman pertama yang dilihat pengunjung.

Konten:
- Nama lengkap.
- Profesi atau bidang yang diminati.
- Deskripsi singkat.
- Tombol View Projects.
- Tombol View CV.
- Informasi ketersediaan magang.

Contoh headline:

"Building simple interfaces into meaningful digital experiences."

### B. About Me

Menampilkan informasi pribadi dan latar belakang pendidikan.

Konten:
- Perkenalan singkat.
- Status sebagai mahasiswa Informatika.
- Universitas dan program studi.
- Ketertarikan pada Frontend Development.
- Tujuan mengikuti program magang.

Gunakan bahasa Indonesia yang natural dan tidak terlalu formal.

### C. Skills

Menampilkan kemampuan berdasarkan kategori.

Frontend:
- HTML
- CSS
- JavaScript

Backend & Database:
- PHP
- MySQL

Tools:
- Visual Studio Code
- Git
- GitHub

Tampilkan kemampuan sesuai tingkat penguasaan sebenarnya. Jangan memberikan persentase skill yang dibuat-buat.

### D. Projects

Menampilkan project dalam bentuk card dengan tampilan yang konsisten.

Setiap project harus memiliki:
- Nama project.
- Gambar atau screenshot.
- Deskripsi.
- Teknologi yang digunakan.
- Fitur utama.
- Link GitHub.
- Link Live Demo jika tersedia.

Project utama yang direncanakan:

**1. Personal Finance Tracker**

Aplikasi untuk mengelola pemasukan dan pengeluaran pribadi.

Fitur:
- Menambahkan pemasukan.
- Menambahkan pengeluaran.
- Memilih sumber dana seperti DANA atau rekening bank.
- Menentukan kategori transaksi.
- Mencatat pembayaran utang.
- Melihat riwayat transaksi.
- Menampilkan ringkasan keuangan.

Catatan penting: Aplikasi ini menggunakan input transaksi manual dan belum terhubung langsung dengan bank maupun e-wallet.

**2. Project Perkuliahan**

Tambahkan project yang pernah dibuat selama perkuliahan, terutama project yang menunjukkan kemampuan membuat antarmuka web.

Jangan membuat project fiktif. Data dan screenshot harus berasal dari project yang benar-benar tersedia.

### E. CV / Curriculum Vitae

Buat halaman khusus untuk menampilkan CV digital.

Fitur:
- Preview CV langsung di website.
- Download CV dalam format PDF.
- Tampilan dokumen profesional.
- Format yang mudah dibaca recruiter.
- Informasi CV diambil dari database agar selalu mengikuti data terbaru.

Bagian CV:
- Personal Information.
- Profile Summary.
- Education.
- Skills.
- Projects.
- Experience.
- Contact Information.

### F. Contact

Menampilkan:
- Email.
- GitHub.
- LinkedIn.
- Informasi kontak profesional lainnya.

Gunakan link yang bisa langsung diakses pengunjung.

## 7. Admin Dashboard

Buat halaman admin terpisah yang tidak ditampilkan sebagai bagian dari navigasi utama.

URL:
- `/admin/login`
- `/admin/dashboard`

### A. Admin Login

Fitur:
- Login menggunakan email dan password.
- Autentikasi menggunakan Supabase Auth.
- Validasi login.
- Redirect ke dashboard setelah berhasil login.
- Proteksi halaman dashboard dari pengunjung yang belum login.
- Logout.

Tidak perlu menyediakan registrasi admin publik.

### B. Admin Dashboard

Buat dashboard dengan sidebar atau navigasi yang sederhana.

Fitur pengelolaan:

**Profile Management**
- Mengubah nama.
- Mengubah headline.
- Mengubah deskripsi profil.
- Mengubah informasi kontak.
- Mengubah lokasi.

**Education Management**
- Menambahkan pendidikan.
- Mengubah informasi pendidikan.
- Menghapus data pendidikan.

**Skills Management**
- Menambahkan skill.
- Mengubah kategori skill.
- Menghapus skill.

**Projects Management**
- Menambahkan project.
- Mengubah nama dan deskripsi project.
- Mengubah teknologi yang digunakan.
- Mengubah link GitHub dan demo.
- Mengunggah atau mengganti screenshot project.
- Menghapus project.

**Experience Management**
- Menambahkan pengalaman.
- Mengubah informasi pengalaman.
- Menghapus pengalaman.

**CV Management**
- Melihat preview CV.
- Memperbarui informasi CV.
- Menghasilkan CV PDF.
- Mengunduh CV terbaru.

Semua perubahan yang disimpan harus otomatis diperbarui pada halaman publik.

### C. Admin Security

- Gunakan Supabase Authentication.
- Gunakan Row Level Security (RLS).
- Pengunjung hanya dapat membaca data publik.
- Hanya admin yang dapat menambah, mengubah, atau menghapus data.
- Jangan menyimpan password secara langsung di source code.
- Jangan pernah menempatkan Supabase Service Role Key di frontend.

## 8. Database Structure

Gunakan Supabase Database.

Rancang tabel berikut:

| Table | Description |
|---|---|
| profiles | Informasi profil pribadi |
| education | Riwayat pendidikan |
| skills | Daftar kemampuan |
| projects | Informasi project |
| experiences | Pengalaman dan aktivitas |
| admins | Identitas pengguna yang memiliki hak admin |

Gunakan relasi dan tipe data yang sesuai.

Semua tabel harus memiliki kebijakan RLS yang sesuai dengan kebutuhan akses publik dan admin.

## 9. CV PDF System

Sistem CV harus memiliki dua fungsi utama:

1. Preview CV langsung di website.
2. Download CV dalam format PDF.

Gunakan layout CV yang profesional dengan ukuran kertas A4.

Untuk implementasi awal, gunakan CSS Print dan fitur `window.print()` dengan pilihan Save as PDF.

Pastikan:
- Layout PDF tidak terpotong.
- Warna dan typography tetap konsisten.
- Informasi mudah dibaca.
- Tampilan cetak tidak menampilkan tombol navigasi website.

## 10. Responsive Design

Website harus mendukung:

- Desktop.
- Laptop.
- Tablet.
- Smartphone.

Pastikan navbar, project cards, dashboard, dan CV dapat menyesuaikan ukuran layar.

Prioritaskan pengalaman pengguna daripada sekadar mengecilkan elemen website.

## 11. Project Folder Structure

Gunakan struktur folder yang terorganisasi.

```text
portfolio/
│
├── index.html
├── about.html
├── projects.html
├── cv.html
├── contact.html
│
├── admin/
│   ├── login.html
│   └── dashboard.html
│
├── assets/
│   ├── images/
│   │   ├── profile/
│   │   └── projects/
│   ├── icons/
│   └── cv/
│
├── css/
│   ├── style.css
│   ├── responsive.css
│   └── admin.css
│
├── js/
│   ├── main.js
│   ├── auth.js
│   ├── admin.js
│   ├── cv.js
│   └── supabase.js
│
├── supabase/
│   └── schema.sql
│
└── README.md
```

Struktur boleh disesuaikan selama tetap rapi dan mudah dikembangkan.

## 12. Development Timeline

Target pengerjaan: 1–3 hari.

**Day 1 – Frontend Development**
- Membuat struktur website.
- Membuat navbar dan hero.
- Membuat About Me.
- Membuat Skills.
- Membuat Projects.
- Membuat Contact.
- Mengatur responsive design.

**Day 2 – Admin & Database**
- Membuat project Supabase.
- Membuat struktur database.
- Mengimplementasikan autentikasi admin.
- Membuat Admin Dashboard.
- Membuat fitur pengelolaan CV dan project.

**Day 3 – Finalization**
- Membuat CV preview.
- Mengimplementasikan download PDF.
- Melakukan pengujian.
- Memperbaiki bug.
- Menghubungkan repository ke Vercel.
- Melakukan deployment.

## 13. Important Development Rules

1. Jangan membuat desain website secara generik.
2. Prioritaskan tampilan yang profesional dan nyaman digunakan.
3. Jangan menggunakan animasi secara berlebihan.
4. Jangan membuat informasi profil atau pengalaman palsu.
5. Gunakan komponen dan kode yang mudah dipahami serta dipelihara.
6. Pastikan semua tombol dan navigasi benar-benar berfungsi.
7. Jangan membuat halaman admin tanpa sistem keamanan.
8. Pastikan perubahan data admin tersimpan ke database.
9. Pastikan CV publik menampilkan data terbaru.
10. Jangan mengklaim project memiliki fitur yang sebenarnya belum tersedia.

## 14. Final Expected Result

Hasil akhir yang diharapkan adalah website portofolio profesional yang memiliki:

- Public Portfolio Website.
- Responsive Design.
- Project Showcase.
- CV Preview.
- CV PDF Download.
- Admin Login.
- Admin Dashboard.
- Dynamic CV Management.
- Supabase Database Integration.
- Secure Admin Authentication.
- Vercel Deployment.

Website harus dapat digunakan sebagai media profesional untuk memperkenalkan kemampuan dan project dalam proses pendaftaran magang sebagai Frontend Developer Intern.

**Project Status:** Planned Development

**Deployment Platform:** Vercel

**Primary Role:** Frontend Developer Intern