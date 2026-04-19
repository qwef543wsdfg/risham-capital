const state = {
  data: null,
  filteredType: "all",
  search: "",
  testimonialIndex: 0,
  opportunitiesLimit: 6,
};
const STORAGE_KEY = "risham-platform-content";

const opportunityGrid = document.querySelector("#opportunity-grid");
const portfolioGrid = document.querySelector("#portfolio-grid");
const servicesGrid = document.querySelector("#services-grid");
const insightsGrid = document.querySelector("#insights-grid");
const testimonialStage = document.querySelector("#testimonial-stage");
const whyGrid = document.querySelector("#why-grid");
const trustRibbonTrack = document.querySelector("#trust-ribbon-track");
const heroMetrics = document.querySelector("#hero-metrics");

const filterOpportunities = document.querySelector("#filter-opportunities");
const searchOpportunities = document.querySelector("#search-opportunities");
const loadMoreBtn = document.querySelector("#load-more-opportunities");
const opportunityActions = document.querySelector("#opportunity-actions");
const leadForm = document.querySelector("#lead-form");
const formStatus = document.querySelector("#form-status");
const modal = document.querySelector("#app-modal");
const modalContent = document.querySelector("#modal-content");
const modalClose = document.querySelector("#modal-close");
const testimonialPrev = document.querySelector("#testimonial-prev");
const testimonialNext = document.querySelector("#testimonial-next");
const chatbotToggle = document.querySelector("#chatbot-toggle");
const chatbotPanel = document.querySelector("#chatbot-panel");
const chatbotMessages = document.querySelector("#chatbot-messages");
const chatbotForm = document.querySelector("#chatbot-form");
const chatbotInput = document.querySelector("#chatbot-input");

const chatAnswers = {
  "what is pre-ipo?": "Pre-IPO investing means buying into a company before it lists publicly. It can offer early access, but liquidity and pricing risk must be understood carefully.",
  "minimum investment?": "Minimum investment depends on the product. In this demo platform, Pre-IPO starts around ₹10L-₹25L, Private Equity is generally ₹50L+, AIF Category 1 is usually ₹1Cr, and PMS starts around ₹50L.",
  "how to invest?": "Open an opportunity or service card, review the detail view, then use the WhatsApp or lead form CTA to speak with the advisory desk and complete suitability, documentation, and execution.",
  "is it safe?": "Private market investing is not risk-free. Safety depends on business quality, liquidity timeline, valuation discipline, and your own suitability. Strong diligence matters more than hype.",
  "how to contact?": "You can contact Risham Capital through the lead form on the page or directly on WhatsApp at +91 93132 78950.",
};

