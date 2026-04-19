const STORAGE_KEY = "risham-platform-content";
const AUTH_KEY = "risham-admin-auth";
const THEME_KEY = "theme";

const sectionConfigs = {
  metrics: {
    title: "Metric",
    fields: [["label", "Label", "text"], ["value", "Value", "text"]],
  },
  opportunities: {
    title: "Market Opportunity",
    fields: [
      ["slug", "Slug", "text"],
      ["companyName", "Company Name", "text"],
      ["type", "Type", "text"],
      ["sector", "Sector", "text"],
      ["price", "Price (₹)", "text"],
      ["rate", "Rate / Expected Return (%)", "text"],
      ["minimumInvestment", "Minimum Investment", "text"],
      ["overview", "Overview", "textarea"],
      ["businessModel", "Business Model", "textarea"],
      ["financialHighlights", "Financial Highlights (one per line)", "textarea"],
      ["growthStory", "Growth Story", "textarea"],
      ["riskFactors", "Risk Factors (one per line)", "textarea"],
      ["whyInvest", "Why Invest (one per line)", "textarea"],
      ["documentsLabel", "Documents Label", "text"],
      ["documentUrl", "PDF Document Link (URL or assets/file.pdf)", "text"],
      ["ctaText", "CTA Text", "text"],
    ],
  },
  services: {
    title: "Service",
    fields: [
      ["slug", "Slug", "text"],
      ["title", "Title", "text"],
      ["icon", "Font Awesome Icon", "text"],
      ["whatIsThis", "What is this investment?", "textarea"],
      ["howItWorks", "How it works", "textarea"],
      ["minimumInvestment", "Minimum Investment", "text"],
      ["riskLevel", "Risk Level", "text"],
      ["expectedReturns", "Expected Returns", "text"],
      ["whoShouldInvest", "Who should invest", "textarea"],
      ["process", "Process (one step per line)", "textarea"],
    ],
  },
  insights: {
    title: "Blog",
    fields: [
      ["slug", "Slug", "text"],
      ["title", "Title", "text"],
      ["category", "Category", "text"],
      ["summary", "Summary", "textarea"],
      ["author", "Author", "text"],
      ["date", "Date", "text"],
      ["content", "Full Content (one paragraph per line)", "textarea"],
      ["related", "Related Blog Slugs (one per line)", "textarea"],
    ],
  },
  pastDeals: {
    title: "Portfolio Company",
    fields: [
      ["slug", "Slug", "text"],
      ["title", "Company Name", "text"],
      ["price", "Price (₹)", "text"],
      ["rate", "Rate / Expected Return (%)", "text"],
      ["summary", "Summary", "textarea"],
      ["details", "Details", "textarea"],
      ["documentsLabel", "Documents Label", "text"],
      ["documentUrl", "PDF Document Link (URL or assets/file.pdf)", "text"]
    ],
  },
  experienceSectors: {
    title: "Experience Sector",
    fields: [["slug", "Slug", "text"], ["title", "Title", "text"], ["summary", "Summary", "textarea"]],
  },
  testimonials: {
    title: "Testimonial",
    fields: [["name", "Name", "text"], ["location", "Location", "text"], ["quote", "Quote", "textarea"]],
  },
  whyRisham: {
    title: "Why Item",
    fields: [["title", "Title", "text"], ["summary", "Summary", "textarea"]],
  },
};

const editors = {
  metrics: document.querySelector("#metrics-editor"),
  opportunities: document.querySelector("#opportunities-editor"),
  services: document.querySelector("#services-editor"),
  insights: document.querySelector("#insights-editor"),
  pastDeals: document.querySelector("#pastDeals-editor"),
  experienceSectors: document.querySelector("#experienceSectors-editor"),
  testimonials: document.querySelector("#testimonials-editor"),
  whyRisham: document.querySelector("#whyRisham-editor"),
};

const statusEl = document.querySelector("#admin-status");
const template = document.querySelector("#simple-card-template");
const adminLock = document.querySelector("#admin-lock");
const adminLoginForm = document.querySelector("#admin-login-form");
const adminPasscodeInput = document.querySelector("#admin-passcode");
const adminLoginStatus = document.querySelector("#admin-login-status");
const importFileInput = document.querySelector("#admin-import-file");
const themeToggle = document.querySelector("#theme-toggle");
const themeToggleText = document.querySelector("#theme-toggle-text");
let platformData = null;

