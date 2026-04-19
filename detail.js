const root = document.querySelector("#detail-page-root");
const themeToggle = document.getElementById("theme-toggle");
const themeIcon = themeToggle?.querySelector("i");

function applyTheme(theme, persist = false) {
  const isLight = theme === "light";

  if (isLight) {
    document.documentElement.setAttribute("data-theme", "light");
  } else {
    document.documentElement.removeAttribute("data-theme");
  }

  if (themeIcon) {
    themeIcon.classList.toggle("fa-sun", !isLight);
    themeIcon.classList.toggle("fa-moon", isLight);
  }

  if (themeToggle) {
    themeToggle.setAttribute("aria-pressed", String(isLight));
    themeToggle.setAttribute("aria-label", isLight ? "Switch to dark mode" : "Switch to light mode");
  }

  if (persist) {
    try {
      localStorage.setItem("theme", isLight ? "light" : "dark");
    } catch {
      // Ignore storage restrictions.
    }
  }
}

function initTheme() {
  let savedTheme = "dark";

  try {
    savedTheme = localStorage.getItem("theme") || savedTheme;
  } catch {
    // Keep fallback value.
  }

  applyTheme(savedTheme, false);

  themeToggle?.addEventListener("click", () => {
    const isLight = document.documentElement.getAttribute("data-theme") === "light";
    applyTheme(isLight ? "dark" : "light", true);
  });
}

function escapeHtml(value) {
  return String(value || "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function listMarkup(title, items) {
  if (!Array.isArray(items) || !items.length) {
    return "";
  }

  return `
    <section class="detail-section">
      <h3>${escapeHtml(title)}</h3>
      <ul>
        ${items.map((item) => `<li>${escapeHtml(item)}</li>`).join("")}
      </ul>
    </section>
  `;
}

async function loadDetail() {
  const params = new URLSearchParams(window.location.search);
  const type = params.get("type");
  const slug = params.get("slug");

  if (!type || !slug) {
    root.innerHTML = '<p class="empty-state">Missing detail parameters.</p>';
    return;
  }

  try {
    let item;

    try {
      const response = await fetch(`/api/platform/item/${encodeURIComponent(type)}/${encodeURIComponent(slug)}`);
      item = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(item.error || "Could not load detail view.");
      }
    } catch (error) {
      const fallbackResponse = await fetch("/data/default-platform-content.json");
      const fallback = await fallbackResponse.json().catch(() => ({}));

      if (!fallbackResponse.ok) {
        throw error;
      }

      const collections = {
        opportunity: fallback.opportunities || [],
        insight: fallback.insights || [],
        service: fallback.services || [],
        why: fallback.whyUs || [],
        focus: fallback.focusAreas || [],
        testimonial: fallback.testimonials || [],
        experience: fallback.experience?.sectors || [],
      };

      item = collections[type]?.find((entry) => entry.slug === slug);
      if (!item) {
        throw new Error("Could not load detail view.");
      }
    }

    root.innerHTML = `
      <div class="detail-page__header">
        <p class="detail-modal__eyebrow">${escapeHtml(item.tag || item.category || type)}</p>
        <h1>${escapeHtml(item.title || item.company)}</h1>
        <p class="detail-page__subtitle">${escapeHtml(item.subtitle || item.summary || "")}</p>
      </div>
      ${
        Array.isArray(item.details) && item.details.length
          ? `
            <div class="detail-pills">
              ${item.details
                .map(
                  (detail) => `
                    <div class="detail-pill">
                      <span>${escapeHtml(detail.label)}</span>
                      <strong>${escapeHtml(detail.value)}</strong>
                    </div>
                  `
                )
                .join("")}
            </div>
          `
          : ""
      }
      <section class="detail-section">
        <h3>Overview</h3>
        <p>${escapeHtml(item.description || item.summary || "")}</p>
      </section>
      ${item.quote ? `<blockquote class="detail-quote">"${escapeHtml(item.quote)}"</blockquote>` : ""}
      ${listMarkup("Highlights", item.highlights)}
      ${listMarkup("Risks / Considerations", item.risks)}
      <div class="detail-page__actions">
        <a class="btn btn-primary" href="/#contact">Speak to Advisory Desk</a>
        <a class="btn btn-secondary" href="https://wa.me/919313278950?text=Hi%2C%20I%E2%80%99m%20interested%20in%20this%20opportunity" target="_blank">WhatsApp us</a>
      </div>
    `;
  } catch (error) {
    root.innerHTML = `<p class="empty-state">${escapeHtml(error.message)}</p>`;
  }
}

initTheme();
loadDetail();