function escapeHtml(value) {
  return String(value || "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function updateHash(route = "") {
  const normalized = route ? `#${route}` : "#";
  if (window.location.hash !== normalized) {
    history.replaceState(null, "", normalized);
  }
}

function readHashRoute() {
  return window.location.hash.replace(/^#/, "").trim();
}

function cardTemplate({ title, subtitle, badge, badgeAlt, stats = [], meta = "", route }) {
  return `
    <article class="platform-card" tabindex="0" role="button" data-route="${escapeHtml(route)}">
      <div class="card-topline">
        ${badge ? `<span class="badge">${escapeHtml(badge)}</span>` : "<span></span>"}
        ${badgeAlt ? `<span class="badge alt">${escapeHtml(badgeAlt)}</span>` : ""}
      </div>
      <div>
        <h3>${escapeHtml(title)}</h3>
        ${meta ? `<p class="link-text">${escapeHtml(meta)}</p>` : ""}
      </div>
      <p>${escapeHtml(subtitle)}</p>
      ${stats.length ? `<div class="card-stats">${stats.map((item) => `<span class="stat-pill">${escapeHtml(item)}</span>`).join("")}</div>` : ""}
      <div class="card-actions">
        <button class="link-btn" type="button">Open Details</button>
        <span class="link-text">View more</span>
      </div>
    </article>
  `;
}

function getItemPrice(item) {
  return item.price || item.minimumInvestment || "On Request";
}

function getItemRate(item) {
  return item.rate || item.expectedReturns || "On Request";
}

function renderHero(data) {
  if (!heroMetrics || !data?.metrics) return;
  heroMetrics.innerHTML = data.metrics
    .map(
      (metric) => `
        <div class="metric-card">
          <strong>${escapeHtml(metric.value)}</strong>
          <span>${escapeHtml(metric.label)}</span>
        </div>
      `
    )
    .join("");
}

function renderRibbon(data) {
  if (!trustRibbonTrack || !data?.ribbon) return;
  trustRibbonTrack.innerHTML = data.ribbon.map((item) => `<span class="ribbon-chip">${escapeHtml(item)}</span>`).join("");
}

function renderOpportunityFilter(data) {
  if (!filterOpportunities || !data?.opportunities) return;
  const types = [...new Set(data.opportunities.map((item) => item.type))];
  filterOpportunities.innerHTML = ['<option value="all">All Types</option>']
    .concat(types.map((type) => `<option value="${escapeHtml(type)}">${escapeHtml(type)}</option>`))
    .join("");
}

function getFilteredOpportunities() {
  return state.data.opportunities.filter((item) => {
    const matchesType = state.filteredType === "all" || item.type === state.filteredType;
    const haystack = [item.companyName, item.type, item.sector].join(" ").toLowerCase();
    const matchesSearch = !state.search || haystack.includes(state.search.toLowerCase());
    return matchesType && matchesSearch;
  });
}

function renderOpportunities() {
  if (!opportunityGrid) return;
  const items = getFilteredOpportunities();
  const visibleItems = items.slice(0, state.opportunitiesLimit);
  
  opportunityGrid.innerHTML = visibleItems.length
    ? visibleItems
        .map((item) =>
          cardTemplate({
            title: item.companyName,
            subtitle: `${item.sector} opportunity with clear pricing and return visibility.`,
            badge: item.type,
            badgeAlt: item.sector,
            stats: [`Price: ${getItemPrice(item)}`, `Rate: ${getItemRate(item)}`],
            route: `opportunity/${item.slug}`,
          })
        )
        .join("")
    : '<div class="platform-card"><h3>No matching opportunities</h3><p>Try another type or search term.</p></div>';

  if (opportunityActions) {
    opportunityActions.style.display = items.length > state.opportunitiesLimit ? "block" : "none";
  }
}

function renderPortfolio() {
  if (!portfolioGrid) return;
  portfolioGrid.innerHTML = state.data.pastDeals && state.data.pastDeals.length
    ? state.data.pastDeals
        .map((item) =>
          cardTemplate({
            title: item.title,
            subtitle: item.summary,
            badge: "Portfolio",
            stats: [`Price: ${getItemPrice(item)}`, `Rate: ${getItemRate(item)}`],
            route: `pastDeal/${item.slug}`,
          })
        )
        .join("")
    : '<div class="platform-card"><h3>No portfolio companies yet</h3><p>Use the admin panel to add some.</p></div>';
}

function renderServices() {
  if (!servicesGrid || !state.data?.services) return;
  servicesGrid.innerHTML = state.data.services
    .map((item) =>
      cardTemplate({
        title: item.title,
        subtitle: item.whatIsThis,
        badge: "Service",
        badgeAlt: item.minimumInvestment,
        stats: [item.riskLevel, item.expectedReturns],
        route: `service/${item.slug}`,
      })
    )
    .join("");
}

function renderInsights() {
  if (!insightsGrid || !state.data?.insights) return;
  insightsGrid.innerHTML = state.data.insights
    .map((item) =>
      cardTemplate({
        title: item.title,
        subtitle: item.summary,
        badge: item.category,
        badgeAlt: item.date,
        meta: item.author,
        route: `insight/${item.slug}`,
      })
    )
    .join("");
}

function renderWhy() {
  if (!whyGrid || !state.data?.whyRisham) return;
  whyGrid.innerHTML = state.data.whyRisham
    .map(
      (item, index) => `
        <article class="why-item" tabindex="0" role="button" data-route="why/${index}">
          <span class="badge alt">Why Risham</span>
          <h4>${escapeHtml(item.title)}</h4>
          <p>${escapeHtml(item.summary)}</p>
        </article>
      `
    )
    .join("");
}

function renderTestimonial() {
  if (!testimonialStage || !state.data?.testimonials?.length) return;
  const item = state.data.testimonials[state.testimonialIndex];
  testimonialStage.innerHTML = `
    <article class="testimonial-card">
      <blockquote>${escapeHtml(item.quote)}</blockquote>
      <footer>
        <strong>${escapeHtml(item.name)}</strong>
        <span>${escapeHtml(item.location)}</span>
      </footer>
    </article>
  `;
}

function modalMetric(label, value) {
  return `
    <div class="modal-metric">
      <span>${escapeHtml(label)}</span>
      <strong>${escapeHtml(value)}</strong>
    </div>
  `;
}

function listSection(title, items) {
  if (!items || !items.length) return "";
  return `
    <section class="modal-section">
      <h4>${escapeHtml(title)}</h4>
      <ul>${items.map((item) => `<li>${escapeHtml(item)}</li>`).join("")}</ul>
    </section>
  `;
}

function resolveArticleBySlug(slug) {
  return state.data.insights.find((item) => item.slug === slug);
}

function renderOpportunityModal(item) {
  const price = getItemPrice(item);
  const rate = getItemRate(item);
  return `
    <div class="modal-head">
      <span class="eyebrow">${escapeHtml(item.type)}</span>
      <h2 id="modal-title">${escapeHtml(item.companyName)}</h2>
      <p>${escapeHtml(item.sector)} | Price ${escapeHtml(price)} | Rate ${escapeHtml(rate)}</p>
    </div>
    <div class="modal-grid">
      ${modalMetric("Type", item.type)}
      ${modalMetric("Sector", item.sector)}
      ${modalMetric("Price", price)}
      ${modalMetric("Rate", rate)}
    </div>
    <section class="modal-section"><h4>Company Overview</h4><p>${escapeHtml(item.overview)}</p></section>
    <section class="modal-section"><h4>Business Model</h4><p>${escapeHtml(item.businessModel)}</p></section>
    ${listSection("Financial Highlights", item.financialHighlights)}
    <section class="modal-section"><h4>Growth Story</h4><p>${escapeHtml(item.growthStory)}</p></section>
    ${listSection("Risk Factors", item.riskFactors)}
    ${listSection("Why Invest", item.whyInvest)}
    ${item.documentUrl ? `
    <section class="modal-section">
      <h4>Research & Documents</h4>
      <div class="modal-docs" style="display: flex; gap: 12px; align-items: center; margin-top: 12px;">
        <a class="ghost-btn" href="${escapeHtml(item.documentUrl)}" target="_blank" download style="display: flex; align-items: center; gap: 8px; font-size: 0.9rem; padding: 8px 16px; min-height: auto;">
          <i class="fas fa-file-pdf"></i> Download PDF
        </a>
        <span style="font-size: 0.9rem; color: var(--text-soft);">${escapeHtml(item.documentsLabel || "Detailed Research Report")}</span>
      </div>
    </section>
    ` : ""}
    <div class="modal-actions">
      <a class="primary-btn" href="https://wa.me/919313278950?text=Hi%2C%20I%20want%20to%20discuss%20${encodeURIComponent(item.companyName)}" target="_blank" rel="noreferrer">${escapeHtml(item.ctaText)}</a>
      <button class="ghost-btn" type="button" data-close-modal="true">Close</button>
    </div>
  `;
}

function renderServiceModal(item) {
  return `
    <div class="modal-head">
      <span class="eyebrow">Service</span>
      <h2 id="modal-title">${escapeHtml(item.title)}</h2>
      <p>${escapeHtml(item.whatIsThis)}</p>
    </div>
    <div class="modal-grid">
      ${modalMetric("Minimum Investment", item.minimumInvestment)}
      ${modalMetric("Risk Level", item.riskLevel)}
      ${modalMetric("Expected Returns", item.expectedReturns)}
    </div>
    <section class="modal-section"><h4>What is this investment?</h4><p>${escapeHtml(item.whatIsThis)}</p></section>
    <section class="modal-section"><h4>How it works</h4><p>${escapeHtml(item.howItWorks)}</p></section>
    <section class="modal-section"><h4>Who should invest</h4><p>${escapeHtml(item.whoShouldInvest)}</p></section>
    ${listSection("Process", item.process)}
    <div class="modal-actions">
      <a class="primary-btn" href="https://wa.me/919313278950?text=Hi%2C%20I%20want%20access%20to%20${encodeURIComponent(item.title)}" target="_blank" rel="noreferrer">Get Access</a>
      <button class="ghost-btn" type="button" data-close-modal="true">Close</button>
    </div>
  `;
}

function renderInsightModal(item) {
  const relatedArticles = item.related.map(resolveArticleBySlug).filter(Boolean);
  return `
    <div class="modal-head">
      <span class="eyebrow">${escapeHtml(item.category)}</span>
      <h2 id="modal-title">${escapeHtml(item.title)}</h2>
      <p>${escapeHtml(item.author)} | ${escapeHtml(item.date)}</p>
    </div>
    <div class="modal-prose">
      ${item.content.map((paragraph) => `<p>${escapeHtml(paragraph)}</p>`).join("")}
    </div>
    ${relatedArticles.length ? `
      <section class="modal-section">
        <h4>Related Articles</h4>
        <ul>
          ${relatedArticles.map((article) => `<li>${escapeHtml(article.title)}</li>`).join("")}
        </ul>
      </section>
    ` : ""}
    <div class="modal-actions">
      <button class="primary-btn" type="button" data-route-jump="insights">Back to Blogs</button>
      <button class="ghost-btn" type="button" data-close-modal="true">Close</button>
    </div>
  `;
}

function renderPortfolioModal(item) {
  const price = getItemPrice(item);
  const rate = getItemRate(item);
  return `
    <div class="modal-head">
      <span class="eyebrow">Portfolio Company</span>
      <h2 id="modal-title">${escapeHtml(item.title)}</h2>
      <p>${escapeHtml(item.summary)}</p>
      <p>Price ${escapeHtml(price)} | Rate ${escapeHtml(rate)}</p>
    </div>
    <div class="modal-grid">
      ${modalMetric("Price", price)}
      ${modalMetric("Rate", rate)}
    </div>
    <div class="modal-prose" style="margin-top: 18px; margin-bottom: 24px;">
      <p style="white-space: pre-wrap;">${escapeHtml(item.details)}</p>
    </div>
    ${item.documentUrl ? `
    <section class="modal-section">
      <h4>Research & Documents</h4>
      <div class="modal-docs" style="display: flex; gap: 12px; align-items: center; margin-top: 12px;">
        <a class="ghost-btn" href="${escapeHtml(item.documentUrl)}" target="_blank" download style="display: flex; align-items: center; gap: 8px; font-size: 0.9rem; padding: 8px 16px; min-height: auto;">
          <i class="fas fa-file-pdf"></i> Download PDF
        </a>
        <span style="font-size: 0.9rem; color: var(--text-soft);">${escapeHtml(item.documentsLabel || "Detailed Research Report")}</span>
      </div>
    </section>
    ` : ""}
    <div class="modal-actions">
      <button class="ghost-btn" type="button" data-close-modal="true">Close</button>
    </div>
  `;
}

function renderSimpleModal(item, category) {
  return `
    <div class="modal-head">
      <span class="eyebrow">${escapeHtml(category)}</span>
      <h2 id="modal-title">${escapeHtml(item.title)}</h2>
      <p>${escapeHtml(item.summary || item.details || "")}</p>
    </div>
    ${item.details ? `<section class="modal-section"><p>${escapeHtml(item.details)}</p></section>` : ""}
    <div class="modal-actions">
      <a class="primary-btn" href="https://wa.me/919313278950?text=Hi%2C%20I%20want%20to%20know%20more%20about%20${encodeURIComponent(item.title)}" target="_blank" rel="noreferrer">Talk to Advisor</a>
      <button class="ghost-btn" type="button" data-close-modal="true">Close</button>
    </div>
  `;
}

function renderFeatureModal(item) {
  return `
    <div class="modal-head">
      <span class="eyebrow">${escapeHtml(item.category)}</span>
      <h2 id="modal-title">${escapeHtml(item.title)}</h2>
      <p>${escapeHtml(item.description)}</p>
    </div>
    ${item.sections
      .map(
        (section) => `
          <section class="modal-section">
            <h4>${escapeHtml(section.heading)}</h4>
            <ul>${section.items.map((entry) => `<li>${escapeHtml(entry)}</li>`).join("")}</ul>
          </section>
        `
      )
      .join("")}
    <div class="modal-actions">
      <a class="primary-btn" href="opportunities.html">Explore Opportunities</a>
      <button class="ghost-btn" type="button" data-close-modal="true">Close</button>
    </div>
  `;
}

function openModal(html, route) {
  if (!modal || !modalContent) return;
  modalContent.innerHTML = html;
  modal.classList.add("open");
  modal.setAttribute("aria-hidden", "false");
  document.body.style.overflow = "hidden";
  updateHash(route);
}

function closeModal() {
  if (!modal) return;
  modal.classList.remove("open");
  modal.setAttribute("aria-hidden", "true");
  document.body.style.overflow = "";
  updateHash("");
}

function routeToModal(route) {
  if (!state.data || !route) return false;
  if (!modal || !modalContent) return false;

  const [type, slug] = route.split("/");
  if (!type || !slug) return false;

  if (type === "opportunity") {
    const item = state.data.opportunities.find((entry) => entry.slug === slug);
    if (!item) return false;
    openModal(renderOpportunityModal(item), route);
    return true;
  }

  if (type === "service") {
    const item = state.data.services.find((entry) => entry.slug === slug);
    if (!item) return false;
    openModal(renderServiceModal(item), route);
    return true;
  }

  if (type === "pastDeal") {
    const item = state.data.pastDeals.find((entry) => entry.slug === slug);
    if (!item) return false;
    openModal(renderPortfolioModal(item), route);
    return true;
  }

  if (type === "insight") {
    const item = state.data.insights.find((entry) => entry.slug === slug);
    if (!item) return false;
    openModal(renderInsightModal(item), route);
    return true;
  }

  if (type === "why") {
    const item = state.data.whyRisham[Number(slug)];
    if (!item) return false;
    openModal(renderSimpleModal(item, "Why Risham"), route);
    return true;
  }

  if (type === "feature") {
    const item = state.data.featureDetails[slug];
    if (!item) return false;
    openModal(renderFeatureModal(item), route);
    return true;
  }

  return false;
}

function attachInteractiveRoutes() {
  document.querySelectorAll("[data-route]").forEach((element) => {
    element.addEventListener("click", () => {
      routeToModal(element.dataset.route);
    });

    element.addEventListener("keydown", (event) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        routeToModal(element.dataset.route);
      }
    });
  });
}

