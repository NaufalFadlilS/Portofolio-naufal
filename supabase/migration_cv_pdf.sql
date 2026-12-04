-- ============================================================================
-- MIGRATION: MANUAL CV PDF UPLOAD & MODE TOGGLE
-- Jalankan SQL ini di Supabase Dashboard -> SQL Editor jika Anda sudah pernah
-- menjalankan schema.sql sebelumnya.
-- ============================================================================

alter table public.profiles
  add column if not exists cv_mode text not null default 'auto',
  add column if not exists cv_pdf_url text not null default '',
  add column if not exists main_interest text not null default '',
  add column if not exists avatar_url text not null default '';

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
