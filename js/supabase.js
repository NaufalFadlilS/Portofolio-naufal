/**
 * Supabase Client & Data Access Layer
 * ----------------------------------------------------------------------------
 * KEAMANAN (Sesuai README.md Bagian 7C):
 * - Gunakan HANYA Project URL dan Anon/Publishable Key dari Supabase Dashboard.
 * - JANGAN PERNAH menaruh Service Role Key atau password di file frontend ini.
 * - Proteksi penulisan data sepenuhnya ditegakkan oleh Supabase Auth + RLS.
 *
 * Cara konfigurasi:
 * 1. Buka Supabase Dashboard -> Project Settings -> API.
 * 2. Ganti SUPABASE_URL dan SUPABASE_ANON_KEY di bawah dengan milik project Anda.
 */

(function () {
  "use strict";

  const SUPABASE_CONFIG = {
    url: "https://xvuvmdonkmziixjbekhl.supabase.co",
    anonKey: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Inh2dXZtZG9ua216aWl4amJla2hsIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTYxMzExNzAsImV4cCI6MjExMTcwNzE3MH0.a6ERfZDd1Tu8mZX6ineMbif2dYtvLkW9UFpFtb7GvrI"
  };

  let clientInstance = null;

  function isConfigured() {
    const urlValid =
      typeof SUPABASE_CONFIG.url === "string" &&
      SUPABASE_CONFIG.url.startsWith("https://") &&
      !SUPABASE_CONFIG.url.includes("YOUR-PROJECT-REF");

    const keyValid =
      typeof SUPABASE_CONFIG.anonKey === "string" &&
      SUPABASE_CONFIG.anonKey.length > 20 &&
      !SUPABASE_CONFIG.anonKey.includes("YOUR-SUPABASE-ANON");

    return urlValid && keyValid;
  }

  function getClient() {
    if (!isConfigured()) return null;
    if (!window.supabase || typeof window.supabase.createClient !== "function") {
      console.warn("Supabase JS SDK belum dimuat.");
      return null;
    }
    if (!clientInstance) {
      clientInstance = window.supabase.createClient(
        SUPABASE_CONFIG.url,
        SUPABASE_CONFIG.anonKey
      );
    }
    return clientInstance;
  }

  /**
   * Mengambil seluruh data publik portofolio & CV dari Supabase.
   * Jika Supabase belum dikonfigurasi, mengembalikan null agar main.js memakai fallback lokal.
   */
  async function fetchPublicData() {
    const sb = getClient();
    if (!sb) return null;

    const [profileRes, eduRes, skillsRes, projectsRes, expRes] = await Promise.all([
      sb.from("profiles").select("*").eq("id", 1).maybeSingle(),
      sb.from("education").select("*").order("sort_order", { ascending: true }).order("created_at", { ascending: true }),
      sb.from("skills").select("*").order("sort_order", { ascending: true }).order("created_at", { ascending: true }),
      sb.from("projects").select("*").order("sort_order", { ascending: true }).order("created_at", { ascending: false }),
      sb.from("experiences").select("*").order("sort_order", { ascending: true }).order("created_at", { ascending: false })
    ]);

    const firstError =
      profileRes.error ||
      eduRes.error ||
      skillsRes.error ||
      projectsRes.error ||
      expRes.error;

    if (firstError) {
      throw firstError;
    }

    const fallback = window.PORTFOLIO_DEFAULT_DATA || {};

    return {
      profile: profileRes.data || fallback.profile || {},
      education: Array.isArray(eduRes.data) ? eduRes.data : [],
      skills: Array.isArray(skillsRes.data) ? skillsRes.data : [],
      projects: Array.isArray(projectsRes.data) ? projectsRes.data : [],
      experiences: Array.isArray(expRes.data) ? expRes.data : []
    };
  }

  /* ==========================================================================
     Authentication & Admin Verification Helpers
     ========================================================================== */

  async function signIn(email, password) {
    const sb = getClient();
    if (!sb) {
      throw new Error("Supabase belum dikonfigurasi di js/supabase.js.");
    }
    const { data, error } = await sb.auth.signInWithPassword({ email, password });
    if (error) throw error;
    return data;
  }

  async function signOut() {
    const sb = getClient();
    if (!sb) return;
    const { error } = await sb.auth.signOut();
    if (error) throw error;
  }

  async function getSession() {
    const sb = getClient();
    if (!sb) return null;
    const { data, error } = await sb.auth.getSession();
    if (error) throw error;
    return data.session || null;
  }

  async function isCurrentUserAdmin() {
    const sb = getClient();
    if (!sb) return false;
    const session = await getSession();
    if (!session || !session.user) return false;

    const { data, error } = await sb
      .from("admins")
      .select("user_id")
      .eq("user_id", session.user.id)
      .maybeSingle();

    if (error) return false;
    return Boolean(data && data.user_id);
  }

  /* ==========================================================================
     Admin CRUD Helpers (Protected by Supabase RLS)
     ========================================================================== */

  function requireClient() {
    const sb = getClient();
    if (!sb) {
      throw new Error("Supabase belum dikonfigurasi di js/supabase.js.");
    }
    return sb;
  }

  async function upsertProfile(payload) {
    const sb = requireClient();
    const { data, error } = await sb
      .from("profiles")
      .upsert({ id: 1, ...payload }, { onConflict: "id" })
      .select()
      .single();

    if (error) {
      if (error.code === "42703" && /main_interest|avatar_url/i.test(error.message || "")) {
        const fallbackPayload = { ...payload };
        const missing = [];
        if (/main_interest/i.test(error.message || "")) {
          if ((fallbackPayload.main_interest || "").trim()) missing.push("main_interest");
          delete fallbackPayload.main_interest;
        }
        if (/avatar_url/i.test(error.message || "")) {
          if ((fallbackPayload.avatar_url || "").trim()) missing.push("avatar_url");
          delete fallbackPayload.avatar_url;
        }

        const retry = await sb
          .from("profiles")
          .upsert({ id: 1, ...fallbackPayload }, { onConflict: "id" })
          .select()
          .single();

        if (retry.error) {
          if (retry.error.code === "42703" && /main_interest|avatar_url/i.test(retry.error.message || "")) {
            const safePayload = { ...fallbackPayload };
            delete safePayload.main_interest;
            delete safePayload.avatar_url;
            const secondRetry = await sb
              .from("profiles")
              .upsert({ id: 1, ...safePayload }, { onConflict: "id" })
              .select()
              .single();
            if (secondRetry.error) throw secondRetry.error;
            return { ...secondRetry.data, _missingColumns: ["main_interest", "avatar_url"] };
          }
          throw retry.error;
        }
        return { ...retry.data, _missingColumns: missing };
      }
      throw error;
    }

    return data;
  }

  async function saveRow(table, payload) {
    const sb = requireClient();
    const record = { ...payload };
    const id = record.id;
    delete record.id;

    if (id) {
      const { data, error } = await sb
        .from(table)
        .update(record)
        .eq("id", id)
        .select()
        .single();
      if (error) throw error;
      return data;
    }

    const { data, error } = await sb
      .from(table)
      .insert(record)
      .select()
      .single();
    if (error) throw error;
    return data;
  }

  async function deleteRow(table, id) {
    const sb = requireClient();
    const { error } = await sb.from(table).delete().eq("id", id);
    if (error) throw error;
  }

  /**
   * Mengunggah screenshot project ke Supabase Storage bucket `project-images`.
   * Mengembalikan public URL gambar untuk disimpan ke kolom projects.image_url.
   */
  async function uploadProjectImage(file) {
    const sb = requireClient();
    if (!file) throw new Error("File gambar tidak ditemukan.");

    const allowedTypes = ["image/png", "image/jpeg", "image/webp", "image/svg+xml"];
    if (!allowedTypes.includes(file.type)) {
      throw new Error("Format gambar harus PNG, JPG, WebP, atau SVG.");
    }

    const maxBytes = 3 * 1024 * 1024; // 3 MB
    if (file.size > maxBytes) {
      throw new Error("Ukuran gambar maksimal 3 MB.");
    }

    const ext = (file.name.split(".").pop() || "png").toLowerCase().replace(/[^a-z0-9]/g, "");
    const safeName = `project-${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
    const filePath = `screenshots/${safeName}`;

    const { error: uploadError } = await sb.storage
      .from("project-images")
      .upload(filePath, file, { cacheControl: "3600", upsert: false });

    if (uploadError) throw uploadError;

    const { data } = sb.storage.from("project-images").getPublicUrl(filePath);
    return data.publicUrl;
  }

  /**
   * Mengunggah foto profil ke Supabase Storage bucket `profile-images`
   * (fallback ke `project-images` jika bucket `profile-images` belum dibuat).
   */
  async function uploadProfileImage(file) {
    const sb = requireClient();
    if (!file) throw new Error("File foto profil tidak ditemukan.");

    const allowedTypes = ["image/png", "image/jpeg", "image/webp", "image/svg+xml"];
    if (!allowedTypes.includes(file.type)) {
      throw new Error("Format foto profil harus PNG, JPG, WebP, atau SVG.");
    }

    const maxBytes = 3 * 1024 * 1024; // 3 MB
    if (file.size > maxBytes) {
      throw new Error("Ukuran foto profil maksimal 3 MB.");
    }

    const ext = (file.name.split(".").pop() || "png").toLowerCase().replace(/[^a-z0-9]/g, "");
    const filePath = `avatars/avatar-${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;

    let bucket = "profile-images";
    let uploadRes = await sb.storage
      .from(bucket)
      .upload(filePath, file, { cacheControl: "3600", upsert: false });

    if (uploadRes.error && /bucket/i.test(uploadRes.error.message || "")) {
      bucket = "project-images";
      uploadRes = await sb.storage
        .from(bucket)
        .upload(filePath, file, { cacheControl: "3600", upsert: false });
    }

    if (uploadRes.error) throw uploadRes.error;

    const { data } = sb.storage.from(bucket).getPublicUrl(filePath);
    return data.publicUrl;
  }

  /**
   * Mengunggah file CV PDF manual ke Supabase Storage bucket `cv-files`.
   * Mengembalikan public URL PDF untuk disimpan ke kolom profiles.cv_pdf_url.
   */
  async function uploadCvPdf(file) {
    const sb = requireClient();
    if (!file) throw new Error("File PDF tidak ditemukan.");

    const isPdfType = file.type === "application/pdf";
    const isPdfExt = /\.pdf$/i.test(file.name || "");
    if (!isPdfType && !isPdfExt) {
      throw new Error("Format file CV harus berupa PDF (.pdf).");
    }

    const maxBytes = 10 * 1024 * 1024; // 10 MB
    if (file.size > maxBytes) {
      throw new Error("Ukuran file PDF maksimal 10 MB.");
    }

    const baseName = (file.name || "cv")
      .replace(/\.pdf$/i, "")
      .toLowerCase()
      .replace(/[^a-z0-9-_]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 40) || "cv";

    const filePath = `cv/${baseName}-${Date.now()}.pdf`;

    const { error: uploadError } = await sb.storage
      .from("cv-files")
      .upload(filePath, file, {
        cacheControl: "3600",
        contentType: "application/pdf",
        upsert: false
      });

    if (uploadError) {
      if (/bucket/i.test(uploadError.message || "")) {
        throw new Error(
          "Bucket Storage 'cv-files' belum tersedia. Jalankan supabase/migration_cv_pdf.sql di SQL Editor Supabase terlebih dahulu."
        );
      }
      throw uploadError;
    }

    const { data } = sb.storage.from("cv-files").getPublicUrl(filePath);
    return data.publicUrl;
  }

  async function saveCvSettings(settings) {
    const sb = requireClient();
    const payload = {
      cv_mode: settings.cv_mode === "pdf" ? "pdf" : "auto",
      cv_pdf_url: (settings.cv_pdf_url || "").trim()
    };

    const { data, error } = await sb
      .from("profiles")
      .upsert({ id: 1, ...payload }, { onConflict: "id" })
      .select()
      .single();

    if (error) {
      if (error.code === "42703" || /cv_mode|cv_pdf_url/i.test(error.message || "")) {
        throw new Error(
          "Kolom cv_mode/cv_pdf_url belum ada di tabel profiles. Jalankan supabase/migration_cv_pdf.sql di SQL Editor Supabase terlebih dahulu."
        );
      }
      throw error;
    }

    return data;
  }

  window.SupabasePortfolio = {
    isConfigured,
    getClient,
    fetchPublicData,
    signIn,
    signOut,
    getSession,
    isCurrentUserAdmin,
    upsertProfile,
    saveRow,
    deleteRow,
    uploadProjectImage,
    uploadProfileImage,
    uploadCvPdf,
    saveCvSettings
  };
})();