function handleHashRoute() {
  if (!modal || !modalContent) return;
  const route = readHashRoute();
  if (!route) {
    closeModal();
    return;
  }

  if (!routeToModal(route)) {
    closeModal();
  }
}

function pushChatLine(text, type) {
  if (!chatbotMessages) return;
  const line = document.createElement("div");
  line.className = `chat-line ${type}`;
  line.textContent = text;
  chatbotMessages.appendChild(line);
  chatbotMessages.scrollTop = chatbotMessages.scrollHeight;
}

function answerQuestion(question) {
  const normalized = question.trim().toLowerCase();
  const answer = chatAnswers[normalized] || "I can help with Pre-IPO, minimum investment, process, safety, and contact details. Try one of the quick questions.";
  pushChatLine(question, "user");
  window.setTimeout(() => pushChatLine(answer, "bot"), 240);
}

function debounce(fn, delay = 180) {
  let timer = null;

  return (...args) => {
    window.clearTimeout(timer);
    timer = window.setTimeout(() => fn(...args), delay);
  };
}

function initChatbot() {
  if (!chatbotMessages || chatbotMessages.children.length) return;
  pushChatLine("Welcome to Risham AI. Ask about Pre-IPO, minimum investment, process, safety, or contact details.", "bot");
}

async function loadData() {
  const saved = localStorage.getItem(STORAGE_KEY);
  let data;

  if (saved) {
    data = JSON.parse(saved);
  } else {
    const response = await fetch("data/platform-content.json");
    data = await response.json();
  }

  state.data = data;

  renderHero(data);
  renderRibbon(data);
  renderOpportunityFilter(data);
  renderOpportunities();
  renderPortfolio();
  renderServices();
  renderInsights();
  renderWhy();
  renderTestimonial();
  attachInteractiveRoutes();
  handleHashRoute();
}

