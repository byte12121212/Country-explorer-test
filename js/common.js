/* ============================================================
   common.js — shared navbar/footer, favorites storage, API helpers
   Load AFTER i18n.js on every page.

   Talks to the official REST Countries v5 API (api.restcountries.com).
   v5 requires an API key on every request. NOTE: since this is a plain
   client-side app with no backend, this key is visible to anyone who
   views the page source / Network tab. That's fine for a local class
   project — just don't publish this key in a public repo or a public
   deployment. For that you'd want a small server-side proxy.
   ============================================================ */

const API_BASE = "https://api.restcountries.com/countries/v5";
const API_KEY = "rc_live_d1153daddf474944ad0c338f2f0c72b0";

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
  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${API_KEY}` },
  });

  let body = null;
  try {
    body = await res.json();
  } catch {
    body = null;
  }

  if (!res.ok) {
    const message =
      (body && body.errors && body.errors[0] && body.errors[0].message) ||
      `API request failed: ${res.status}`;
    const err = new Error(message);
    err.status = res.status;
    throw err;
  }

  return body;
}

/* v5 always wraps results as { data: { objects: [...], meta: {...} } } */
function unwrapObjects(payload) {
  return (payload && payload.data && payload.data.objects) || [];
}

async function searchCountriesByName(name) {
  try {
    const payload = await apiFetch(`${API_BASE}?q=${encodeURIComponent(name)}&limit=10`);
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
    const payload = await apiFetch(`${API_BASE}?q=${encodeURIComponent(normalized)}&limit=50`);
    const objects = unwrapObjects(payload);
    if (objects && objects.length) {
      const exactMatch = objects.find((country) => {
        const alpha3 = country.codes && country.codes.alpha_3 && country.codes.alpha_3.toUpperCase();
        const alpha2 = country.codes && country.codes.alpha_2 && country.codes.alpha_2.toUpperCase();
        const commonName = country.names && country.names.common && country.names.common.toUpperCase();
        return alpha3 === normalized || alpha2 === normalized || commonName === normalized;
      });
      if (exactMatch) return exactMatch;
    }
  } catch (e) {
    if (e.status !== 404) throw e;
  }

  try {
    const payload = await apiFetch(`${API_BASE}?codes=${encodeURIComponent(normalized)}&limit=1`);
    const objects = unwrapObjects(payload);
    if (objects && objects.length) {
      const country = objects[0];
      const alpha3 = country.codes && country.codes.alpha_3 && country.codes.alpha_3.toUpperCase();
      const alpha2 = country.codes && country.codes.alpha_2 && country.codes.alpha_2.toUpperCase();
      if (alpha3 === normalized || alpha2 === normalized) return country;
    }
  } catch (e) {
    // Ignore /codes route failures.
  }

  return null;
}

/* light-weight list used for compare autocomplete + the flag game.
   Free-tier max page size is 100, so we page through until done. */
async function getAllCountriesLite() {
  const cached = sessionStorage.getItem("countries_lite");
  if (cached) return JSON.parse(cached);

  const fields = "names.common,names.native,codes.alpha_3,flag.emoji,flag.url_svg,flag.url_png";
  const limit = 100;
  let offset = 0;
  let all = [];

  for (let i = 0; i < 4; i++) {
    const payload = await apiFetch(
      `${API_BASE}?response_fields=${fields}&limit=${limit}&offset=${offset}`
    );
    const objects = unwrapObjects(payload);
    all = all.concat(objects);
    const meta = payload && payload.data && payload.data.meta;
    if (!meta || !meta.more) break;
    offset += limit;
  }

  sessionStorage.setItem("countries_lite", JSON.stringify(all));
  return all;
}

async function goToRandomCountry() {
  try {
    const countPayload = await apiFetch(`${API_BASE}?limit=1&response_fields=codes.alpha_3`);
    const total = (countPayload && countPayload.data && countPayload.data.meta && countPayload.data.meta.total) || 250;
    const offset = Math.floor(Math.random() * total);
    const payload = await apiFetch(
      `${API_BASE}?limit=1&offset=${offset}&response_fields=codes.alpha_3`
    );
    const objects = unwrapObjects(payload);
    if (objects[0] && objects[0].codes) {
      location.href = `details.html?code=${objects[0].codes.alpha_3}`;
    }
  } catch (e) {
    console.error(e);
  }
}

/* ---------- display helpers used across pages ---------- */
function countryCode(country) {
  return (country.codes && (country.codes.alpha_3 || country.codes.alpha_2)) || "";
}

function countryDisplayName(country) {
  if (getLang() === "ar") {
    const arabicNative = country.names && country.names.native && country.names.native.ara;
    if (arabicNative && arabicNative.common) return arabicNative.common;
  }
  return (country.names && country.names.common) || t("na");
}

function countryOfficialName(country) {
  if (getLang() === "ar") {
    const arabicNative = country.names && country.names.native && country.names.native.ara;
    if (arabicNative && arabicNative.official) return arabicNative.official;
  }
  return (country.names && (country.names.official || country.names.common)) || t("na");
}

function countryCapital(country) {
  return country.capitals && country.capitals.length
    ? country.capitals.map((c) => c.name).join(", ")
    : t("na");
}

function countryLanguages(country) {
  return country.languages && country.languages.length
    ? country.languages.map((l) => l.name).join(", ")
    : t("na");
}

function countryCurrency(country) {
  if (!country.currencies || !country.currencies.length) return t("na");
  return country.currencies
    .map((c) => `${c.name}${c.symbol ? " (" + c.symbol + ")" : ""}`)
    .join(", ");
}

function countryAreaKm2(country) {
  return country.area && typeof country.area.kilometers === "number"
    ? country.area.kilometers
    : null;
}

function countryFlagUrl(country) {
  return (country.flag && (country.flag.url_svg || country.flag.url_png)) || "";
}

function countryFlagAlt(country) {
  return `${t("flag_of")} ${countryDisplayName(country)}`;
}

/* ---------- boot ---------- */
document.addEventListener("DOMContentLoaded", () => {
  renderNavbar();
  renderFooter();
});