function applyTheme(theme, persist = false) {
  const isLight = theme === "light";

  if (isLight) {
    document.documentElement.setAttribute("data-theme", "light");
  } else {
    document.documentElement.removeAttribute("data-theme");
  }

  if (themeToggle) {
    themeToggle.setAttribute("aria-pressed", String(isLight));
    themeToggle.setAttribute("aria-label", isLight ? "Switch to dark mode" : "Switch to light mode");
  }

  if (themeToggleText) {
    themeToggleText.textContent = isLight ? "Dark" : "Light";
  }

  if (persist) {
    try {
      localStorage.setItem(THEME_KEY, isLight ? "light" : "dark");
    } catch {
      // Ignore storage restrictions.
    }
  }
}

function initTheme() {
  let savedTheme = "dark";

  try {
    savedTheme = localStorage.getItem(THEME_KEY) || savedTheme;
  } catch {
    // Keep fallback value.
  }

  applyTheme(savedTheme, false);

  themeToggle?.addEventListener("click", () => {
    const isLight = document.documentElement.getAttribute("data-theme") === "light";
    applyTheme(isLight ? "dark" : "light", true);
  });
}

function linesToArray(value) {
  return String(value || "")
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
}

function arrayToLines(value) {
  return Array.isArray(value) ? value.join("\n") : "";
}

function normalizeFieldValue(key, value) {
  if (["financialHighlights", "riskFactors", "whyInvest", "process", "content", "related"].includes(key)) {
    return linesToArray(value);
  }
  return value;
}

function displayFieldValue(key, value) {
  if (["financialHighlights", "riskFactors", "whyInvest", "process", "content", "related"].includes(key)) {
    return arrayToLines(value);
  }
  return value || "";
}

async function fetchDefaultData() {
  const response = await fetch("data/platform-content.json");
  return response.json();
}

function setStatus(message, type = "") {
  statusEl.textContent = message;
  statusEl.style.color = type === "error" ? "#ff9d9d" : type === "success" ? "#92f5ca" : "#aab7d0";
}

function setLoginStatus(message, type = "") {
  adminLoginStatus.textContent = message;
  adminLoginStatus.style.color = type === "error" ? "#ff9d9d" : "#aab7d0";
}

const ADMIN_PASSCODE = "RishamAdmin@2026";

function verifyAdminPasscode(passcode) {
  if (passcode !== ADMIN_PASSCODE) {
    throw new Error("Invalid passcode.");
  }

  return true;
}

function isAuthenticated() {
  return localStorage.getItem(AUTH_KEY) === "true";
}

function showAdmin() {
  adminLock.classList.add("hidden");
}

function hideAdmin() {
  adminLock.classList.remove("hidden");
  adminPasscodeInput.value = "";
}

function createField(key, label, type, value) {
  const field = document.createElement("div");
  field.className = `field ${type === "textarea" ? "full" : ""}`;
  const input = type === "textarea" ? document.createElement("textarea") : document.createElement("input");
  if (type !== "textarea") input.type = type;
  input.value = displayFieldValue(key, value);

  if (key === "price") {
    input.placeholder = "Example: ₹25L";
  }

  if (key === "rate") {
    input.placeholder = "Example: 18% - 24%";
  }

  input.dataset.field = key;
  field.innerHTML = `<label>${label}</label>`;
  field.appendChild(input);
  return field;
}

function createEditorCard(section, item = {}) {
  const config = sectionConfigs[section];
  const fragment = template.content.cloneNode(true);
  const card = fragment.querySelector(".edit-card");
  const title = fragment.querySelector(".edit-title");
  const grid = fragment.querySelector(".field-grid");
  const removeButton = fragment.querySelector(".remove-btn");
  title.textContent = config.title;

  config.fields.forEach(([key, label, type]) => {
    grid.appendChild(createField(key, label, type, item[key]));
  });

  removeButton.addEventListener("click", () => {
    card.remove();
  });

  return fragment;
}