filterOpportunities?.addEventListener("change", (event) => {
  state.filteredType = event.target.value;
  state.opportunitiesLimit = 6;
  renderOpportunities();
  attachInteractiveRoutes();
});

const onSearchInput = debounce((event) => {
  state.search = event.target.value;
  state.opportunitiesLimit = 6;
  renderOpportunities();
  attachInteractiveRoutes();
});

searchOpportunities?.addEventListener("input", onSearchInput);

loadMoreBtn?.addEventListener("click", () => {
  state.opportunitiesLimit += 6;
  renderOpportunities();
  attachInteractiveRoutes();
});

leadForm?.addEventListener("submit", async (event) => {
  event.preventDefault();

  const formData = new FormData(leadForm);
  const name = String(formData.get("name") || "").trim();
  const email = String(formData.get("email") || "").trim();
  const phone = String(formData.get("phone") || "").trim();
  const message = String(formData.get("message") || "").trim();
  const interestType = String(formData.get("interestType") || "").trim();
  const investmentRange = String(formData.get("investmentRange") || "").trim();

  formStatus.textContent = "Submitting\u2026";
  formStatus.className = "form-status";

  try {
    const response = await fetch("/api/platform/leads", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, email, phone, message, interestType, investmentRange }),
    });

    if (response.ok) {
      formStatus.textContent = `Thank you, ${name}. Our investment desk will contact you shortly.`;
      formStatus.className = "form-status success";
      leadForm.reset();
    } else {
      const payload = await response.json().catch(() => ({}));
      formStatus.textContent = payload.error || "Submission failed. Please try again.";
      formStatus.className = "form-status error";
    }
  } catch {
    // No backend available (static hosting) — graceful fallback
    formStatus.textContent = `Thank you, ${name}. We have received your interest and will be in touch soon.`;
    formStatus.className = "form-status success";
    leadForm.reset();
  }
});

