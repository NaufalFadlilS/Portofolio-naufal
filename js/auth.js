/**
 * Admin Authentication & Route Protection
 * - Login dengan email & password via Supabase Auth
 * - Verifikasi hak akses melalui tabel public.admins
 * - Proteksi halaman /admin/dashboard dari pengunjung belum login
 * - Logout aman
 */

(function () {
  "use strict";

  const LOGIN_PATH = "login.html";
  const DASHBOARD_PATH = "dashboard.html";

  function showError(el, message) {
    if (!el) return;
    el.textContent = message;
    el.classList.remove("is-hidden");
  }

  function hideError(el) {
    if (!el) return;
    el.textContent = "";
    el.classList.add("is-hidden");
  }

  async function initLoginPage() {
    const form = document.getElementById("adminLoginForm");
    const errorEl = document.getElementById("loginError");
    const configWarning = document.getElementById("configWarning");
    const submitBtn = document.getElementById("loginSubmitBtn");

    if (!window.SupabasePortfolio || !window.SupabasePortfolio.isConfigured()) {
      if (configWarning) configWarning.classList.remove("is-hidden");
      if (submitBtn) submitBtn.disabled = true;
      return;
    }

    // Jika sudah login sebagai admin, langsung redirect ke dashboard
    try {
      const isAdmin = await window.SupabasePortfolio.isCurrentUserAdmin();
      if (isAdmin) {
        window.location.replace(DASHBOARD_PATH);
        return;
      }
    } catch {
      // Abaikan dan tampilkan form login
    }

    if (!form) return;

    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      hideError(errorEl);

      const email = (form.email.value || "").trim();
      const password = form.password.value || "";

      if (!email || !password) {
        showError(errorEl, "Email dan password wajib diisi.");
        return;
      }

      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        showError(errorEl, "Format alamat email tidak valid.");
        return;
      }

      submitBtn.disabled = true;
      const originalText = submitBtn.textContent;
      submitBtn.textContent = "Memverifikasi...";

      try {
        await window.SupabasePortfolio.signIn(email, password);
        const isAdmin = await window.SupabasePortfolio.isCurrentUserAdmin();

        if (!isAdmin) {
          await window.SupabasePortfolio.signOut();
          showError(
            errorEl,
            "Akun ini tidak terdaftar sebagai admin. Pastikan UID sudah ditambahkan ke tabel public.admins."
          );
          return;
        }

        window.location.replace(DASHBOARD_PATH);
      } catch (err) {
        const msg =
          err && err.message
            ? err.message
            : "Login gagal. Periksa kembali email dan password Anda.";
        showError(errorEl, msg);
      } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = originalText;
      }
    });
  }

  /**
   * Dipanggil oleh admin/dashboard.html sebelum menampilkan konten dashboard.
   * Mengembalikan objek session jika valid, atau redirect ke login.html.
   */
  async function requireAdminSession() {
    if (!window.SupabasePortfolio || !window.SupabasePortfolio.isConfigured()) {
      window.location.replace(LOGIN_PATH);
      return null;
    }

    try {
      const session = await window.SupabasePortfolio.getSession();
      if (!session || !session.user) {
        window.location.replace(LOGIN_PATH);
        return null;
      }

      const isAdmin = await window.SupabasePortfolio.isCurrentUserAdmin();
      if (!isAdmin) {
        await window.SupabasePortfolio.signOut();
        window.location.replace(LOGIN_PATH);
        return null;
      }

      return session;
    } catch {
      window.location.replace(LOGIN_PATH);
      return null;
    }
  }

  async function handleLogout() {
    try {
      if (window.SupabasePortfolio) {
        await window.SupabasePortfolio.signOut();
      }
    } finally {
      window.location.replace(LOGIN_PATH);
    }
  }

  window.AdminAuth = {
    requireAdminSession,
    handleLogout
  };

  document.addEventListener("DOMContentLoaded", () => {
    const page = document.body.getAttribute("data-page");
    if (page === "admin-login") {
      initLoginPage();
    }
  });
})();
