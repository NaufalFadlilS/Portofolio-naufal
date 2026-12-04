/**
 * Digital CV Renderer & PDF Controller
 * Shared by both public cv.html and admin/dashboard.html.
 * Supports two modes configured from Admin Dashboard:
 * 1. "pdf"  — Displays & downloads a manually uploaded/linked PDF CV.
 * 2. "auto" — Auto-generates an A4 HTML/CSS CV from Supabase data with print-to-PDF.
 */

(function () {
  "use strict";

  const SKILL_CATEGORY_ORDER = ["Frontend", "Backend & Database", "Tools"];

  function esc(val) {
    if (window.PortfolioApp && typeof window.PortfolioApp.escapeHtml === "function") {
      return window.PortfolioApp.escapeHtml(val);
    }
    return String(val ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function isPlaceholder(val) {
    if (val == null) return false;
    return /\[[^\]]+\]/.test(String(val));
  }

  function isValidHttpUrl(url) {
    if (!url || typeof url !== "string") return false;
    const trimmed = url.trim();
    if (!trimmed || isPlaceholder(trimmed)) return false;
    return /^https?:\/\//i.test(trimmed);
  }

  function resolvePdfUrl(rawUrl) {
    if (!rawUrl || typeof rawUrl !== "string") return "";
    const trimmed = rawUrl.trim();
    if (!trimmed || isPlaceholder(trimmed)) return "";
    if (/^(https?:\/\/|blob:|data:|\/)/i.test(trimmed)) {
      return trimmed;
    }
    const isAdminPage =
      typeof document !== "undefined" &&
      document.body &&
      document.body.getAttribute("data-page") === "admin-dashboard";
    if (isAdminPage && !trimmed.startsWith("../")) {
      return `../${trimmed}`;
    }
    return trimmed;
  }

  async function downloadPdfFile(pdfUrl, fullName) {
    if (!pdfUrl) return;
    const cleanName =
      fullName && !isPlaceholder(fullName)
        ? fullName
            .trim()
            .replace(/[^a-zA-Z0-9\s-_]/g, "")
            .replace(/\s+/g, "-")
        : "Portfolio";
    const filename = `CV-${cleanName || "Portfolio"}.pdf`;

    try {
      const response = await fetch(pdfUrl);
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const blob = await response.blob();
      const objectUrl = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = objectUrl;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(objectUrl), 10000);
    } catch {
      window.open(pdfUrl, "_blank", "noopener,noreferrer");
    }
  }

  function normalizeExternalUrl(url, label) {
    if (isValidHttpUrl(url)) return url.trim();
    if (typeof label === "string") {
      const clean = label.trim();
      if (clean && !isPlaceholder(clean) && /^(www\.)?(github\.com|linkedin\.com)\//i.test(clean)) {
        return `https://${clean}`;
      }
    }
    return "";
  }

  function formatUrlLabel(url, explicitLabel) {
    const raw =
      typeof explicitLabel === "string" && explicitLabel.trim() && !isPlaceholder(explicitLabel)
        ? explicitLabel.trim()
        : url
          ? String(url).trim()
          : "";
    if (!raw) return "";
    return raw
      .replace(/^https?:\/\/(www\.)?/i, "")
      .replace(/\/+$/, "");
  }

  function resolveEducationList(education, profile, hasRealProfile) {
    const rawList = Array.isArray(education) ? education : [];
    const hasRealEduRow = rawList.some((e) => e && e.institution && !isPlaceholder(e.institution));
    const hasRealProfUni = Boolean(profile.university && !isPlaceholder(profile.university));

    if (!hasRealProfile && !hasRealEduRow && !hasRealProfUni) {
      return rawList;
    }

    const cleaned = rawList
      .filter((edu) => {
        if (!edu) return false;
        if (
          isPlaceholder(edu.institution) &&
          (isPlaceholder(edu.period) || isPlaceholder(edu.location)) &&
          (hasRealEduRow || hasRealProfUni)
        ) {
          return false;
        }
        return true;
      })
      .map((edu) => {
        const institution = !isPlaceholder(edu.institution)
          ? (edu.institution || "").trim()
          : hasRealProfUni
            ? profile.university.trim()
            : "";

        const degree = !isPlaceholder(edu.degree)
          ? (edu.degree || "").trim()
          : !isPlaceholder(profile.major)
            ? (profile.major || "").trim()
            : "";

        const period = !isPlaceholder(edu.period) ? (edu.period || "").trim() : "";

        const location = !isPlaceholder(edu.location)
          ? (edu.location || "").trim()
          : !isPlaceholder(profile.location)
            ? (profile.location || "").trim()
            : "";

        const description = !isPlaceholder(edu.description) ? (edu.description || "").trim() : "";

        return { institution, degree, period, location, description };
      })
      .filter((edu) => edu.institution || edu.degree);

    if (cleaned.length === 0 && hasRealProfUni) {
      return [
        {
          institution: profile.university.trim(),
          degree: !isPlaceholder(profile.major) ? (profile.major || "").trim() : "",
          period: !isPlaceholder(profile.semester_info) ? (profile.semester_info || "").trim() : "",
          location: !isPlaceholder(profile.location) ? (profile.location || "").trim() : "",
          description: ""
        }
      ];
    }

    return cleaned;
  }

  function resolveProjectsList(projects, hasRealProfile) {
    const rawList = Array.isArray(projects) ? projects : [];
    const hasRealProject = rawList.some((p) => p && p.title && !isPlaceholder(p.title));
    if (!hasRealProfile && !hasRealProject) return rawList;

    return rawList.filter((proj) => {
      if (!proj || !proj.title) return false;
      if (isPlaceholder(proj.title) && (hasRealProfile || hasRealProject)) return false;
      return true;
    });
  }

  function resolveExperiencesList(experiences) {
    const rawList = Array.isArray(experiences) ? experiences : [];
    return rawList.filter((exp) => {
      if (!exp) return false;
      if (exp.is_placeholder === true) return false;
      if (!exp.role || isPlaceholder(exp.role)) return false;
      if (exp.organization && isPlaceholder(exp.organization)) return false;
      return true;
    });
  }

  function buildContactParts(profile, hasRealProfile) {
    const parts = [];

    if (profile.location && (!hasRealProfile || !isPlaceholder(profile.location))) {
      parts.push(`<span class="cv-contact-item">${esc(profile.location)}</span>`);
    }

    if (profile.email) {
      if (!isPlaceholder(profile.email)) {
        const email = profile.email.trim();
        parts.push(`<a class="cv-contact-item" href="mailto:${esc(email)}">${esc(email)}</a>`);
      } else if (!hasRealProfile) {
        parts.push(`<span class="cv-contact-item">${esc(profile.email)}</span>`);
      }
    }

    if (profile.phone && (!hasRealProfile || !isPlaceholder(profile.phone))) {
      parts.push(`<span class="cv-contact-item">${esc(profile.phone)}</span>`);
    }

    const ghUrl = normalizeExternalUrl(profile.github_url, profile.github_label);
    if (ghUrl) {
      const ghLabel = formatUrlLabel(ghUrl, profile.github_label);
      parts.push(
        `<a class="cv-contact-item" href="${esc(ghUrl)}" target="_blank" rel="noopener noreferrer">GitHub: ${esc(ghLabel)}</a>`
      );
    } else if (!hasRealProfile && profile.github_label) {
      parts.push(`<span class="cv-contact-item">GitHub: ${esc(profile.github_label)}</span>`);
    }

    const liUrl = normalizeExternalUrl(profile.linkedin_url, profile.linkedin_label);
    if (liUrl) {
      const liLabel = formatUrlLabel(liUrl, profile.linkedin_label);
      parts.push(
        `<a class="cv-contact-item" href="${esc(liUrl)}" target="_blank" rel="noopener noreferrer">LinkedIn: ${esc(liLabel)}</a>`
      );
    } else if (!hasRealProfile && profile.linkedin_label) {
      parts.push(`<span class="cv-contact-item">LinkedIn: ${esc(profile.linkedin_label)}</span>`);
    }

    if (isValidHttpUrl(profile.website_url)) {
      const webUrl = profile.website_url.trim();
      parts.push(
        `<a class="cv-contact-item" href="${esc(webUrl)}" target="_blank" rel="noopener noreferrer">${esc(formatUrlLabel(webUrl))}</a>`
      );
    }

    return parts;
  }

  function renderCvDocument(targetOrData, maybeData) {
    let container;
    let data;

    if (targetOrData instanceof Element) {
      container = targetOrData;
      data = maybeData;
    } else {
      container = document.getElementById("cvDocument");
      data = targetOrData;
    }

    if (!container || !data) return;

    const profile = data.profile || {};
    const hasRealProfile = Boolean(profile.full_name && !isPlaceholder(profile.full_name));

    const summaryText =
      profile.cv_summary && (!hasRealProfile || !isPlaceholder(profile.cv_summary))
        ? profile.cv_summary
        : profile.hero_summary && (!hasRealProfile || !isPlaceholder(profile.hero_summary))
          ? profile.hero_summary
          : "";

    const summarySectionHtml = summaryText
      ? `
        <section class="cv-section">
          <h2 class="cv-section-title">Profile Summary</h2>
          <p class="cv-item-desc">${esc(summaryText)}</p>
        </section>`
      : "";

    const resolvedEducation = resolveEducationList(data.education, profile, hasRealProfile);
    const educationHtml = resolvedEducation
      .map((edu) => {
        const subParts = [edu.degree, edu.location].filter(Boolean);
        return `
          <div class="cv-item">
            <div class="cv-item-head">
              <h3 class="cv-item-title">${esc(edu.institution || edu.degree)}</h3>
              ${edu.period ? `<span class="cv-item-meta">${esc(edu.period)}</span>` : ""}
            </div>
            ${subParts.length ? `<div class="cv-item-sub">${esc(subParts.join(" — "))}</div>` : ""}
            ${edu.description ? `<p class="cv-item-desc">${esc(edu.description)}</p>` : ""}
          </div>`;
      })
      .join("");

    const educationSectionHtml = educationHtml
      ? `
        <section class="cv-section">
          <h2 class="cv-section-title">Education</h2>
          ${educationHtml}
        </section>`
      : "";

    const groupedSkills = new Map();
    SKILL_CATEGORY_ORDER.forEach((cat) => groupedSkills.set(cat, []));
    (data.skills || []).forEach((item) => {
      if (!item || !item.name) return;
      const cat = item.category || "Lainnya";
      if (!groupedSkills.has(cat)) groupedSkills.set(cat, []);
      groupedSkills.get(cat).push(item.name);
    });

    const skillsHtml = Array.from(groupedSkills.entries())
      .filter(([, list]) => list.length > 0)
      .map(
        ([cat, list]) => `
        <div class="cv-skill-col">
          <div class="cv-skill-cat">${esc(cat)}</div>
          <div class="cv-skill-items">${esc(list.join(", "))}</div>
        </div>`
      )
      .join("");

    const skillsSectionHtml = skillsHtml
      ? `
        <section class="cv-section">
          <h2 class="cv-section-title">Skills</h2>
          <div class="cv-skills-grid">${skillsHtml}</div>
        </section>`
      : "";

    const resolvedProjects = resolveProjectsList(data.projects, hasRealProfile);
    const projectsHtml = resolvedProjects
      .map((proj) => {
        const techs = Array.isArray(proj.technologies) ? proj.technologies.filter(Boolean) : [];
        const features = Array.isArray(proj.features) ? proj.features.filter(Boolean) : [];
        const repoUrl = isValidHttpUrl(proj.github_url) ? proj.github_url.trim() : "";
        const demoUrl = isValidHttpUrl(proj.demo_url) ? proj.demo_url.trim() : "";

        const projectLinks = [];
        if (repoUrl) {
          projectLinks.push(
            `<a href="${esc(repoUrl)}" target="_blank" rel="noopener noreferrer">Repo: ${esc(formatUrlLabel(repoUrl))}</a>`
          );
        }
        if (demoUrl) {
          projectLinks.push(
            `<a href="${esc(demoUrl)}" target="_blank" rel="noopener noreferrer">Demo: ${esc(formatUrlLabel(demoUrl))}</a>`
          );
        }

        return `
          <div class="cv-item">
            <div class="cv-item-head">
              <h3 class="cv-item-title">${esc(proj.title)}</h3>
              ${proj.subtitle ? `<span class="cv-item-meta">${esc(proj.subtitle)}</span>` : ""}
            </div>
            ${proj.description ? `<p class="cv-item-desc">${esc(proj.description)}</p>` : ""}
            ${
              features.length
                ? `<ul class="cv-bullets">${features.map((f) => `<li>${esc(f)}</li>`).join("")}</ul>`
                : ""
            }
            ${techs.length ? `<div class="cv-tech-inline">Teknologi: ${esc(techs.join(", "))}</div>` : ""}
            ${projectLinks.length ? `<div class="cv-project-links">${projectLinks.join("")}</div>` : ""}
          </div>`;
      })
      .join("");

    const projectsSectionHtml = projectsHtml
      ? `
        <section class="cv-section">
          <h2 class="cv-section-title">Projects</h2>
          ${projectsHtml}
        </section>`
      : "";

    const validExperiences = resolveExperiencesList(data.experiences);
    const experienceHtml = validExperiences
      .map(
        (exp) => `
          <div class="cv-item">
            <div class="cv-item-head">
              <h3 class="cv-item-title">${esc(exp.role)}</h3>
              ${exp.period ? `<span class="cv-item-meta">${esc(exp.period)}</span>` : ""}
            </div>
            ${exp.organization ? `<div class="cv-item-sub">${esc(exp.organization)}</div>` : ""}
            ${exp.description ? `<p class="cv-item-desc">${esc(exp.description)}</p>` : ""}
          </div>`
      )
      .join("");

    const experienceSectionHtml = experienceHtml
      ? `
        <section class="cv-section">
          <h2 class="cv-section-title">Experience</h2>
          ${experienceHtml}
        </section>`
      : "";

    const contactParts = buildContactParts(profile, hasRealProfile);

    container.innerHTML = `
      <header class="cv-header">
        <h1 class="cv-name">${esc(profile.full_name || "")}</h1>
        ${profile.role ? `<div class="cv-role">${esc(profile.role)}</div>` : ""}
        ${contactParts.length ? `<div class="cv-contact-row">${contactParts.join("")}</div>` : ""}
      </header>
      ${summarySectionHtml}
      ${educationSectionHtml}
      ${skillsSectionHtml}
      ${projectsSectionHtml}
      ${experienceSectionHtml}
    `;
  }

  /**
   * Renders either Manual PDF Viewer or Auto-Generated A4 CV inside #cv-print-area.
   * Returns { mode: "pdf" | "auto", pdfUrl: string }.
   */
  function renderCvArea(areaEl, data) {
    if (!areaEl || !data) return { mode: "auto", pdfUrl: "" };
    const profile = data.profile || {};
    const pdfUrl = resolvePdfUrl(profile.cv_pdf_url);
    const isPdfMode = profile.cv_mode === "pdf";

    if (isPdfMode) {
      if (pdfUrl) {
        areaEl.innerHTML = `
          <div class="cv-pdf-viewer">
            <iframe
              class="cv-pdf-frame"
              src="${esc(pdfUrl)}#view=FitH"
              title="Preview CV PDF"
            ></iframe>
            <div class="cv-pdf-fallback no-print">
              <span>Jika pratinjau PDF tidak tampil pada browser Anda, buka atau unduh langsung file PDF.</span>
              <a class="btn btn--secondary btn--sm" href="${esc(pdfUrl)}" target="_blank" rel="noopener noreferrer">
                Buka PDF di Tab Baru
              </a>
            </div>
          </div>
        `;
      } else {
        areaEl.innerHTML = `
          <div class="cv-pdf-empty">
            File PDF CV belum diunggah. Silakan unggah file PDF Anda di Admin Dashboard &rarr; CV Management.
          </div>
        `;
      }
      return { mode: "pdf", pdfUrl };
    }

    areaEl.innerHTML = `<article class="cv-sheet" aria-label="Curriculum Vitae"></article>`;
    const sheet = areaEl.querySelector(".cv-sheet");
    renderCvDocument(sheet, data);
    return { mode: "auto", pdfUrl: "" };
  }

  async function initCv() {
    const areaEl = document.getElementById("cv-print-area");
    if (!areaEl) return;

    if (!window.PortfolioApp) return;
    const data = await window.PortfolioApp.getPortfolioData();
    const result = renderCvArea(areaEl, data);

    const statusText = document.getElementById("cvStatusText");
    const downloadBtn = document.getElementById("downloadCvBtn");
    const openTabBtn = document.getElementById("openCvTabBtn");

    if (result.mode === "pdf") {
      if (result.pdfUrl) {
        if (statusText) {
          statusText.innerHTML =
            "CV tersedia dalam format <strong>PDF</strong> — klik <strong>Download PDF</strong> atau buka langsung di tab baru.";
        }
        if (openTabBtn) {
          openTabBtn.href = result.pdfUrl;
          openTabBtn.classList.remove("is-hidden");
        }
        if (downloadBtn) {
          downloadBtn.disabled = false;
          downloadBtn.addEventListener("click", () => {
            downloadPdfFile(result.pdfUrl, data.profile && data.profile.full_name);
          });
        }
      } else {
        if (statusText) {
          statusText.textContent = "File PDF CV belum tersedia.";
        }
        if (openTabBtn) openTabBtn.classList.add("is-hidden");
        if (downloadBtn) downloadBtn.disabled = true;
      }
      return;
    }

    if (openTabBtn) openTabBtn.classList.add("is-hidden");
    if (downloadBtn) {
      downloadBtn.disabled = false;
      downloadBtn.addEventListener("click", () => {
        window.print();
      });
    }
  }

  window.CVRenderer = {
    renderCvDocument,
    renderCvArea,
    resolvePdfUrl,
    downloadPdfFile,
    isPlaceholder,
    resolveEducationList
  };

  document.addEventListener("DOMContentLoaded", initCv);
})();
