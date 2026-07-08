/* ============================================================
   home.js — Featured countries + search
   ============================================================ */

const FEATURED_CODES = ["SAU", "JOR", "EGY", "JPN"];

async function renderFeatured() {
  const grid = document.getElementById("featured-grid");
  grid.innerHTML = `<p class="skeleton" data-i18n="loading"></p>`;
  applyTranslations();

  try {
    const countries = await Promise.all(FEATURED_CODES.map((code) => getCountryByCode(code)));
    grid.innerHTML = countries
      .filter(Boolean)
      .map(
        (c) => `
      <div class="stamp-card" data-code="${countryCode(c)}">
        <div class="stamp-ring">
          <img src="${countryFlagUrl(c)}" alt="${countryFlagAlt(c)}" />
        </div>
        <div class="country-name">${countryDisplayName(c)}</div>
      </div>`
      )
      .join("");

    grid.querySelectorAll(".stamp-card").forEach((card) => {
      card.addEventListener("click", () => {
        location.href = `details.html?code=${card.dataset.code}`;
      });
    });
  } catch (e) {
    console.error(e);
    grid.innerHTML = `<p class="skeleton">${t("country_not_found")}</p>`;
  }
}

function renderSearchResults(countries) {
  const box = document.getElementById("search-results");
  const hint = document.getElementById("search-hint");

  if (!countries || countries.length === 0) {
    box.innerHTML = "";
    hint.style.display = "block";
    hint.textContent = t("search_no_results");
    return;
  }

  hint.style.display = "none";

  if (countries.length === 1) {
    location.href = `details.html?code=${countryCode(countries[0])}`;
    return;
  }

  hint.style.display = "block";
  hint.textContent = t("search_multiple");

  box.innerHTML = countries
    .slice(0, 8)
    .map(
      (c) => `
    <div class="search-result-item" data-code="${countryCode(c)}">
      <img src="${countryFlagUrl(c)}" alt="" />
      <span>${countryDisplayName(c)}</span>
    </div>`
    )
    .join("");

  box.querySelectorAll(".search-result-item").forEach((item) => {
    item.addEventListener("click", () => {
      location.href = `details.html?code=${item.dataset.code}`;
    });
  });
}

async function handleSearch(e) {
  e.preventDefault();
  const query = document.getElementById("search-input").value.trim();
  const box = document.getElementById("search-results");
  const hint = document.getElementById("search-hint");
  if (!query) return;

  box.innerHTML = "";
  hint.style.display = "block";
  hint.textContent = t("loading");

  try {
    const results = await searchCountriesByName(query);
    renderSearchResults(results);
  } catch (e) {
    console.error(e);
    box.innerHTML = "";
    hint.style.display = "block";
    hint.textContent = t("search_no_results");
  }
}

function onLanguageChanged() {
  renderFeatured();
}

document.addEventListener("DOMContentLoaded", () => {
  renderFeatured();
  document.getElementById("search-form").addEventListener("submit", handleSearch);
});