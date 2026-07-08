/* ============================================================
   details.js — Country details page
   ============================================================ */

let currentCountry = null;

function getCodeFromUrl() {
  const params = new URLSearchParams(location.search);
  return params.get("code");
}

function renderDetails(country) {
  currentCountry = country;
  const el = document.getElementById("details-content");
  const code = countryCode(country);
  const saved = isFavorite(code);
  const areaKm2 = countryAreaKm2(country);

  el.innerHTML = `
    <div class="details-card">
      <div class="details-header">
        <img class="details-flag" src="${countryFlagUrl(country)}" alt="${countryFlagAlt(country)}" />
        <div>
          <h1>${countryDisplayName(country)}</h1>
          <div class="official">${countryOfficialName(country)}</div>
        </div>
      </div>

      <div class="details-grid">
        <div class="detail-item">
          <div class="label" data-i18n="capital"></div>
          <div class="value">${countryCapital(country)}</div>
        </div>
        <div class="detail-item">
          <div class="label" data-i18n="population"></div>
          <div class="value">${formatNumber(country.population)} <span data-i18n="people"></span></div>
        </div>
        <div class="detail-item">
          <div class="label" data-i18n="region"></div>
          <div class="value">${country.region || t("na")}${country.subregion ? " · " + country.subregion : ""}</div>
        </div>
        <div class="detail-item">
          <div class="label" data-i18n="languages"></div>
          <div class="value">${countryLanguages(country)}</div>
        </div>
        <div class="detail-item">
          <div class="label" data-i18n="currency"></div>
          <div class="value">${countryCurrency(country)}</div>
        </div>
        <div class="detail-item">
          <div class="label" data-i18n="area"></div>
          <div class="value">${areaKm2 !== null ? formatNumber(areaKm2) + " " + t("km2") : t("na")}</div>
        </div>
      </div>

      <div class="details-actions">
        <button id="fav-btn" class="btn ${saved ? "btn-ghost" : "btn-stamp"}">
          ${saved ? t("saved_favorite") : t("save_favorite")}
        </button>
      </div>
    </div>
  `;

  applyTranslations();
  document.getElementById("fav-btn").addEventListener("click", toggleFavorite);
}

function toggleFavorite() {
  if (!currentCountry) return;
  const btn = document.getElementById("fav-btn");
  const code = countryCode(currentCountry);

  if (isFavorite(code)) {
    removeFavorite(code);
    btn.textContent = t("save_favorite");
    btn.classList.remove("btn-ghost");
    btn.classList.add("btn-stamp");
  } else {
    const arabicNative =
      currentCountry.names && currentCountry.names.native && currentCountry.names.native.ara;
    addFavorite({
      code,
      name: (currentCountry.names && currentCountry.names.common) || code,
      nameAr: (arabicNative && arabicNative.common) || (currentCountry.names && currentCountry.names.common) || code,
      flag: countryFlagUrl(currentCountry),
    });
    btn.textContent = t("saved_favorite");
    btn.classList.remove("btn-stamp");
    btn.classList.add("btn-ghost");
  }
}

async function loadCountry() {
  const code = getCodeFromUrl();
  const el = document.getElementById("details-content");
  if (!code) {
    el.innerHTML = `<div class="empty-state"><p>${t("country_not_found")}</p></div>`;
    return;
  }
  el.innerHTML = `<p class="skeleton">${t("loading")}</p>`;
  try {
    const country = await getCountryByCode(code);
    if (!country) throw new Error("not found");
    renderDetails(country);
  } catch (e) {
    console.error(e);
    el.innerHTML = `<div class="empty-state"><p>${t("country_not_found")}</p></div>`;
  }
}

function onLanguageChanged() {
  if (currentCountry) {
    renderDetails(currentCountry);
  }
}

document.addEventListener("DOMContentLoaded", loadCountry);