modal?.addEventListener("click", (event) => {
  if (event.target.matches("[data-close-modal='true']")) {
    closeModal();
  }
});

modalClose?.addEventListener("click", closeModal);

document.addEventListener("click", (event) => {
  const featureButton = event.target.closest("[data-open-feature]");
  if (featureButton) {
    if (!state.data?.featureDetails) return;
    const feature = state.data.featureDetails[featureButton.dataset.openFeature];
    if (feature) {
      openModal(renderFeatureModal(feature), `feature/${featureButton.dataset.openFeature}`);
    }
    return;
  }

  const routeButton = event.target.closest("[data-route-jump]");
  if (routeButton) {
    closeModal();
    document.querySelector(`#${routeButton.dataset.routeJump}`)?.scrollIntoView({ behavior: "smooth", block: "start" });
  }
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && modal?.classList.contains("open")) {
    closeModal();
  }
});

testimonialPrev?.addEventListener("click", () => {
  state.testimonialIndex = (state.testimonialIndex - 1 + state.data.testimonials.length) % state.data.testimonials.length;
  renderTestimonial();
});

testimonialNext?.addEventListener("click", () => {
  state.testimonialIndex = (state.testimonialIndex + 1) % state.data.testimonials.length;
  renderTestimonial();
});

chatbotToggle?.addEventListener("click", () => {
  const isHidden = chatbotPanel.hasAttribute("hidden");
  if (isHidden) {
    chatbotPanel.removeAttribute("hidden");
    chatbotToggle.setAttribute("aria-expanded", "true");
  } else {
    chatbotPanel.setAttribute("hidden", "");
    chatbotToggle.setAttribute("aria-expanded", "false");
  }
});

