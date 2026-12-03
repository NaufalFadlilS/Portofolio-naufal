/**
 * Digital CV Renderer & A4 PDF Print Controller
 * Renders all required CV sections from README.md:
 * - Personal Information & Contact Information
 * - Profile Summary
 * - Education
 * - Skills
 * - Projects
 * - Experience
 */

(function () {
  "use strict";

  const SKILL_CATEGORY_ORDER = ["Frontend", "Backend & Database", "Tools"];

  function esc(val) {
    return window.PortfolioApp ? window.PortfolioApp.escapeHtml(val) : String(val ?? "");
  }

  function renderCvDocument(data) {
    const container = document.getElementById("cvDocument");
    if (!container || !data) return;

    const { profile, education, skills, projects, experiences } = data;

    // Group skills by category
    const groupedSkills = new Map();
    SKILL_CATEGORY_ORDER.forEach((cat) => groupedSkills.set(cat, []));
    (skills || []).forEach((item) => {
      const cat = item.category || "Lainnya";
      if (!groupedSkills.has(cat)) groupedSkills.set(cat, []);
      groupedSkills.get(cat).push(item.name);
    });

    const skillsHtml = Array.from(groupedSkills.entries())
      .filter(([, list]) => list.length > 0)
      .map(
        ([cat, list]) => `
        <div>
          <div class="cv-skill-cat">${esc(cat)}</div>
          <div class="cv-skill-items">${esc(list.join(", "))}</div>
        </div>`
      )
      .join("");

    const educationHtml = (education || [])
      .map(
        (edu) => `
        <div class="cv-item">
          <div class="cv-item-head">
            <h3 class="cv-item-title">${esc(edu.institution)}</h3>
            <span class="cv-item-meta">${esc(edu.period)}</span>
          </div>
          <div class="cv-item-sub">${esc(edu.degree)}${edu.location ? ` &mdash; ${esc(edu.location)}` : ""}</div>
          ${edu.description ? `<p class="cv-item-desc">${esc(edu.description)}</p>` : ""}
        </div>`
      )
      .join("");

    const projectsHtml = (projects || [])
      .map((proj) => {
        const techs = Array.isArray(proj.technologies) ? proj.technologies : [];
        const features = Array.isArray(proj.features) ? proj.features : [];
        return `
          <div class="cv-item">
            <div class="cv-item-head">
              <h3 class="cv-item-title">${esc(proj.title)}</h3>
              ${proj.subtitle ? `<span class="cv-item-meta">${esc(proj.subtitle)}</span>` : ""}
            </div>
            <p class="cv-item-desc">${esc(proj.description)}</p>
            ${
              features.length
                ? `<ul class="cv-bullets">${features.map((f) => `<li>${esc(f)}</li>`).join("")}</ul>`
                : ""
            }
            ${techs.length ? `<div class="cv-tech-inline">Teknologi: ${esc(techs.join(", "))}</div>` : ""}
          </div>`;
      })
      .join("");

    const experienceHtml =
      Array.isArray(experiences) && experiences.length > 0
        ? experiences
            .map(
              (exp) => `
            <div class="cv-item">
              <div class="cv-item-head">
                <h3 class="cv-item-title">${esc(exp.role)}</h3>
                <span class="cv-item-meta">${esc(exp.period)}</span>
              </div>
              <div class="cv-item-sub">${esc(exp.organization)}</div>
              ${exp.description ? `<p class="cv-item-desc">${esc(exp.description)}</p>` : ""}
            </div>`
            )
            .join("")
        : `<p class="cv-item-desc">Belum ada pengalaman kerja formal yang dicantumkan.</p>`;

    const contactParts = [
      profile.location ? `<span>${esc(profile.location)}</span>` : "",
      profile.email ? `<span>${esc(profile.email)}</span>` : "",
      profile.phone ? `<span>${esc(profile.phone)}</span>` : "",
      profile.github_label ? `<span>GitHub: ${esc(profile.github_label)}</span>` : "",
      profile.linkedin_label ? `<span>LinkedIn: ${esc(profile.linkedin_label)}</span>` : ""
    ].filter(Boolean);

    container.innerHTML = `
      <header class="cv-header">
        <h1 class="cv-name">${esc(profile.full_name)}</h1>
        <div class="cv-role">${esc(profile.role)}</div>
        <div class="cv-contact-row">${contactParts.join("")}</div>
      </header>

      <section class="cv-section">
        <h2 class="cv-section-title">Profile Summary</h2>
        <p class="cv-item-desc">${esc(profile.cv_summary || profile.hero_summary)}</p>
      </section>

      <section class="cv-section">
        <h2 class="cv-section-title">Education</h2>
        ${educationHtml}
      </section>

      <section class="cv-section">
        <h2 class="cv-section-title">Skills</h2>
        <div class="cv-skills-grid">${skillsHtml}</div>
      </section>

      <section class="cv-section">
        <h2 class="cv-section-title">Projects</h2>
        ${projectsHtml}
      </section>

      <section class="cv-section">
        <h2 class="cv-section-title">Experience</h2>
        ${experienceHtml}
      </section>
    `;
  }

  function initPrintButton() {
    const btn = document.getElementById("downloadCvBtn");
    if (!btn) return;
    btn.addEventListener("click", () => {
      window.print();
    });
  }

  async function initCv() {
    initPrintButton();
    if (!window.PortfolioApp) return;
    const data = await window.PortfolioApp.getPortfolioData();
    renderCvDocument(data);
  }

  document.addEventListener("DOMContentLoaded", initCv);
})();
