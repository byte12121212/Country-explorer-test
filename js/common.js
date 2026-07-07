/* ============================================================
   common.js — shared navbar/footer, favorites storage, API helpers
   Load AFTER i18n.js on every page.
   ============================================================ */

const API_BASE = "https://restcountries.com/v3.1";

/* ---------- shared navbar / footer ---------- */
function currentPage() {
  const path = location.pathname.split("/").pop() || "index.html";
  return path;
}

function renderNavbar() {
  const el = document.getElementById("navbar-placeholder");
  if (!el) return;
  const page = currentPage();
  const link = (href, key) =>
    `<a href="${href}" class="nav-link ${page === href ? "active" : ""}" data-i18n="${key}"></a>`;

  el.innerHTML = `
    <header class="navbar">
      <div class="navbar-inner">
        <a href="index.html" class="brand">
          <span class="brand-mark">🌍</span>
          <span data-i18n="site_name"></span>
        </a>
        <nav class="nav-links">
          ${link("index.html", "nav_home")}
          ${link("compare.html", "nav_compare")}
          ${link("favorites.html", "nav_favorites")}
          ${link("game.html", "nav_game")}
          ${link("about.html", "nav_about")}
        </nav>
        <div class="navbar-actions">
          ${
            getLang() === "ar"
              ? `<label class="numerals-toggle">
                  <input type="checkbox" id="numerals-check" ${localStorage.getItem("numerals") === "arabic" ? "checked" : ""} />
                  <span data-i18n="numerals_toggle"></span>
                </label>`
              : ""
          }
          <button id="random-btn" class="btn btn-ghost btn-small" data-i18n="random_button"></button>
          <button id="lang-switch" class="btn btn-stamp btn-small" data-i18n="lang_switch"></button>
        </div>
      </div>
    </header>
  `;

  document.getElementById("lang-switch").addEventListener("click", () => {
    setLang(getLang() === "ar" ? "en" : "ar");
    applyTranslations();
    renderNavbar();
    renderFooter();
    if (typeof onLanguageChanged === "function") onLanguageChanged();
  });

  document.getElementById("random-btn").addEventListener("click", goToRandomCountry);

  const numeralsCheck = document.getElementById("numerals-check");
  if (numeralsCheck) {
    numeralsCheck.addEventListener("change", () => {
      localStorage.setItem("numerals", numeralsCheck.checked ? "arabic" : "western");
      if (typeof onLanguageChanged === "function") onLanguageChanged();
    });
  }

  applyTranslations();
}

function renderFooter() {
  const el = document.getElementById("footer-placeholder");
  if (!el) return;
  el.innerHTML = `
    <footer class="site-footer">
      <div class="site-footer-inner">
        <p data-i18n="footer_text"></p>
        <p class="footer-rights" data-i18n="footer_rights"></p>
      </div>
    </footer>
  `;
  applyTranslations();
}

/* ---------- favorites (localStorage) ---------- */
const FAVORITES_KEY = "favorites";

function getFavorites() {
  try {
    return JSON.parse(localStorage.getItem(FAVORITES_KEY)) || [];
  } catch {
    return [];
  }
}

function isFavorite(cca3) {
  return getFavorites().some((c) => c.cca3 === cca3);
}

function addFavorite(country) {
  const favs = getFavorites();
  if (favs.some((c) => c.cca3 === country.cca3)) return;
  favs.push(country);
  localStorage.setItem(FAVORITES_KEY, JSON.stringify(favs));
}

function removeFavorite(cca3) {
  const favs = getFavorites().filter((c) => c.cca3 !== cca3);
  localStorage.setItem(FAVORITES_KEY, JSON.stringify(favs));
}

/* ---------- API helpers ---------- */
async function apiFetch(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error("API request failed: " + res.status);
  return res.json();
}

async function searchCountriesByName(name) {
  return apiFetch(`${API_BASE}/name/${encodeURIComponent(name)}`);
}

async function getCountryByCode(code) {
  const data = await apiFetch(`${API_BASE}/alpha/${encodeURIComponent(code)}`);
  return Array.isArray(data) ? data[0] : data;
}

async function getCountryByExactName(name) {
  const data = await apiFetch(`${API_BASE}/name/${encodeURIComponent(name)}?fullText=true`);
  return data[0];
}

/* light-weight list used for the random-country button + the flag game */
async function getAllCountriesLite() {
  const cached = sessionStorage.getItem("countries_lite");
  if (cached) return JSON.parse(cached);
  const data = await apiFetch(`${API_BASE}/all?fields=name,cca3,flags,translations`);
  sessionStorage.setItem("countries_lite", JSON.stringify(data));
  return data;
}

async function goToRandomCountry() {
  try {
    const list = await getAllCountriesLite();
    const pick = list[Math.floor(Math.random() * list.length)];
    location.href = `details.html?code=${pick.cca3}`;
  } catch (e) {
    console.error(e);
  }
}

/* ---------- display helpers used across pages ---------- */
function countryDisplayName(country) {
  if (getLang() === "ar") {
    return (country.translations && country.translations.ara && country.translations.ara.common) || country.name.common;
  }
  return country.name.common;
}

function countryOfficialName(country) {
  if (getLang() === "ar") {
    return (country.translations && country.translations.ara && country.translations.ara.official) || country.name.official;
  }
  return country.name.official;
}

function countryCapital(country) {
  return country.capital && country.capital.length ? country.capital.join(", ") : t("na");
}

function countryLanguages(country) {
  return country.languages ? Object.values(country.languages).join(", ") : t("na");
}

function countryCurrency(country) {
  if (!country.currencies) return t("na");
  return Object.values(country.currencies)
    .map((c) => `${c.name}${c.symbol ? " (" + c.symbol + ")" : ""}`)
    .join(", ");
}

function countryFlagUrl(country) {
  return (country.flags && (country.flags.svg || country.flags.png)) || "";
}

/* ---------- boot ---------- */
document.addEventListener("DOMContentLoaded", () => {
  renderNavbar();
  renderFooter();
});