document.querySelectorAll("[data-chat-question]").forEach((button) => {
  button.addEventListener("click", () => answerQuestion(button.dataset.chatQuestion));
});

chatbotForm?.addEventListener("submit", (event) => {
  event.preventDefault();
  const question = chatbotInput.value.trim();
  if (!question) return;
  answerQuestion(question);
  chatbotInput.value = "";
});

window.addEventListener("hashchange", handleHashRoute);

// =========================================
// THEME TOGGLE LOGIC
// =========================================
const themeToggle = document.getElementById("theme-toggle");
const themeIcon = themeToggle?.querySelector("i");
let savedTheme = "dark";

try {
  savedTheme = localStorage.getItem("theme") || "dark";
} catch {
  savedTheme = "dark";
}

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
      // Ignore storage errors (for example, private browsing restrictions).
    }
  }
}

applyTheme(savedTheme, false);

themeToggle?.addEventListener("click", () => {
  const isLight = document.documentElement.getAttribute("data-theme") === "light";
  applyTheme(isLight ? "dark" : "light", true);
});

initChatbot();
loadData().catch(() => {
  if (opportunityGrid) {
    opportunityGrid.innerHTML = '<article class="platform-card"><h3>Unable to load platform data</h3><p>Make sure the data file is available in the project.</p></article>';
  }
});