function renderSection(section) {
  const container = editors[section];
  container.innerHTML = "";
  (platformData[section] || []).forEach((item) => {
    container.appendChild(createEditorCard(section, item));
  });
}

function renderAll() {
  Object.keys(editors).forEach(renderSection);
}

function readSection(section) {
  const config = sectionConfigs[section];
  return Array.from(editors[section].querySelectorAll(".edit-card"))
    .map((card) => {
      const item = {};
      config.fields.forEach(([key]) => {
        const input = card.querySelector(`[data-field="${key}"]`);
        item[key] = normalizeFieldValue(key, input?.value || "");
      });
      return item;
    })
    .filter((item) => Object.values(item).some((value) => (Array.isArray(value) ? value.length : String(value || "").trim())));
}

function collectData() {
  return {
    ...platformData,
    metrics: readSection("metrics"),
    opportunities: readSection("opportunities"),
    services: readSection("services"),
    insights: readSection("insights"),
    pastDeals: readSection("pastDeals"),
    experienceSectors: readSection("experienceSectors"),
    testimonials: readSection("testimonials"),
    whyRisham: readSection("whyRisham"),
  };
}

function downloadJson(data) {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "risham-platform-content.json";
  a.click();
  URL.revokeObjectURL(url);
}

function saveData() {
  try {
    const nextData = collectData();
    localStorage.setItem(STORAGE_KEY, JSON.stringify(nextData));
    platformData = nextData;
    setStatus("Changes saved successfully. Open the website on the same browser and same Live Server URL to see updates.", "success");
  } catch (error) {
    setStatus("Save failed. Browser storage may be blocked.", "error");
  }
}

async function resetData() {
  try {
    localStorage.removeItem(STORAGE_KEY);
    platformData = await fetchDefaultData();
    renderAll();
    setStatus("Content reset to default platform data.", "success");
  } catch (error) {
    setStatus("Reset failed.", "error");
  }
}

async function importData(file) {
  try {
    const text = await file.text();
    const json = JSON.parse(text);
    platformData = json;
    renderAll();
    localStorage.setItem(STORAGE_KEY, JSON.stringify(json));
    setStatus("JSON imported and saved successfully.", "success");
  } catch (error) {
    setStatus("Import failed. Use a valid JSON export file.", "error");
  }
}

document.querySelectorAll("[data-add-section]").forEach((button) => {
  button.addEventListener("click", () => {
    editors[button.dataset.addSection].appendChild(createEditorCard(button.dataset.addSection));
  });
});

document.querySelector("#save-admin-data")?.addEventListener("click", saveData);
document.querySelector("#export-admin-data")?.addEventListener("click", () => downloadJson(collectData()));
document.querySelector("#import-admin-data")?.addEventListener("click", () => importFileInput.click());
document.querySelector("#reset-admin-data")?.addEventListener("click", resetData);
document.querySelector("#logout-admin")?.addEventListener("click", () => {
  localStorage.removeItem(AUTH_KEY);
  hideAdmin();
  setStatus("Admin locked.", "");
});

importFileInput?.addEventListener("change", async (event) => {
  const file = event.target.files?.[0];
  if (file) {
    await importData(file);
  }
  importFileInput.value = "";
});

adminLoginForm?.addEventListener("submit", (event) => {
  event.preventDefault();

  const passcode = adminPasscodeInput.value.trim();
  if (!passcode) {
    setLoginStatus("Enter passcode.", "error");
    return;
  }

  try {
    verifyAdminPasscode(passcode);
    localStorage.setItem(AUTH_KEY, "true");
    showAdmin();
    adminPasscodeInput.value = "";
    setLoginStatus("");
    setStatus("Admin unlocked. You can now edit and save content.", "success");
  } catch (error) {
    setLoginStatus(error.message || "Wrong passcode.", "error");
  }
});

(async function init() {
  initTheme();

  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    platformData = saved ? JSON.parse(saved) : await fetchDefaultData();
    renderAll();
    setStatus("Admin panel ready. Save changes when you finish editing.");
  } catch (error) {
    setStatus("Failed to load admin data.", "error");
  }

  if (isAuthenticated()) {
    showAdmin();
  } else {
    hideAdmin();
  }
})();
