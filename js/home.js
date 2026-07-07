/* ============================================================
   home.js — Featured countries + search
   ============================================================ */

const FEATURED_CODES = [
  { code: "SAU", flag: "🇸🇦" },
  { code: "JOR", flag: "🇯🇴" },
  { code: "EGY", flag: "🇪🇬" },
  { code: "JPN", flag: "🇯🇵" },
];

async function renderFeatured() {
  const grid = document.getElementById("featured-grid");
  grid.innerHTML = `<p class="skeleton" data-i18n="loading"></p>`;
  applyTranslations();

  try {
    const countries = await Promise.all(
      FEATURED_CODES.map((f) => getCountryByCode(f.code))
    );
    grid.innerHTML = countries
      .map(
        (c) => `
      <div class="stamp-card" data-code="${c.cca3}">
        <div class="stamp-ring">
          <img src="${countryFlagUrl(c)}" alt="${c.flags?.alt || c.name.common}" />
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
    location.href = `details.html?code=${countries[0].cca3}`;
    return;
  }

  hint.style.display = "block";
  hint.textContent = t("search_multiple");

  box.innerHTML = countries
    .slice(0, 8)
    .map(
      (c) => `
    <div class="search-result-item" data-code="${c.cca3}">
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