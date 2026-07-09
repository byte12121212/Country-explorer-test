/* ============================================================
   common.js — shared navbar/footer, favorites storage, API helpers
   Load AFTER i18n.js on every page.

   Uses the public REST Countries v3 API (restcountries.com).
   This is a client-side app with no backend, so no API key is required.
   ============================================================ */

const API_BASE = "/api/rc";
const API_KEY = "";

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

function isFavorite(code) {
  return getFavorites().some((c) => c.code === code);
}

function addFavorite(country) {
  const favs = getFavorites();
  if (favs.some((c) => c.code === country.code)) return;
  favs.push(country);
  localStorage.setItem(FAVORITES_KEY, JSON.stringify(favs));
}

function removeFavorite(code) {
  const favs = getFavorites().filter((c) => c.code !== code);
  localStorage.setItem(FAVORITES_KEY, JSON.stringify(favs));
}

/* ---------- low-level API helpers ---------- */
// Fallback data source: public GitHub countries JSON (mledoze/countries)
async function fetchCountriesJson() {
  const cached = sessionStorage.getItem("countries_full_cache");
  if (cached) return JSON.parse(cached);
  const url = "https://raw.githubusercontent.com/mledoze/countries/master/countries.json";
  const res = await fetch(url);
  if (!res.ok) throw new Error("Failed to fetch countries dataset");
  const data = await res.json();
  sessionStorage.setItem("countries_full_cache", JSON.stringify(data));
  return data;
}

function mapCountryForApp(c) {
  const cca3 = c.cca3 || c.cca2 || "";
  const cca2 = c.cca2 || "";
  const flags = {
    svg: cca2 ? `https://flagcdn.com/256x192/${cca2.toLowerCase()}.png` : "",
    png: cca2 ? `https://flagcdn.com/w320/${cca2.toLowerCase()}.png` : "",
  };
  return {
    name: c.name || {},
    cca3: c.cca3,
    cca2: c.cca2,
    flags,
    region: c.region,
    subregion: c.subregion,
    capital: c.capital || [],
    languages: c.languages || {},
    currencies: c.currencies || {},
    area: c.area || null,
  };
}

async function getAllCountriesLite() {
  const cached = sessionStorage.getItem("countries_lite");
  if (cached) return JSON.parse(cached);
  const data = await fetchCountriesJson();
  const mapped = data.map(mapCountryForApp);
  sessionStorage.setItem("countries_lite", JSON.stringify(mapped));
  return mapped;
}

async function searchCountriesByName(name) {
  const list = await getAllCountriesLite();
  const q = name.trim().toLowerCase();
  if (!q) return [];
  return list.filter((c) => {
    const nm = (c.name && c.name.common) || "";
    return nm.toLowerCase().includes(q);
  }).slice(0, 50);
}

async function getCountryByCode(code) {
  const normalized = String(code || "").trim().toUpperCase();
  if (!normalized) return null;
  const list = await getAllCountriesLite();
  const found = list.find((c) => (c.cca3 && c.cca3.toUpperCase() === normalized) || (c.cca2 && c.cca2.toUpperCase() === normalized));
  return found || null;
}

async function goToRandomCountry() {
  try {
    const all = await getAllCountriesLite();
    if (!Array.isArray(all) || all.length === 0) return;
    const choice = all[Math.floor(Math.random() * all.length)];
    location.href = `details.html?code=${countryCode(choice)}`;
  } catch (e) {
    console.error(e);
  }
}

/* ---------- display helpers used across pages ---------- */
function countryCode(country) {
  return country.cca3 || country.cca2 || "";
}

function countryNativeNameAr(country) {
  const native = country.name && country.name.nativeName && country.name.nativeName.ara;
  if (native && (native.common || native.official)) return native.common || native.official;
  const trans = country.translations && country.translations.ara;
  if (trans && trans.common) return trans.common;
  return null;
}

function countryDisplayName(country) {
  if (getLang() === "ar") {
    const arabicName = countryNativeNameAr(country);
    if (arabicName) return arabicName;
  }
  return (country.name && country.name.common) || t("na");
}

function countryOfficialName(country) {
  if (getLang() === "ar") {
    const arabicName = countryNativeNameAr(country);
    if (arabicName) return arabicName;
  }
  return (country.name && (country.name.official || country.name.common)) || t("na");
}

function countryCapital(country) {
  return Array.isArray(country.capital) && country.capital.length
    ? country.capital.join(", ")
    : t("na");
}

function countryLanguages(country) {
  if (country.languages && typeof country.languages === "object") {
    return Object.values(country.languages).join(", ");
  }
  return t("na");
}

function countryCurrency(country) {
  if (!country.currencies || typeof country.currencies !== "object") return t("na");
  return Object.values(country.currencies)
    .map((c) => `${c.name}${c.symbol ? " (" + c.symbol + ")" : ""}`)
    .join(", ");
}

function countryAreaKm2(country) {
  return typeof country.area === "number" ? country.area : null;
}

function countryFlagUrl(country) {
  return (country.flags && (country.flags.svg || country.flags.png)) || "";
}

function countryFlagAlt(country) {
  return `${t("flag_of")} ${countryDisplayName(country)}`;
}

/* ---------- boot ---------- */
document.addEventListener("DOMContentLoaded", () => {
  renderNavbar();
  renderFooter();
});