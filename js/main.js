/**
 * Main Public Portfolio Script
 * Handles navigation, data hydration, and dynamic rendering for
 * Home, About, Projects, and Contact pages.
 */

(function () {
  "use strict";

  const SKILL_CATEGORY_ORDER = ["Frontend", "Backend & Database", "Tools"];

  function escapeHtml(value) {
    return String(value ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function isValidHttpUrl(url) {
    if (!url || typeof url !== "string") return false;
    const trimmed = url.trim();
    if (!trimmed || trimmed.includes("[") || trimmed.includes("]")) return false;
    return /^https?:\/\//i.test(trimmed);
  }

  function showToast(message) {
    const toast = document.getElementById("toast");
    if (!toast) return;
    toast.textContent = message;
    toast.classList.add("is-visible");
    window.clearTimeout(toast._timer);
    toast._timer = window.setTimeout(() => {
      toast.classList.remove("is-visible");
    }, 2600);
  }

  /**
   * Unified data loader.
   * Tahap 1 uses window.PORTFOLIO_DEFAULT_DATA.
   * Tahap 2 will plug window.SupabasePortfolio.fetchPublicData() here.
   */
  async function getPortfolioData() {
    if (
      window.SupabasePortfolio &&
      typeof window.SupabasePortfolio.fetchPublicData === "function"
    ) {
      try {
        const remote = await window.SupabasePortfolio.fetchPublicData();
        if (remote) return remote;
      } catch (err) {
        console.warn("Gagal memuat data Supabase, menggunakan fallback lokal:", err);
      }
    }
    return window.PORTFOLIO_DEFAULT_DATA;
  }

  function initNavbar() {
    const toggle = document.getElementById("navToggle");
    const nav = document.getElementById("navLinks");
    if (!toggle || !nav) return;

    const closeMenu = () => {
      nav.classList.remove("is-open");
      toggle.setAttribute("aria-expanded", "false");
    };

    toggle.addEventListener("click", () => {
      const isOpen = nav.classList.toggle("is-open");
      toggle.setAttribute("aria-expanded", String(isOpen));
    });

    nav.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", closeMenu);
    });

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape") closeMenu();
    });

    document.addEventListener("click", (event) => {
      if (!nav.contains(event.target) && !toggle.contains(event.target)) {
        closeMenu();
      }
    });
  }

  function setFooterYear() {
    const yearEl = document.getElementById("footerYear");
    if (yearEl) {
      yearEl.textContent = String(new Date().getFullYear());
    }
  }

  function bindProfileFields(profile) {
    if (!profile) return;
    document.querySelectorAll("[data-bind]").forEach((el) => {
      const key = el.getAttribute("data-bind");
      if (!key) return;
      if (key === "main_interest") {
        el.textContent = (profile.main_interest || "").trim() || profile.role || "";
        return;
      }
      if (Object.prototype.hasOwnProperty.call(profile, key)) {
        el.textContent = profile[key] || "";
      }
    });

    const badge = document.getElementById("availabilityBadge");
    if (badge && profile.availability_active === false) {
      badge.style.display = "none";
    }

    renderProfileAvatar(profile);
  }

  function renderProfileAvatar(profile) {
    const rawUrl = (profile && profile.avatar_url ? String(profile.avatar_url) : "").trim();
    const isValid = Boolean(rawUrl && !/\[[^\]]+\]/.test(rawUrl));
    const altText =
      profile && profile.full_name && !/\[[^\]]+\]/.test(profile.full_name)
        ? `Foto ${profile.full_name}`
        : "Foto Profil";

    const heroLayout = document.getElementById("heroLayout");
    const heroWrap = document.getElementById("heroAvatarWrap");
    const heroImg = document.getElementById("heroAvatarImg");
    const aboutWrap = document.getElementById("aboutAvatarWrap");
    const aboutImg = document.getElementById("aboutAvatarImg");

    const applyAvatar = (wrap, img, onFail) => {
      if (!wrap || !img) return;
      if (!isValid) {
        wrap.classList.add("is-hidden");
        img.removeAttribute("src");
        if (onFail) onFail();
        return;
      }
      img.alt = altText;
      img.onerror = () => {
        wrap.classList.add("is-hidden");
        if (onFail) onFail();
      };
      img.src = rawUrl;
      wrap.classList.remove("is-hidden");
    };

    if (heroLayout) {
      heroLayout.classList.toggle("has-avatar", isValid);
    }
    applyAvatar(heroWrap, heroImg, () => {
      if (heroLayout) heroLayout.classList.remove("has-avatar");
    });
    applyAvatar(aboutWrap, aboutImg);
  }

  function renderSkills(skills) {
    const container = document.getElementById("skillsContainer");
    if (!container || !Array.isArray(skills)) return;

    const grouped = new Map();
    SKILL_CATEGORY_ORDER.forEach((cat) => grouped.set(cat, []));

    skills.forEach((skill) => {
      const cat = skill.category || "Lainnya";
      if (!grouped.has(cat)) grouped.set(cat, []);
      grouped.get(cat).push(skill);
    });

    const html = [];
    grouped.forEach((items, category) => {
      if (!items.length) return;
      const itemsHtml = items
        .map(
          (item) => `
          <li class="skill-item">
            <div class="skill-item-top">
              <span class="skill-name">${escapeHtml(item.name)}</span>
              ${item.level ? `<span class="skill-level">${escapeHtml(item.level)}</span>` : ""}
            </div>
            ${item.note ? `<p class="skill-note">${escapeHtml(item.note)}</p>` : ""}
          </li>`
        )
        .join("");

      html.push(`
        <div class="skill-group">
          <div class="skill-group-header">
            <h3 class="skill-group-title">${escapeHtml(category)}</h3>
            <span class="skill-count">${items.length} item</span>
          </div>
          <ul class="skill-list">${itemsHtml}</ul>
        </div>
      `);
    });

    container.innerHTML = html.join("");
  }

  function buildProjectCardHtml(project) {
    const techs = Array.isArray(project.technologies) ? project.technologies : [];
    const features = Array.isArray(project.features) ? project.features : [];

    const hasGithub = isValidHttpUrl(project.github_url);
    const hasDemo = isValidHttpUrl(project.demo_url);

    const githubBtn = hasGithub
      ? `<a href="${escapeHtml(project.github_url)}" target="_blank" rel="noopener noreferrer" class="btn btn--ghost">GitHub Repository</a>`
      : `<span class="btn btn--ghost btn--disabled" aria-disabled="true">GitHub (Belum ditautkan)</span>`;

    const demoBtn = hasDemo
      ? `<a href="${escapeHtml(project.demo_url)}" target="_blank" rel="noopener noreferrer" class="btn btn--primary">Live Demo</a>`
      : "";

    const featuresHtml = features.length
      ? `
        <div>
          <div class="project-features-title">Fitur Utama</div>
          <ul class="project-features">
            ${features.map((feat) => `<li>${escapeHtml(feat)}</li>`).join("")}
          </ul>
        </div>`
      : "";

    const noteHtml = project.note
      ? `<p class="project-note">${escapeHtml(project.note)}</p>`
      : "";

    const imageSrc =
      project.image_url || "assets/images/projects/course-project-placeholder.svg";

    return `
      <article class="project-card">
        <div class="project-media">
          <img src="${escapeHtml(imageSrc)}" alt="Tampilan ${escapeHtml(project.title)}" loading="lazy" />
        </div>
        <div class="project-body">
          <div>
            ${project.subtitle ? `<span class="project-subtitle">${escapeHtml(project.subtitle)}</span>` : ""}
            <h3 class="project-title">${escapeHtml(project.title)}</h3>
          </div>
          <p class="project-desc">${escapeHtml(project.description)}</p>
          ${noteHtml}
          ${featuresHtml}
          <div class="tech-tags">
            ${techs.map((t) => `<span class="tech-tag">${escapeHtml(t)}</span>`).join("")}
          </div>
          <div class="project-links">
            ${githubBtn}
            ${demoBtn}
          </div>
        </div>
      </article>
    `;
  }

  function renderProjects(projects) {
    const featuredContainer = document.getElementById("featuredProjectsContainer");
    const allContainer = document.getElementById("projectsContainer");
    if (!Array.isArray(projects)) return;

    if (featuredContainer) {
      const featured = projects.filter((p) => p.featured !== false).slice(0, 2);
      featuredContainer.innerHTML = featured.map(buildProjectCardHtml).join("");
    }

    if (allContainer) {
      allContainer.innerHTML = projects.map(buildProjectCardHtml).join("");
    }
  }

  function renderEducation(educationList, profile) {
    const container = document.getElementById("educationContainer");
    if (!container || !Array.isArray(educationList)) return;

    const prof = profile || {};
    const isPh = (v) => typeof v === "string" && /\[[^\]]+\]/.test(v);
    const hasRealProf = Boolean(prof.full_name && !isPh(prof.full_name));
    const hasRealEdu = educationList.some((e) => e && e.institution && !isPh(e.institution));
    const hasRealUni = Boolean(prof.university && !isPh(prof.university));

    let list = educationList;
    if (hasRealProf || hasRealEdu || hasRealUni) {
      list = educationList
        .filter((e) => !(isPh(e.institution) && (isPh(e.period) || isPh(e.location)) && (hasRealEdu || hasRealUni)))
        .map((e) => ({
          institution: !isPh(e.institution) ? e.institution : (hasRealUni ? prof.university : ""),
          degree: !isPh(e.degree) ? e.degree : (!isPh(prof.major) ? prof.major : ""),
          period: !isPh(e.period) ? e.period : "",
          location: !isPh(e.location) ? e.location : (!isPh(prof.location) ? prof.location : ""),
          description: !isPh(e.description) ? e.description : ""
        }))
        .filter((e) => e.institution || e.degree);

      if (list.length === 0 && hasRealUni) {
        list = [{
          institution: prof.university,
          degree: !isPh(prof.major) ? prof.major : "",
          period: !isPh(prof.semester_info) ? prof.semester_info : "",
          location: !isPh(prof.location) ? prof.location : "",
          description: ""
        }];
      }
    }

    container.innerHTML = list
      .map(
        (edu) => `
        <article class="timeline-card">
          <div class="timeline-top">
            <h3 class="timeline-title">${escapeHtml(edu.degree || edu.institution)}</h3>
            ${edu.period ? `<span class="timeline-period">${escapeHtml(edu.period)}</span>` : ""}
          </div>
          <div class="timeline-org">
            ${escapeHtml(edu.institution)}${edu.location ? ` &middot; ${escapeHtml(edu.location)}` : ""}
          </div>
          ${edu.description ? `<p class="timeline-desc">${escapeHtml(edu.description)}</p>` : ""}
        </article>`
      )
      .join("");
  }

  function renderExperiences(experiences) {
    const section = document.getElementById("experienceSection");
    const container = document.getElementById("experienceContainer");
    if (!container) return;

    const isPh = (v) => typeof v === "string" && /\[[^\]]+\]/.test(v);
    const list = (Array.isArray(experiences) ? experiences : []).filter((exp) => {
      if (!exp) return false;
      if (exp.is_placeholder === true) return false;
      if (!exp.role || isPh(exp.role)) return false;
      if (exp.organization && isPh(exp.organization)) return false;
      return true;
    });

    if (list.length === 0) {
      if (section) section.classList.add("is-hidden");
      container.innerHTML = "";
      return;
    }

    if (section) section.classList.remove("is-hidden");
    container.innerHTML = list
      .map(
        (exp) => `
        <article class="timeline-card">
          <div class="timeline-top">
            <h3 class="timeline-title">${escapeHtml(exp.role)}</h3>
            ${exp.period ? `<span class="timeline-period">${escapeHtml(exp.period)}</span>` : ""}
          </div>
          ${exp.organization ? `<div class="timeline-org">${escapeHtml(exp.organization)}</div>` : ""}
          ${exp.description ? `<p class="timeline-desc">${escapeHtml(exp.description)}</p>` : ""}
        </article>`
      )
      .join("");
  }

  function renderContact(profile) {
    const container = document.getElementById("contactGrid");
    if (!container || !profile) return;

    const emailIsPlaceholder =
      !profile.email || profile.email.includes("[") || profile.email.includes("]");
    const githubValid = isValidHttpUrl(profile.github_url);
    const linkedinValid = isValidHttpUrl(profile.linkedin_url);

    container.innerHTML = `
      <div class="contact-card">
        <span class="contact-card-label">Email</span>
        <div class="contact-card-value">${escapeHtml(profile.email)}</div>
        <div class="contact-card-actions">
          <a href="${emailIsPlaceholder ? "#" : `mailto:${escapeHtml(profile.email)}`}" class="btn btn--primary ${emailIsPlaceholder ? "btn--disabled" : ""}" ${emailIsPlaceholder ? 'aria-disabled="true"' : ""}>
            Kirim Email
          </a>
          <button type="button" class="btn btn--ghost" id="copyEmailBtn">Salin Email</button>
        </div>
      </div>

      <div class="contact-card">
        <span class="contact-card-label">GitHub</span>
        <div class="contact-card-value">${escapeHtml(profile.github_label || profile.github_url)}</div>
        <div class="contact-card-actions">
          <a href="${githubValid ? escapeHtml(profile.github_url) : "#"}" target="_blank" rel="noopener noreferrer" class="btn btn--secondary ${githubValid ? "" : "btn--disabled"}" ${githubValid ? "" : 'aria-disabled="true"'}>
            Buka Profil GitHub
          </a>
        </div>
      </div>

      <div class="contact-card">
        <span class="contact-card-label">LinkedIn</span>
        <div class="contact-card-value">${escapeHtml(profile.linkedin_label || profile.linkedin_url)}</div>
        <div class="contact-card-actions">
          <a href="${linkedinValid ? escapeHtml(profile.linkedin_url) : "#"}" target="_blank" rel="noopener noreferrer" class="btn btn--secondary ${linkedinValid ? "" : "btn--disabled"}" ${linkedinValid ? "" : 'aria-disabled="true"'}>
            Buka Profil LinkedIn
          </a>
        </div>
      </div>

      <div class="contact-card">
        <span class="contact-card-label">Lokasi &amp; Ketersediaan</span>
        <div class="contact-card-value">${escapeHtml(profile.location)}</div>
        <p>${escapeHtml(profile.availability_status)}</p>
        <div class="contact-card-actions">
          <a href="cv.html" class="btn btn--ghost">Lihat CV Digital</a>
        </div>
      </div>
    `;

    const copyBtn = document.getElementById("copyEmailBtn");
    if (copyBtn) {
      copyBtn.addEventListener("click", async () => {
        try {
          await navigator.clipboard.writeText(profile.email || "");
          showToast("Alamat email disalin ke clipboard.");
        } catch {
          showToast("Tidak dapat menyalin otomatis. Silakan salin manual.");
        }
      });
    }
  }

  async function init() {
    initNavbar();
    setFooterYear();

    const data = await getPortfolioData();
    if (!data) return;

    bindProfileFields(data.profile);
    renderSkills(data.skills);
    renderProjects(data.projects);
    renderEducation(data.education, data.profile);
    renderExperiences(data.experiences);
    renderContact(data.profile);
  }

  window.PortfolioApp = {
    getPortfolioData,
    escapeHtml,
    showToast
  };

  document.addEventListener("DOMContentLoaded", init);
})();
