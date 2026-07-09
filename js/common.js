/* ============================================================
   common.js — shared navbar/footer, favorites storage, API helpers
   Load AFTER i18n.js on every page.

   Uses the public REST Countries v3 API (restcountries.com).
   This is a client-side app with no backend, so no API key is required.
   ============================================================ */

const API_BASE = "https://restcountries.com/v3.1";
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
async function apiFetch(url) {
  const res = await fetch(url);

  let body = null;
  try {
    body = await res.json();
  } catch {
    body = null;
  }

  if (!res.ok) {
    const message =
      (body && body.message) ||
      (body && body.status && `API request failed: ${body.status}`) ||
      `API request failed: ${res.status}`;
    const err = new Error(message);
    err.status = res.status;
    throw err;
  }

  return body;
}

function unwrapObjects(payload) {
  return payload || [];
}

async function searchCountriesByName(name) {
  try {
    const payload = await apiFetch(`${API_BASE}/name/${encodeURIComponent(name)}?fullText=false`);
    return unwrapObjects(payload);
  } catch (e) {
    if (e.status === 404) return [];
    throw e;
  }
}

async function getCountryByCode(code) {
  const normalized = String(code || "").trim().toUpperCase();
  if (!normalized) return null;

  try {
    const payload = await apiFetch(`${API_BASE}/alpha/${encodeURIComponent(normalized)}`);
    const objects = unwrapObjects(payload);
    if (Array.isArray(objects) && objects.length) return objects[0];
    if (objects && objects.cca3) return objects;
  } catch (e) {
    if (e.status !== 404) throw e;
  }

  return null;
}

async function getAllCountriesLite() {
  const cached = sessionStorage.getItem("countries_lite");
  if (cached) return JSON.parse(cached);

  const fields = "name,cca3,flags,cca2,region,subregion,capital,languages,currencies,area";
  const payload = await apiFetch(`${API_BASE}/all?fields=${encodeURIComponent(fields)}`);
  const all = unwrapObjects(payload);
  sessionStorage.setItem("countries_lite", JSON.stringify(all));
  return all;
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