-- ============================================================================
-- PERSONAL PORTFOLIO WEBSITE — SUPABASE DATABASE SCHEMA & RLS POLICIES
-- Sesuai spesifikasi README.md (Bagian 7C & Bagian 8)
--
-- Cara menjalankan:
-- 1. Buka Supabase Dashboard -> SQL Editor -> New Query
-- 2. Paste seluruh isi file ini dan klik Run.
-- 3. Buat akun admin di Authentication -> Users (Add User).
-- 4. Daftarkan UUID user admin tersebut ke tabel public.admins (lihat bagian bawah).
-- ============================================================================

-- Extension untuk UUID
create extension if not exists "pgcrypto";

-- ============================================================================
-- 1. TABEL ADMINS
-- Menyimpan daftar user (dari auth.users) yang memiliki hak akses admin.
-- ============================================================================
create table if not exists public.admins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  created_at timestamptz not null default now()
);

-- ============================================================================
-- 2. HELPER FUNCTION: public.is_admin()
-- Digunakan oleh kebijakan RLS untuk memverifikasi apakah user aktif adalah admin.
-- ============================================================================
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.admins
    where user_id = auth.uid()
  );
$$;

-- Trigger helper untuk memperbarui kolom updated_at secara otomatis
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ============================================================================
-- 3. TABEL PROFILES
-- Menyimpan informasi profil pribadi, bio About, ringkasan CV, dan kontak.
-- Menggunakan singleton id = 1 agar mudah dikelola dari Admin Dashboard.
-- ============================================================================
create table if not exists public.profiles (
  id integer primary key default 1 check (id = 1),
  full_name text not null default '[Nama Lengkap Anda]',
  short_name text not null default '[Nama Panggilan]',
  role text not null default 'Frontend Developer Intern',
  main_interest text not null default '',
  avatar_url text not null default '',
  headline text not null default 'Building simple interfaces into meaningful digital experiences.',
  hero_summary text not null default '',
  availability_status text not null default 'Tersedia untuk Magang — Frontend Developer Intern',
  availability_active boolean not null default true,
  about_intro text not null default '',
  about_interest text not null default '',
  about_goal text not null default '',
  cv_summary text not null default '',
  cv_mode text not null default 'auto',
  cv_pdf_url text not null default '',
  location text not null default '[Kota, Indonesia]',
  email text not null default '[email.anda@example.com]',
  phone text not null default '',
  github_url text not null default '',
  github_label text not null default '',
  linkedin_url text not null default '',
  linkedin_label text not null default '',
  website_url text not null default '',
  university text not null default '[Nama Universitas]',
  major text not null default 'Informatika',
  semester_info text not null default '[Semester Saat Ini]',
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

-- ============================================================================
-- 4. TABEL EDUCATION
-- ============================================================================
create table if not exists public.education (
  id uuid primary key default gen_random_uuid(),
  institution text not null,
  degree text not null,
  period text not null,
  location text not null default '',
  description text not null default '',
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_education_updated_at on public.education;
create trigger trg_education_updated_at
  before update on public.education
  for each row execute function public.set_updated_at();

-- ============================================================================
-- 5. TABEL SKILLS
-- ============================================================================
create table if not exists public.skills (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  category text not null default 'Frontend',
  level text not null default '',
  note text not null default '',
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_skills_updated_at on public.skills;
create trigger trg_skills_updated_at
  before update on public.skills
  for each row execute function public.set_updated_at();

-- ============================================================================
-- 6. TABEL PROJECTS
-- ============================================================================
create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  subtitle text not null default '',
  image_url text not null default '',
  description text not null default '',
  note text not null default '',
  technologies text[] not null default '{}',
  features text[] not null default '{}',
  github_url text not null default '',
  demo_url text not null default '',
  featured boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_projects_updated_at on public.projects;
create trigger trg_projects_updated_at
  before update on public.projects
  for each row execute function public.set_updated_at();

-- ============================================================================
-- 7. TABEL EXPERIENCES
-- ============================================================================
create table if not exists public.experiences (
  id uuid primary key default gen_random_uuid(),
  role text not null,
  organization text not null,
  period text not null,
  description text not null default '',
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_experiences_updated_at on public.experiences;
create trigger trg_experiences_updated_at
  before update on public.experiences
  for each row execute function public.set_updated_at();

-- ============================================================================
-- 8. ROW LEVEL SECURITY (RLS)
-- Pengunjung publik hanya dapat membaca (SELECT) data portofolio.
-- Hanya admin terdaftar di public.admins yang dapat INSERT, UPDATE, DELETE.
-- ============================================================================

alter table public.admins enable row level security;
alter table public.profiles enable row level security;
alter table public.education enable row level security;
alter table public.skills enable row level security;
alter table public.projects enable row level security;
alter table public.experiences enable row level security;

-- ADMINS: Hanya user login yang bisa mengecek status admin miliknya sendiri
drop policy if exists "Admins can view own row" on public.admins;
create policy "Admins can view own row"
  on public.admins for select
  to authenticated
  using (auth.uid() = user_id);

-- PROFILES
drop policy if exists "Public can read profiles" on public.profiles;
create policy "Public can read profiles"
  on public.profiles for select
  to anon, authenticated
  using (true);

drop policy if exists "Admins can insert profiles" on public.profiles;
create policy "Admins can insert profiles"
  on public.profiles for insert
  to authenticated
  with check (public.is_admin());

drop policy if exists "Admins can update profiles" on public.profiles;
create policy "Admins can update profiles"
  on public.profiles for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "Admins can delete profiles" on public.profiles;
create policy "Admins can delete profiles"
  on public.profiles for delete
  to authenticated
  using (public.is_admin());

-- EDUCATION
drop policy if exists "Public can read education" on public.education;
create policy "Public can read education"
  on public.education for select
  to anon, authenticated
  using (true);

drop policy if exists "Admins can insert education" on public.education;
create policy "Admins can insert education"
  on public.education for insert
  to authenticated
  with check (public.is_admin());

drop policy if exists "Admins can update education" on public.education;
create policy "Admins can update education"
  on public.education for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "Admins can delete education" on public.education;
create policy "Admins can delete education"
  on public.education for delete
  to authenticated
  using (public.is_admin());

-- SKILLS
drop policy if exists "Public can read skills" on public.skills;
create policy "Public can read skills"
  on public.skills for select
  to anon, authenticated
  using (true);

drop policy if exists "Admins can insert skills" on public.skills;
create policy "Admins can insert skills"
  on public.skills for insert
  to authenticated
  with check (public.is_admin());

drop policy if exists "Admins can update skills" on public.skills;
create policy "Admins can update skills"
  on public.skills for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "Admins can delete skills" on public.skills;
create policy "Admins can delete skills"
  on public.skills for delete
  to authenticated
  using (public.is_admin());

-- PROJECTS
drop policy if exists "Public can read projects" on public.projects;
create policy "Public can read projects"
  on public.projects for select
  to anon, authenticated
  using (true);

drop policy if exists "Admins can insert projects" on public.projects;
create policy "Admins can insert projects"
  on public.projects for insert
  to authenticated
  with check (public.is_admin());

drop policy if exists "Admins can update projects" on public.projects;
create policy "Admins can update projects"
  on public.projects for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "Admins can delete projects" on public.projects;
create policy "Admins can delete projects"
  on public.projects for delete
  to authenticated
  using (public.is_admin());

-- EXPERIENCES
drop policy if exists "Public can read experiences" on public.experiences;
create policy "Public can read experiences"
  on public.experiences for select
  to anon, authenticated
  using (true);

drop policy if exists "Admins can insert experiences" on public.experiences;
create policy "Admins can insert experiences"
  on public.experiences for insert
  to authenticated
  with check (public.is_admin());

drop policy if exists "Admins can update experiences" on public.experiences;
create policy "Admins can update experiences"
  on public.experiences for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "Admins can delete experiences" on public.experiences;
create policy "Admins can delete experiences"
  on public.experiences for delete
  to authenticated
  using (public.is_admin());

-- ============================================================================
-- 9. SUPABASE STORAGE BUCKET UNTUK SCREENSHOT PROJECT
-- ============================================================================
insert into storage.buckets (id, name, public)
values ('project-images', 'project-images', true)
on conflict (id) do nothing;

drop policy if exists "Public can view project images" on storage.objects;
create policy "Public can view project images"
  on storage.objects for select
  to anon, authenticated
  using (bucket_id = 'project-images');

drop policy if exists "Admins can upload project images" on storage.objects;
create policy "Admins can upload project images"
  on storage.objects for insert
  to authenticated
  with check (bucket_id = 'project-images' and public.is_admin());

drop policy if exists "Admins can update project images" on storage.objects;
create policy "Admins can update project images"
  on storage.objects for update
  to authenticated
  using (bucket_id = 'project-images' and public.is_admin())
  with check (bucket_id = 'project-images' and public.is_admin());

drop policy if exists "Admins can delete project images" on storage.objects;
create policy "Admins can delete project images"
  on storage.objects for delete
  to authenticated
  using (bucket_id = 'project-images' and public.is_admin());

-- ============================================================================
-- 9B. SUPABASE STORAGE BUCKET UNTUK FILE CV PDF MANUAL
-- ============================================================================
insert into storage.buckets (id, name, public)
values ('cv-files', 'cv-files', true)
on conflict (id) do nothing;

drop policy if exists "Public can view cv files" on storage.objects;
create policy "Public can view cv files"
  on storage.objects for select
  to anon, authenticated
  using (bucket_id = 'cv-files');

drop policy if exists "Admins can upload cv files" on storage.objects;
create policy "Admins can upload cv files"
  on storage.objects for insert
  to authenticated
  with check (bucket_id = 'cv-files' and public.is_admin());

drop policy if exists "Admins can update cv files" on storage.objects;
create policy "Admins can update cv files"
  on storage.objects for update
  to authenticated
  using (bucket_id = 'cv-files' and public.is_admin())
  with check (bucket_id = 'cv-files' and public.is_admin());

drop policy if exists "Admins can delete cv files" on storage.objects;
create policy "Admins can delete cv files"
  on storage.objects for delete
  to authenticated
  using (bucket_id = 'cv-files' and public.is_admin());

-- ============================================================================
-- 9C. SUPABASE STORAGE BUCKET UNTUK FOTO PROFIL
-- ============================================================================
insert into storage.buckets (id, name, public)
values ('profile-images', 'profile-images', true)
on conflict (id) do nothing;

drop policy if exists "Public can view profile images" on storage.objects;
create policy "Public can view profile images"
  on storage.objects for select
  to anon, authenticated
  using (bucket_id = 'profile-images');

drop policy if exists "Admins can upload profile images" on storage.objects;
create policy "Admins can upload profile images"
  on storage.objects for insert
  to authenticated
  with check (bucket_id = 'profile-images' and public.is_admin());

drop policy if exists "Admins can update profile images" on storage.objects;
create policy "Admins can update profile images"
  on storage.objects for update
  to authenticated
  using (bucket_id = 'profile-images' and public.is_admin())
  with check (bucket_id = 'profile-images' and public.is_admin());

drop policy if exists "Admins can delete profile images" on storage.objects;
create policy "Admins can delete profile images"
  on storage.objects for delete
  to authenticated
  using (bucket_id = 'profile-images' and public.is_admin());

-- ============================================================================
-- 10. DATA AWAL (PLACEHOLDER — AMAN UNTUK DIGANTI LEWAT ADMIN DASHBOARD)
-- ============================================================================
insert into public.profiles (
  id, full_name, short_name, role, headline, hero_summary,
  availability_status, availability_active,
  about_intro, about_interest, about_goal, cv_summary,
  location, email, phone, github_url, github_label,
  linkedin_url, linkedin_label, university, major, semester_info
) values (
  1,
  '[Nama Lengkap Anda]',
  '[Nama Panggilan]',
  'Frontend Developer Intern',
  'Building simple interfaces into meaningful digital experiences.',
  'Mahasiswa Informatika yang fokus mempelajari dan membangun antarmuka web yang bersih, responsif, dan nyaman digunakan.',
  'Tersedia untuk Magang — Frontend Developer Intern',
  true,
  'Halo, saya [Nama Lengkap Anda], mahasiswa program studi Informatika di [Nama Universitas]. Saat ini saya sedang mendalami pengembangan web di sisi frontend dan membangun beberapa project untuk melatih keterampilan teknis secara langsung.',
  'Ketertarikan saya pada Frontend Development berangkat dari rasa puas saat mengubah sebuah struktur kode menjadi tampilan yang rapi, mudah dipahami, dan nyaman dipakai di berbagai ukuran layar.',
  'Melalui program magang Frontend Developer Intern, saya ingin belajar langsung dari tim engineering profesional, memahami alur kerja pengembangan aplikasi di dunia industri, serta ikut berkontribusi membangun produk digital yang bermanfaat.',
  'Mahasiswa Informatika di [Nama Universitas] dengan minat utama pada Frontend Development. Terbiasa membangun antarmuka web responsif menggunakan HTML, CSS, dan JavaScript, serta memahami dasar PHP dan MySQL. Sedang mencari kesempatan magang sebagai Frontend Developer Intern.',
  '[Kota, Indonesia]',
  '[email.anda@example.com]',
  '[+62 8xx-xxxx-xxxx]',
  'https://github.com/[username-github-anda]',
  'github.com/[username-github-anda]',
  'https://linkedin.com/in/[username-linkedin-anda]',
  'linkedin.com/in/[username-linkedin-anda]',
  '[Nama Universitas]',
  'Informatika',
  '[Semester Saat Ini]'
)
on conflict (id) do nothing;

-- Seed default skills jika tabel masih kosong
insert into public.skills (name, category, level, note, sort_order)
select v.name, v.category, v.level, v.note, v.sort_order
from (values
  ('HTML5', 'Frontend', 'Menengah — [Sesuaikan]', 'Struktur semantik, formulir, dan aksesibilitas dasar.', 1),
  ('CSS3', 'Frontend', 'Menengah — [Sesuaikan]', 'Flexbox, Grid, custom properties, dan responsive layout.', 2),
  ('JavaScript', 'Frontend', 'Dasar–Menengah — [Sesuaikan]', 'Manipulasi DOM, event handling, dan logika antarmuka.', 3),
  ('PHP', 'Backend & Database', 'Dasar — [Sesuaikan]', 'Pengolahan form dan dasar aplikasi web server-side.', 4),
  ('MySQL', 'Backend & Database', 'Dasar — [Sesuaikan]', 'Perancangan tabel relasional dan query CRUD dasar.', 5),
  ('Visual Studio Code', 'Tools', 'Digunakan Sehari-hari', 'Editor utama untuk pengembangan web dan manajemen file.', 6),
  ('Git', 'Tools', 'Dasar — [Sesuaikan]', 'Commit, branch, dan pencatatan riwayat perubahan kode.', 7),
  ('GitHub', 'Tools', 'Dasar — [Sesuaikan]', 'Penyimpanan repositori, kolaborasi, dan publikasi project.', 8)
) as v(name, category, level, note, sort_order)
where not exists (select 1 from public.skills);

-- Seed default education jika tabel masih kosong
insert into public.education (institution, degree, period, location, description, sort_order)
select '[Nama Universitas]', 'S1 Informatika', '[Tahun Masuk] – Sekarang', '[Kota, Indonesia]',
       'Fokus mempelajari dasar rekayasa perangkat lunak, pemrograman web, basis data, dan pengembangan antarmuka pengguna.', 1
where not exists (select 1 from public.education);

-- Seed default project Personal Finance Tracker jika tabel masih kosong
insert into public.projects (
  title, subtitle, image_url, description, note, technologies, features, github_url, demo_url, featured, sort_order
)
select
  'Personal Finance Tracker',
  'Personal Project',
  'assets/images/projects/finance-tracker-placeholder.svg',
  'Aplikasi web untuk membantu mencatat dan mengelola pemasukan serta pengeluaran pribadi secara terstruktur.',
  'Catatan: Aplikasi ini menggunakan input transaksi manual dan belum terhubung langsung dengan bank maupun e-wallet.',
  array['HTML', 'CSS', 'JavaScript'],
  array[
    'Menambahkan pemasukan',
    'Menambahkan pengeluaran',
    'Memilih sumber dana seperti DANA atau rekening bank',
    'Menentukan kategori transaksi',
    'Mencatat pembayaran utang',
    'Melihat riwayat transaksi',
    'Menampilkan ringkasan keuangan'
  ],
  '',
  '',
  true,
  1
where not exists (select 1 from public.projects);

-- ============================================================================
-- 11. LANGKAH MENDAFTARKAN ADMIN (JALANKAN MANUAL SETELAH BUAT USER DI AUTH)
-- ============================================================================
-- Setelah Anda membuat akun admin di Supabase Dashboard -> Authentication -> Users,
-- salin User UID dan email Anda, lalu jalankan perintah berikut (hapus tanda --):
--
-- insert into public.admins (user_id, email)
-- values ('PASTE-USER-UID-ANDA-DI-SINI', 'email-admin-anda@example.com')
-- on conflict (user_id) do nothing;