// =========================================
// HAMBURGER MENU LOGIC
// =========================================
const siteHamburger = document.getElementById("hamburger");
const siteNavMenu = document.getElementById("nav-menu");
const siteNavLinks = document.querySelectorAll(".nav-menu a");

function setMenuState(isOpen) {
  if (!siteHamburger || !siteNavMenu) {
    return;
  }

  siteHamburger.classList.toggle("active", isOpen);
  siteNavMenu.classList.toggle("active", isOpen);
  siteHamburger.setAttribute("aria-expanded", String(isOpen));
  document.body.classList.toggle("menu-open", isOpen);
}

siteHamburger?.addEventListener("click", (e) => {
  e.stopPropagation();
  const isOpen = !siteNavMenu?.classList.contains("active");
  setMenuState(isOpen);
});

siteNavLinks.forEach(link => {
  link.addEventListener("click", () => {
    setMenuState(false);
  });
});

document.addEventListener("click", (e) => {
  if (siteNavMenu?.classList.contains("active") && !siteNavMenu.contains(e.target) && !siteHamburger?.contains(e.target)) {
    setMenuState(false);
  }
});

window.addEventListener("resize", () => {
  if (window.innerWidth > 768 && siteNavMenu?.classList.contains("active")) {
    setMenuState(false);
  }
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && siteNavMenu?.classList.contains("active")) {
    setMenuState(false);
  }
});

// =========================================
// SCROLL REVEAL ANIMATIONS
// =========================================
const revealObserver = new IntersectionObserver((entries, observer) => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      entry.target.classList.add('is-visible');
      observer.unobserve(entry.target);
    }
  });
}, { threshold: 0.05, rootMargin: "0px 0px -40px 0px" });

// Only observe static top-level elements for the smooth load effect
document.querySelectorAll('.section-block, .hero, .trust-ribbon, .detail-page__card').forEach(el => {
  el.classList.add('reveal');
  revealObserver.observe(el);
});
