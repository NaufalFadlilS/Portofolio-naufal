/**
 * Admin Dashboard Controller
 * Mengelola seluruh operasi CRUD (Profile, Education, Skills, Projects, Experience)
 * serta Live CV Preview & PDF Export yang langsung tersimpan ke Supabase.
 */

(function () {
  "use strict";

  const PANEL_TITLES = {
    profile: "Profile Management",
    education: "Education Management",
    skills: "Skills Management",
    projects: "Projects Management",
    experience: "Experience Management",
    cv: "CV Management"
  };

  let state = {
    profile: {},
    education: [],
    skills: [],
    projects: [],
    experiences: []
  };

  function esc(value) {
    return String(value ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function showToast(message) {
    const toast = document.getElementById("toast");
    if (!toast) return;
    toast.textContent = message;
    toast.classList.add("is-visible");
    window.clearTimeout(toast._timer);
    toast._timer = window.setTimeout(() => {
      toast.classList.remove("is-visible");
    }, 3000);
  }

  /* ==========================================================================
     Navigation & Mobile Sidebar
     ========================================================================== */

  function initNavigation() {
    const navButtons = document.querySelectorAll(".admin-nav-btn");
    const panels = document.querySelectorAll(".admin-panel");
    const pageTitle = document.getElementById("adminPageTitle");
    const sidebar = document.getElementById("adminSidebar");
    const menuToggle = document.getElementById("adminMenuToggle");

    navButtons.forEach((btn) => {
      btn.addEventListener("click", () => {
        const target = btn.getAttribute("data-panel");
        navButtons.forEach((b) => b.classList.toggle("is-active", b === btn));
        panels.forEach((p) => p.classList.toggle("is-active", p.id === `panel-${target}`));
        if (pageTitle && PANEL_TITLES[target]) {
          pageTitle.textContent = PANEL_TITLES[target];
        }
        if (sidebar) sidebar.classList.remove("is-open");
      });
    });

    if (menuToggle && sidebar) {
      menuToggle.addEventListener("click", () => {
        sidebar.classList.toggle("is-open");
      });

      document.addEventListener("click", (event) => {
        if (
          sidebar.classList.contains("is-open") &&
          !sidebar.contains(event.target) &&
          !menuToggle.contains(event.target)
        ) {
          sidebar.classList.remove("is-open");
        }
      });
    }
  }

  /* ==========================================================================
     Data Loading & Rendering
     ========================================================================== */

  async function loadAllData() {
    const remote = await window.SupabasePortfolio.fetchPublicData();
    if (!remote) return;
    state = remote;

    populateProfileForm(state.profile);
    populateCvSettingsForm(state.profile);
    renderEducationList();
    renderSkillsList();
    renderProjectsList();
    renderExperienceList();
    renderAdminCvPreview();
  }

  /* --------------------------------------------------------------------------
     1. Profile
     -------------------------------------------------------------------------- */

  const avatarCropState = {
    zoom: 1,
    offsetX: 0,
    offsetY: 0,
    natW: 0,
    natH: 0,
    dirty: false,
    canExportCanvas: false,
    isSvg: false,
    objectUrl: null
  };

  function getAvatarStageSize() {
    const stage = document.getElementById("avatarCropStage");
    return (stage && stage.clientWidth) || 220;
  }

  function computeAvatarFrame(viewSize) {
    const { natW, natH, zoom } = avatarCropState;
    if (!natW || !natH) return null;
    const baseScale = Math.max(viewSize / natW, viewSize / natH);
    const effectiveScale = baseScale * zoom;
    const dispW = natW * effectiveScale;
    const dispH = natH * effectiveScale;
    const maxX = Math.max(0, (dispW - viewSize) / 2);
    const maxY = Math.max(0, (dispH - viewSize) / 2);

    avatarCropState.offsetX = Math.max(-maxX, Math.min(maxX, avatarCropState.offsetX));
    avatarCropState.offsetY = Math.max(-maxY, Math.min(maxY, avatarCropState.offsetY));

    return {
      dispW,
      dispH,
      drawX: (viewSize - dispW) / 2 + avatarCropState.offsetX,
      drawY: (viewSize - dispH) / 2 + avatarCropState.offsetY
    };
  }

  function applyAvatarCropTransform() {
    const img = document.getElementById("profAvatarPreview");
    if (!img) return;
    const frame = computeAvatarFrame(getAvatarStageSize());
    if (!frame) return;
    img.style.width = `${frame.dispW}px`;
    img.style.height = `${frame.dispH}px`;
    img.style.transform = `translate3d(${frame.drawX}px, ${frame.drawY}px, 0)`;
  }

  function resetAvatarCropPosition(markDirty) {
    avatarCropState.zoom = 1;
    avatarCropState.offsetX = 0;
    avatarCropState.offsetY = 0;
    avatarCropState.dirty = Boolean(markDirty);
    const slider = document.getElementById("profAvatarZoom");
    const zoomLabel = document.getElementById("profAvatarZoomValue");
    if (slider) slider.value = "1";
    if (zoomLabel) zoomLabel.textContent = "1.00x";
    applyAvatarCropTransform();
  }

  function exportCroppedAvatarFile() {
    return new Promise((resolve, reject) => {
      const img = document.getElementById("profAvatarPreview");
      const viewSize = getAvatarStageSize();
      const frame = computeAvatarFrame(viewSize);
      if (!img || !frame || !avatarCropState.natW) {
        reject(new Error("Gambar foto profil belum siap diproses."));
        return;
      }

      const exportSize = 800;
      const ratio = exportSize / viewSize;
      const canvas = document.createElement("canvas");
      canvas.width = exportSize;
      canvas.height = exportSize;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        reject(new Error("Canvas tidak didukung di browser ini."));
        return;
      }

      ctx.fillStyle = "#111722";
      ctx.fillRect(0, 0, exportSize, exportSize);
      ctx.drawImage(
        img,
        frame.drawX * ratio,
        frame.drawY * ratio,
        frame.dispW * ratio,
        frame.dispH * ratio
      );

      canvas.toBlob(
        (blob) => {
          if (!blob) {
            reject(new Error("Gagal menghasilkan file foto profil."));
            return;
          }
          resolve(new File([blob], "avatar-cropped.jpg", { type: "image/jpeg" }));
        },
        "image/jpeg",
        0.92
      );
    });
  }

  function updateAvatarPreview(url, options) {
    const opts = options || {};
    const wrap = document.getElementById("profAvatarPreviewWrap");
    const img = document.getElementById("profAvatarPreview");
    if (!wrap || !img) return;

    if (avatarCropState.objectUrl && avatarCropState.objectUrl !== url) {
      URL.revokeObjectURL(avatarCropState.objectUrl);
      avatarCropState.objectUrl = null;
    }

    avatarCropState.natW = 0;
    avatarCropState.natH = 0;
    avatarCropState.isSvg = Boolean(opts.isSvg);
    resetAvatarCropPosition(opts.isNewFile);

    if (!url) {
      avatarCropState.canExportCanvas = false;
      img.removeAttribute("crossorigin");
      img.removeAttribute("src");
      img.style.width = "";
      img.style.height = "";
      img.style.transform = "";
      wrap.classList.add("is-hidden");
      return;
    }

    const resolved =
      url.startsWith("http") || url.startsWith("blob:") || url.startsWith("../") || url.startsWith("/")
        ? url
        : `../${url}`;

    if (resolved.startsWith("blob:")) {
      avatarCropState.objectUrl = resolved;
    }

    let triedCors = false;
    const attachHandlers = (allowCorsExport) => {
      avatarCropState.canExportCanvas = allowCorsExport && !avatarCropState.isSvg;
      img.onload = () => {
        avatarCropState.natW = img.naturalWidth || 0;
        avatarCropState.natH = img.naturalHeight || 0;
        applyAvatarCropTransform();
      };
      img.onerror = () => {
        if (triedCors) {
          triedCors = false;
          img.removeAttribute("crossorigin");
          attachHandlers(false);
          img.src = resolved;
        }
      };
    };

    if (resolved.startsWith("http") && !avatarCropState.isSvg) {
      triedCors = true;
      img.crossOrigin = "anonymous";
      attachHandlers(true);
    } else {
      img.removeAttribute("crossorigin");
      attachHandlers(true);
    }

    img.src = resolved;
    wrap.classList.remove("is-hidden");
  }

  function populateProfileForm(profile) {
    const form = document.getElementById("profileForm");
    if (!form || !profile) return;

    const textFields = [
      "full_name",
      "short_name",
      "role",
      "main_interest",
      "avatar_url",
      "location",
      "headline",
      "hero_summary",
      "availability_status",
      "university",
      "major",
      "semester_info",
      "phone",
      "about_intro",
      "about_interest",
      "about_goal",
      "cv_summary",
      "email",
      "github_url",
      "github_label",
      "linkedin_url",
      "linkedin_label"
    ];

    textFields.forEach((field) => {
      if (form.elements[field]) {
        form.elements[field].value = profile[field] || "";
      }
    });

    if (form.elements.availability_active) {
      form.elements.availability_active.checked = profile.availability_active !== false;
    }

    const avatarFileInput = document.getElementById("prof_avatar_file");
    if (avatarFileInput) avatarFileInput.value = "";
    const savedAvatarUrl = (profile.avatar_url || "").trim();
    updateAvatarPreview(savedAvatarUrl, {
      isNewFile: false,
      isSvg: /\.svg($|\?)/i.test(savedAvatarUrl)
    });
  }

  function initProfileForm() {
    const form = document.getElementById("profileForm");
    if (!form) return;

    const avatarFileInput = document.getElementById("prof_avatar_file");
    const avatarUrlInput = document.getElementById("prof_avatar_url");
    const clearAvatarBtn = document.getElementById("clearAvatarBtn");
    const resetCropBtn = document.getElementById("resetAvatarCropBtn");
    const zoomSlider = document.getElementById("profAvatarZoom");
    const zoomValueEl = document.getElementById("profAvatarZoomValue");
    const cropStage = document.getElementById("avatarCropStage");

    if (cropStage) {
      let dragging = false;
      let startX = 0;
      let startY = 0;
      let startOffsetX = 0;
      let startOffsetY = 0;

      cropStage.addEventListener("pointerdown", (event) => {
        if (!avatarCropState.natW) return;
        dragging = true;
        startX = event.clientX;
        startY = event.clientY;
        startOffsetX = avatarCropState.offsetX;
        startOffsetY = avatarCropState.offsetY;
        cropStage.classList.add("is-dragging");
        if (cropStage.setPointerCapture) {
          cropStage.setPointerCapture(event.pointerId);
        }
      });

      cropStage.addEventListener("pointermove", (event) => {
        if (!dragging) return;
        avatarCropState.offsetX = startOffsetX + (event.clientX - startX);
        avatarCropState.offsetY = startOffsetY + (event.clientY - startY);
        avatarCropState.dirty = true;
        applyAvatarCropTransform();
      });

      const stopDrag = () => {
        if (!dragging) return;
        dragging = false;
        cropStage.classList.remove("is-dragging");
      };

      cropStage.addEventListener("pointerup", stopDrag);
      cropStage.addEventListener("pointercancel", stopDrag);
    }

    if (zoomSlider) {
      zoomSlider.addEventListener("input", () => {
        const val = Math.max(1, Math.min(3, parseFloat(zoomSlider.value) || 1));
        avatarCropState.zoom = val;
        avatarCropState.dirty = true;
        if (zoomValueEl) zoomValueEl.textContent = `${val.toFixed(2)}x`;
        applyAvatarCropTransform();
      });
    }

    if (resetCropBtn) {
      resetCropBtn.addEventListener("click", () => {
        resetAvatarCropPosition(true);
      });
    }

    if (avatarFileInput) {
      avatarFileInput.addEventListener("change", () => {
        const file = avatarFileInput.files && avatarFileInput.files[0];
        if (file) {
          const isSvg = file.type === "image/svg+xml" || /\.svg$/i.test(file.name || "");
          updateAvatarPreview(URL.createObjectURL(file), { isNewFile: true, isSvg });
        }
      });
    }

    if (avatarUrlInput) {
      avatarUrlInput.addEventListener("input", () => {
        const val = avatarUrlInput.value.trim();
        updateAvatarPreview(val, { isNewFile: false, isSvg: /\.svg($|\?)/i.test(val) });
      });
    }

    if (clearAvatarBtn) {
      clearAvatarBtn.addEventListener("click", () => {
        if (avatarFileInput) avatarFileInput.value = "";
        if (avatarUrlInput) avatarUrlInput.value = "";
        updateAvatarPreview("");
      });
    }

    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      const submitBtn = document.getElementById("profSubmitBtn") || form.querySelector('button[type="submit"]');
      const originalText = submitBtn.textContent;
      submitBtn.disabled = true;
      submitBtn.textContent = "Menyimpan...";

      try {
        let avatarUrl = form.avatar_url ? form.avatar_url.value.trim() : "";
        const avatarFile = avatarFileInput && avatarFileInput.files && avatarFileInput.files[0];

        if (avatarFile && avatarFile.type === "image/svg+xml") {
          submitBtn.textContent = "Mengunggah foto...";
          avatarUrl = await window.SupabasePortfolio.uploadProfileImage(avatarFile);
        } else if (avatarCropState.canExportCanvas && (avatarFile || avatarCropState.dirty)) {
          submitBtn.textContent = "Memproses & mengunggah foto...";
          let fileToUpload = avatarFile;
          try {
            fileToUpload = await exportCroppedAvatarFile();
          } catch (cropErr) {
            if (!fileToUpload) throw cropErr;
          }
          avatarUrl = await window.SupabasePortfolio.uploadProfileImage(fileToUpload);
        } else if (avatarFile) {
          submitBtn.textContent = "Mengunggah foto...";
          avatarUrl = await window.SupabasePortfolio.uploadProfileImage(avatarFile);
        }

        const payload = {
          full_name: form.full_name.value.trim(),
          short_name: form.short_name.value.trim(),
          role: form.role.value.trim(),
          main_interest: form.main_interest ? form.main_interest.value.trim() : "",
          avatar_url: avatarUrl,
          location: form.location.value.trim(),
          headline: form.headline.value.trim(),
          hero_summary: form.hero_summary.value.trim(),
          availability_status: form.availability_status.value.trim(),
          availability_active: form.availability_active.checked,
          university: form.university.value.trim(),
          major: form.major.value.trim(),
          semester_info: form.semester_info.value.trim(),
          phone: form.phone.value.trim(),
          about_intro: form.about_intro.value.trim(),
          about_interest: form.about_interest.value.trim(),
          about_goal: form.about_goal.value.trim(),
          cv_summary: form.cv_summary.value.trim(),
          email: form.email.value.trim(),
          github_url: form.github_url.value.trim(),
          github_label: form.github_label.value.trim(),
          linkedin_url: form.linkedin_url.value.trim(),
          linkedin_label: form.linkedin_label.value.trim()
        };

        const result = await window.SupabasePortfolio.upsertProfile(payload);
        await loadAllData();
        if (result && Array.isArray(result._missingColumns) && result._missingColumns.length > 0) {
          showToast(`Profil disimpan, namun kolom (${result._missingColumns.join(", ")}) belum ada di Supabase. Jalankan migration_cv_pdf.sql.`);
        } else {
          showToast("Profil berhasil diperbarui.");
        }
      } catch (err) {
        showToast(`Gagal menyimpan profil: ${err.message}`);
      } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = originalText;
      }
    });
  }

  /* --------------------------------------------------------------------------
     2. Education
     -------------------------------------------------------------------------- */

  function resetEducationForm() {
    const form = document.getElementById("educationForm");
    if (!form) return;
    form.reset();
    form.id.value = "";
    document.getElementById("eduFormTitle").textContent = "Tambah Pendidikan";
  }

  function renderEducationList() {
    const container = document.getElementById("educationList");
    if (!container) return;

    if (!state.education.length) {
      container.innerHTML = `<div class="admin-empty">Belum ada data pendidikan.</div>`;
      return;
    }

    container.innerHTML = state.education
      .map(
        (item) => `
        <div class="admin-list-item">
          <div class="admin-list-info">
            <span class="admin-list-title">${esc(item.degree)} — ${esc(item.institution)}</span>
            <span class="admin-list-meta">${esc(item.period)}${item.location ? ` &middot; ${esc(item.location)}` : ""}</span>
          </div>
          <div class="admin-list-actions">
            <button type="button" class="btn btn--ghost btn--sm" data-edit-edu="${esc(item.id)}">Edit</button>
            <button type="button" class="btn btn--danger" data-delete-edu="${esc(item.id)}">Hapus</button>
          </div>
        </div>`
      )
      .join("");

    container.querySelectorAll("[data-edit-edu]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const item = state.education.find((e) => e.id === btn.getAttribute("data-edit-edu"));
        if (!item) return;
        const form = document.getElementById("educationForm");
        form.id.value = item.id;
        form.institution.value = item.institution || "";
        form.degree.value = item.degree || "";
        form.period.value = item.period || "";
        form.location.value = item.location || "";
        form.description.value = item.description || "";
        document.getElementById("eduFormTitle").textContent = "Edit Pendidikan";
        form.scrollIntoView({ behavior: "smooth", block: "nearest" });
      });
    });

    container.querySelectorAll("[data-delete-edu]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        if (!window.confirm("Hapus data pendidikan ini?")) return;
        try {
          await window.SupabasePortfolio.deleteRow("education", btn.getAttribute("data-delete-edu"));
          await loadAllData();
          resetEducationForm();
          showToast("Data pendidikan dihapus.");
        } catch (err) {
          showToast(`Gagal menghapus: ${err.message}`);
        }
      });
    });
  }

  function initEducationForm() {
    const form = document.getElementById("educationForm");
    const cancelBtn = document.getElementById("eduCancelBtn");
    if (cancelBtn) cancelBtn.addEventListener("click", resetEducationForm);
    if (!form) return;

    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      const submitBtn = form.querySelector('button[type="submit"]');
      submitBtn.disabled = true;

      try {
        await window.SupabasePortfolio.saveRow("education", {
          id: form.id.value || undefined,
          institution: form.institution.value.trim(),
          degree: form.degree.value.trim(),
          period: form.period.value.trim(),
          location: form.location.value.trim(),
          description: form.description.value.trim()
        });
        await loadAllData();
        resetEducationForm();
        showToast("Data pendidikan tersimpan.");
      } catch (err) {
        showToast(`Gagal menyimpan pendidikan: ${err.message}`);
      } finally {
        submitBtn.disabled = false;
      }
    });
  }

  /* --------------------------------------------------------------------------
     3. Skills
     -------------------------------------------------------------------------- */

  function resetSkillForm() {
    const form = document.getElementById("skillForm");
    if (!form) return;
    form.reset();
    form.id.value = "";
    form.sort_order.value = "0";
    document.getElementById("skillFormTitle").textContent = "Tambah Skill";
  }

  function renderSkillsList() {
    const container = document.getElementById("skillsList");
    if (!container) return;

    if (!state.skills.length) {
      container.innerHTML = `<div class="admin-empty">Belum ada data skill.</div>`;
      return;
    }

    container.innerHTML = state.skills
      .map(
        (item) => `
        <div class="admin-list-item">
          <div class="admin-list-info">
            <span class="admin-list-title">${esc(item.name)}</span>
            <span class="admin-list-meta">${esc(item.category)}${item.level ? ` &middot; ${esc(item.level)}` : ""}</span>
          </div>
          <div class="admin-list-actions">
            <button type="button" class="btn btn--ghost btn--sm" data-edit-skill="${esc(item.id)}">Edit</button>
            <button type="button" class="btn btn--danger" data-delete-skill="${esc(item.id)}">Hapus</button>
          </div>
        </div>`
      )
      .join("");

    container.querySelectorAll("[data-edit-skill]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const item = state.skills.find((s) => s.id === btn.getAttribute("data-edit-skill"));
        if (!item) return;
        const form = document.getElementById("skillForm");
        form.id.value = item.id;
        form.name.value = item.name || "";
        form.category.value = item.category || "Frontend";
        form.level.value = item.level || "";
        form.note.value = item.note || "";
        form.sort_order.value = String(item.sort_order ?? 0);
        document.getElementById("skillFormTitle").textContent = "Edit Skill";
        form.scrollIntoView({ behavior: "smooth", block: "nearest" });
      });
    });

    container.querySelectorAll("[data-delete-skill]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        if (!window.confirm("Hapus skill ini?")) return;
        try {
          await window.SupabasePortfolio.deleteRow("skills", btn.getAttribute("data-delete-skill"));
          await loadAllData();
          resetSkillForm();
          showToast("Skill dihapus.");
        } catch (err) {
          showToast(`Gagal menghapus: ${err.message}`);
        }
      });
    });
  }

  function initSkillForm() {
    const form = document.getElementById("skillForm");
    const cancelBtn = document.getElementById("skillCancelBtn");
    if (cancelBtn) cancelBtn.addEventListener("click", resetSkillForm);
    if (!form) return;

    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      const submitBtn = form.querySelector('button[type="submit"]');
      submitBtn.disabled = true;

      try {
        await window.SupabasePortfolio.saveRow("skills", {
          id: form.id.value || undefined,
          name: form.name.value.trim(),
          category: form.category.value,
          level: form.level.value.trim(),
          note: form.note.value.trim(),
          sort_order: Number(form.sort_order.value) || 0
        });
        await loadAllData();
        resetSkillForm();
        showToast("Skill berhasil disimpan.");
      } catch (err) {
        showToast(`Gagal menyimpan skill: ${err.message}`);
      } finally {
        submitBtn.disabled = false;
      }
    });
  }

  /* --------------------------------------------------------------------------
     4. Projects (with Screenshot Upload to Supabase Storage)
     -------------------------------------------------------------------------- */

  function updateProjectImagePreview(url) {
    const wrap = document.getElementById("projImagePreviewWrap");
    const img = document.getElementById("projImagePreview");
    if (!wrap || !img) return;
    if (url) {
      const resolved =
        url.startsWith("http") || url.startsWith("blob:") || url.startsWith("../")
          ? url
          : `../${url}`;
      img.src = resolved;
      wrap.classList.remove("is-hidden");
    } else {
      img.src = "";
      wrap.classList.add("is-hidden");
    }
  }

  function resetProjectForm() {
    const form = document.getElementById("projectForm");
    if (!form) return;
    form.reset();
    form.id.value = "";
    form.featured.checked = true;
    form.sort_order.value = "0";
    const fileInput = document.getElementById("proj_image_file");
    if (fileInput) fileInput.value = "";
    updateProjectImagePreview("");
    document.getElementById("projectFormTitle").textContent = "Tambah Project";
  }

  function renderProjectsList() {
    const container = document.getElementById("projectsList");
    if (!container) return;

    if (!state.projects.length) {
      container.innerHTML = `<div class="admin-empty">Belum ada data project.</div>`;
      return;
    }

    container.innerHTML = state.projects
      .map((item) => {
        const techs = Array.isArray(item.technologies) ? item.technologies.join(", ") : "";
        return `
          <div class="admin-list-item">
            <div class="admin-list-info">
              <span class="admin-list-title">${esc(item.title)}</span>
              <span class="admin-list-meta">${esc(item.subtitle || "Project")}${techs ? ` &middot; ${esc(techs)}` : ""}</span>
            </div>
            <div class="admin-list-actions">
              <button type="button" class="btn btn--ghost btn--sm" data-edit-proj="${esc(item.id)}">Edit</button>
              <button type="button" class="btn btn--danger" data-delete-proj="${esc(item.id)}">Hapus</button>
            </div>
          </div>`;
      })
      .join("");

    container.querySelectorAll("[data-edit-proj]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const item = state.projects.find((p) => p.id === btn.getAttribute("data-edit-proj"));
        if (!item) return;
        const form = document.getElementById("projectForm");
        form.id.value = item.id;
        form.title.value = item.title || "";
        form.subtitle.value = item.subtitle || "";
        form.description.value = item.description || "";
        form.note.value = item.note || "";
        form.technologies.value = Array.isArray(item.technologies) ? item.technologies.join(", ") : "";
        form.features.value = Array.isArray(item.features) ? item.features.join("\n") : "";
        form.github_url.value = item.github_url || "";
        form.demo_url.value = item.demo_url || "";
        form.image_url.value = item.image_url || "";
        form.featured.checked = item.featured !== false;
        form.sort_order.value = String(item.sort_order ?? 0);
        updateProjectImagePreview(item.image_url || "");
        document.getElementById("projectFormTitle").textContent = "Edit Project";
        form.scrollIntoView({ behavior: "smooth", block: "nearest" });
      });
    });

    container.querySelectorAll("[data-delete-proj]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        if (!window.confirm("Hapus project ini?")) return;
        try {
          await window.SupabasePortfolio.deleteRow("projects", btn.getAttribute("data-delete-proj"));
          await loadAllData();
          resetProjectForm();
          showToast("Project dihapus.");
        } catch (err) {
          showToast(`Gagal menghapus: ${err.message}`);
        }
      });
    });
  }

  function initProjectForm() {
    const form = document.getElementById("projectForm");
    const cancelBtn = document.getElementById("projCancelBtn");
    const fileInput = document.getElementById("proj_image_file");
    const urlInput = document.getElementById("proj_image_url");

    if (cancelBtn) cancelBtn.addEventListener("click", resetProjectForm);

    if (fileInput) {
      fileInput.addEventListener("change", () => {
        const file = fileInput.files && fileInput.files[0];
        if (file) {
          updateProjectImagePreview(URL.createObjectURL(file));
        }
      });
    }

    if (urlInput) {
      urlInput.addEventListener("input", () => {
        updateProjectImagePreview(urlInput.value.trim());
      });
    }

    if (!form) return;

    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      const submitBtn = document.getElementById("projSubmitBtn");
      submitBtn.disabled = true;
      const originalText = submitBtn.textContent;
      submitBtn.textContent = "Menyimpan...";

      try {
        let imageUrl = form.image_url.value.trim();
        const file = fileInput && fileInput.files && fileInput.files[0];

        if (file) {
          submitBtn.textContent = "Mengunggah gambar...";
          imageUrl = await window.SupabasePortfolio.uploadProjectImage(file);
        }

        const technologies = form.technologies.value
          .split(",")
          .map((t) => t.trim())
          .filter(Boolean);

        const features = form.features.value
          .split("\n")
          .map((f) => f.trim())
          .filter(Boolean);

        await window.SupabasePortfolio.saveRow("projects", {
          id: form.id.value || undefined,
          title: form.title.value.trim(),
          subtitle: form.subtitle.value.trim(),
          description: form.description.value.trim(),
          note: form.note.value.trim(),
          technologies,
          features,
          github_url: form.github_url.value.trim(),
          demo_url: form.demo_url.value.trim(),
          image_url: imageUrl,
          featured: form.featured.checked,
          sort_order: Number(form.sort_order.value) || 0
        });

        await loadAllData();
        resetProjectForm();
        showToast("Project berhasil disimpan.");
      } catch (err) {
        showToast(`Gagal menyimpan project: ${err.message}`);
      } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = originalText;
      }
    });
  }

  /* --------------------------------------------------------------------------
     5. Experience
     -------------------------------------------------------------------------- */

  function resetExperienceForm() {
    const form = document.getElementById("experienceForm");
    if (!form) return;
    form.reset();
    form.id.value = "";
    form.sort_order.value = "0";
    document.getElementById("expFormTitle").textContent = "Tambah Pengalaman";
  }

  function renderExperienceList() {
    const container = document.getElementById("experienceList");
    if (!container) return;

    if (!state.experiences.length) {
      container.innerHTML = `<div class="admin-empty">Belum ada data pengalaman.</div>`;
      return;
    }

    container.innerHTML = state.experiences
      .map(
        (item) => `
        <div class="admin-list-item">
          <div class="admin-list-info">
            <span class="admin-list-title">${esc(item.role)} — ${esc(item.organization)}</span>
            <span class="admin-list-meta">${esc(item.period)}</span>
          </div>
          <div class="admin-list-actions">
            <button type="button" class="btn btn--ghost btn--sm" data-edit-exp="${esc(item.id)}">Edit</button>
            <button type="button" class="btn btn--danger" data-delete-exp="${esc(item.id)}">Hapus</button>
          </div>
        </div>`
      )
      .join("");

    container.querySelectorAll("[data-edit-exp]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const item = state.experiences.find((e) => e.id === btn.getAttribute("data-edit-exp"));
        if (!item) return;
        const form = document.getElementById("experienceForm");
        form.id.value = item.id;
        form.role.value = item.role || "";
        form.organization.value = item.organization || "";
        form.period.value = item.period || "";
        form.description.value = item.description || "";
        form.sort_order.value = String(item.sort_order ?? 0);
        document.getElementById("expFormTitle").textContent = "Edit Pengalaman";
        form.scrollIntoView({ behavior: "smooth", block: "nearest" });
      });
    });

    container.querySelectorAll("[data-delete-exp]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        if (!window.confirm("Hapus pengalaman ini?")) return;
        try {
          await window.SupabasePortfolio.deleteRow("experiences", btn.getAttribute("data-delete-exp"));
          await loadAllData();
          resetExperienceForm();
          showToast("Pengalaman dihapus.");
        } catch (err) {
          showToast(`Gagal menghapus: ${err.message}`);
        }
      });
    });
  }

  function initExperienceForm() {
    const form = document.getElementById("experienceForm");
    const cancelBtn = document.getElementById("expCancelBtn");
    if (cancelBtn) cancelBtn.addEventListener("click", resetExperienceForm);
    if (!form) return;

    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      const submitBtn = form.querySelector('button[type="submit"]');
      submitBtn.disabled = true;

      try {
        await window.SupabasePortfolio.saveRow("experiences", {
          id: form.id.value || undefined,
          role: form.role.value.trim(),
          organization: form.organization.value.trim(),
          period: form.period.value.trim(),
          description: form.description.value.trim(),
          sort_order: Number(form.sort_order.value) || 0
        });
        await loadAllData();
        resetExperienceForm();
        showToast("Pengalaman berhasil disimpan.");
      } catch (err) {
        showToast(`Gagal menyimpan pengalaman: ${err.message}`);
      } finally {
        submitBtn.disabled = false;
      }
    });
  }

  /* --------------------------------------------------------------------------
     6. CV Management (Manual PDF Upload & Auto A4 Preview)
     -------------------------------------------------------------------------- */

  function syncCvModeUi(mode, pdfUrl) {
    const isPdf = mode === "pdf";
    const pdfFields = document.getElementById("cvPdfFields");
    const clearBtn = document.getElementById("clearCvPdfBtn");
    const printBtn = document.getElementById("adminPrintCvBtn");
    const previewTitle = document.getElementById("adminCvPreviewTitle");

    document.querySelectorAll(".cv-mode-card").forEach((card) => {
      const radio = card.querySelector('input[name="cv_mode"]');
      card.classList.toggle("is-selected", Boolean(radio && radio.checked));
    });

    if (pdfFields) {
      pdfFields.classList.toggle("is-hidden", !isPdf);
    }

    if (clearBtn) {
      clearBtn.classList.toggle("is-hidden", !isPdf || !pdfUrl);
    }

    if (printBtn) {
      printBtn.textContent = isPdf ? "Download PDF" : "Download CV PDF (A4)";
      printBtn.disabled = isPdf && !pdfUrl;
    }

    if (previewTitle) {
      previewTitle.textContent = isPdf
        ? "Live Preview CV (PDF Manual)"
        : "Live Preview CV (Format A4)";
    }
  }

  function populateCvSettingsForm(profile) {
    const form = document.getElementById("cvSettingsForm");
    if (!form || !profile) return;

    const mode = profile.cv_mode === "pdf" ? "pdf" : "auto";
    const pdfUrl = (profile.cv_pdf_url || "").trim();

    form.querySelectorAll('input[name="cv_mode"]').forEach((radio) => {
      radio.checked = radio.value === mode;
    });

    if (form.cv_pdf_url) {
      form.cv_pdf_url.value = pdfUrl;
    }

    const fileInput = document.getElementById("cv_pdf_file");
    if (fileInput) fileInput.value = "";

    syncCvModeUi(mode, pdfUrl);
  }

  function renderAdminCvPreview(overrideProfile) {
    const areaEl = document.getElementById("cv-print-area");
    if (!areaEl || !window.CVRenderer) return;
    const data = overrideProfile
      ? { ...state, profile: { ...state.profile, ...overrideProfile } }
      : state;
    window.CVRenderer.renderCvArea(areaEl, data);
  }

  function initCvSettingsForm() {
    const form = document.getElementById("cvSettingsForm");
    const fileInput = document.getElementById("cv_pdf_file");
    const urlInput = document.getElementById("cv_pdf_url");
    const clearBtn = document.getElementById("clearCvPdfBtn");
    const saveBtn = document.getElementById("saveCvSettingsBtn");
    if (!form) return;

    const getSelectedMode = () => {
      const checked = form.querySelector('input[name="cv_mode"]:checked');
      return checked ? checked.value : "auto";
    };

    form.querySelectorAll('input[name="cv_mode"]').forEach((radio) => {
      radio.addEventListener("change", () => {
        const mode = getSelectedMode();
        const url = urlInput ? urlInput.value.trim() : "";
        syncCvModeUi(mode, url);
        renderAdminCvPreview({ cv_mode: mode, cv_pdf_url: url });
      });
    });

    if (urlInput) {
      urlInput.addEventListener("input", () => {
        const mode = getSelectedMode();
        const url = urlInput.value.trim();
        syncCvModeUi(mode, url);
        renderAdminCvPreview({ cv_mode: mode, cv_pdf_url: url });
      });
    }

    if (fileInput) {
      fileInput.addEventListener("change", () => {
        const file = fileInput.files && fileInput.files[0];
        if (!file) return;
        const pdfRadio = form.querySelector('input[name="cv_mode"][value="pdf"]');
        if (pdfRadio) pdfRadio.checked = true;
        const previewBlobUrl = URL.createObjectURL(file);
        syncCvModeUi("pdf", previewBlobUrl);
        renderAdminCvPreview({ cv_mode: "pdf", cv_pdf_url: previewBlobUrl });
      });
    }

    if (clearBtn) {
      clearBtn.addEventListener("click", async () => {
        if (!window.confirm("Hapus file PDF CV dari pengaturan aktif?")) return;
        clearBtn.disabled = true;
        try {
          if (fileInput) fileInput.value = "";
          if (urlInput) urlInput.value = "";
          await window.SupabasePortfolio.saveCvSettings({
            cv_mode: getSelectedMode(),
            cv_pdf_url: ""
          });
          await loadAllData();
          showToast("File PDF CV dihapus dari pengaturan.");
        } catch (err) {
          showToast(`Gagal menghapus PDF: ${err.message}`);
        } finally {
          clearBtn.disabled = false;
        }
      });
    }

    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      if (saveBtn) {
        saveBtn.disabled = true;
        saveBtn.textContent = "Menyimpan...";
      }

      try {
        const mode = getSelectedMode();
        let pdfUrl = urlInput ? urlInput.value.trim() : "";
        const file = fileInput && fileInput.files && fileInput.files[0];

        if (mode === "pdf" && file) {
          if (saveBtn) saveBtn.textContent = "Mengunggah PDF...";
          pdfUrl = await window.SupabasePortfolio.uploadCvPdf(file);
        }

        if (mode === "pdf" && !pdfUrl) {
          showToast("Silakan pilih file PDF atau isi URL/path PDF terlebih dahulu.");
          return;
        }

        await window.SupabasePortfolio.saveCvSettings({
          cv_mode: mode,
          cv_pdf_url: pdfUrl
        });

        await loadAllData();
        showToast("Pengaturan CV berhasil disimpan.");
      } catch (err) {
        showToast(`Gagal menyimpan pengaturan CV: ${err.message}`);
      } finally {
        if (saveBtn) {
          saveBtn.disabled = false;
          saveBtn.textContent = "Simpan Pengaturan CV";
        }
      }
    });
  }

  /* ==========================================================================
     Bootstrap
     ========================================================================== */

  async function initDashboard() {
    const session = await window.AdminAuth.requireAdminSession();
    if (!session) return;

    document.getElementById("adminLoading").classList.add("is-hidden");
    document.getElementById("adminShell").classList.remove("is-hidden");

    const emailLabel = document.getElementById("adminEmailLabel");
    if (emailLabel && session.user) {
      emailLabel.textContent = session.user.email || "";
    }

    initNavigation();
    initProfileForm();
    initEducationForm();
    initSkillForm();
    initProjectForm();
    initExperienceForm();
    initCvSettingsForm();

    const logoutBtn = document.getElementById("logoutBtn");
    if (logoutBtn) logoutBtn.addEventListener("click", window.AdminAuth.handleLogout);

    const refreshBtn = document.getElementById("refreshDataBtn");
    if (refreshBtn) {
      refreshBtn.addEventListener("click", async () => {
        try {
          await loadAllData();
          showToast("Data berhasil dimuat ulang.");
        } catch (err) {
          showToast(`Gagal memuat ulang: ${err.message}`);
        }
      });
    }

    const printBtn = document.getElementById("adminPrintCvBtn");
    if (printBtn) {
      printBtn.addEventListener("click", () => {
        const mode = state.profile && state.profile.cv_mode;
        const pdfUrl =
          window.CVRenderer &&
          window.CVRenderer.resolvePdfUrl(state.profile && state.profile.cv_pdf_url);
        if (mode === "pdf" && pdfUrl) {
          window.CVRenderer.downloadPdfFile(pdfUrl, state.profile && state.profile.full_name);
        } else {
          window.print();
        }
      });
    }

    try {
      await loadAllData();
    } catch (err) {
      showToast(`Gagal memuat data awal: ${err.message}`);
    }
  }

  document.addEventListener("DOMContentLoaded", () => {
    if (document.body.getAttribute("data-page") === "admin-dashboard") {
      initDashboard();
    }
  });
})();
