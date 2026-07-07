/* ============================================================
   compare.js — Compare two countries side by side
   ============================================================ */

let nameToCode = {}; // lowercased name (en or ar) -> cca3
let allLite = [];

async function populateDatalists() {
  allLite = await getAllCountriesLite();
  nameToCode = {};
  allLite.forEach((c) => {
    nameToCode[c.name.common.toLowerCase()] = c.cca3;
    if (c.translations && c.translations.ara && c.translations.ara.common) {
      nameToCode[c.translations.ara.common] = c.cca3;
    }
  });

  const options = allLite
    .map((c) => `<option value="${getLang() === "ar" ? (c.translations?.ara?.common || c.name.common) : c.name.common}">`)
    .join("");
  document.getElementById("country-list-1").innerHTML = options;
  document.getElementById("country-list-2").innerHTML = options;
}

function findCodeByTypedName(text) {
  const key = text.trim().toLowerCase();
  if (nameToCode[key]) return nameToCode[key];
  // also try raw (non-lowercased) for Arabic strings
  if (nameToCode[text.trim()]) return nameToCode[text.trim()];
  // fallback: partial match
  const match = allLite.find(
    (c) =>
      c.name.common.toLowerCase().includes(key) ||
      (c.translations?.ara?.common || "").includes(text.trim())
  );
  return match ? match.cca3 : null;
}

function statRow(labelKey, val1, val2, higherIsBigger = true, rawNums = null) {
  let cls1 = "",
    cls2 = "";
  if (rawNums && rawNums[0] !== null && rawNums[1] !== null && rawNums[0] !== rawNums[1]) {
    const bigger = rawNums[0] > rawNums[1] ? 0 : 1;
    cls1 = bigger === 0 ? "cell-bigger" : "cell-smaller";
    cls2 = bigger === 1 ? "cell-bigger" : "cell-smaller";
  }
  return `
    <tr>
      <td class="stat-label" data-i18n="${labelKey}"></td>
      <td class="${cls1}">${val1}</td>
      <td class="${cls2}">${val2}</td>
    </tr>`;
}

function renderComparison(c1, c2) {
  const out = document.getElementById("compare-output");
  out.innerHTML = `
    <div class="compare-table-wrap">
      <table class="compare-table">
        <thead>
          <tr>
            <th data-i18n="compare_stat"></th>
            <th>
              <div class="compare-flag-cell">
                <img src="${countryFlagUrl(c1)}" alt="" />
                <span>${countryDisplayName(c1)}</span>
              </div>
            </th>
            <th>
              <div class="compare-flag-cell">
                <img src="${countryFlagUrl(c2)}" alt="" />
                <span>${countryDisplayName(c2)}</span>
              </div>
            </th>
          </tr>
        </thead>
        <tbody>
          ${statRow("capital", countryCapital(c1), countryCapital(c2))}
          ${statRow(
            "population",
            formatNumber(c1.population),
            formatNumber(c2.population),
            true,
            [c1.population ?? null, c2.population ?? null]
          )}
          ${statRow(
            "area",
            c1.area ? formatNumber(c1.area) + " " + t("km2") : t("na"),
            c2.area ? formatNumber(c2.area) + " " + t("km2") : t("na"),
            true,
            [c1.area ?? null, c2.area ?? null]
          )}
          ${statRow("region", c1.region || t("na"), c2.region || t("na"))}
          ${statRow("languages", countryLanguages(c1), countryLanguages(c2))}
          ${statRow("currency", countryCurrency(c1), countryCurrency(c2))}
        </tbody>
      </table>
    </div>
  `;
  applyTranslations();
}

let lastCodes = [null, null];

async function handleCompare() {
  const out = document.getElementById("compare-output");
  const v1 = document.getElementById("country-1-input").value;
  const v2 = document.getElementById("country-2-input").value;

  if (!v1 || !v2) {
    out.innerHTML = `<p class="hint-msg center">${t("compare_pick_both")}</p>`;
    return;
  }

  out.innerHTML = `<p class="skeleton">${t("loading")}</p>`;

  const code1 = findCodeByTypedName(v1);
  const code2 = findCodeByTypedName(v2);

  if (!code1 || !code2) {
    out.innerHTML = `<p class="hint-msg center">${t("country_not_found")}</p>`;
    return;
  }

  lastCodes = [code1, code2];

  try {
    const [c1, c2] = await Promise.all([getCountryByCode(code1), getCountryByCode(code2)]);
    renderComparison(c1, c2);
  } catch (e) {
    out.innerHTML = `<p class="hint-msg center">${t("country_not_found")}</p>`;
  }
}

function onLanguageChanged() {
  populateDatalists();
  if (lastCodes[0] && lastCodes[1]) handleCompare();
}

document.addEventListener("DOMContentLoaded", () => {
  populateDatalists();
  document.getElementById("compare-btn").addEventListener("click", handleCompare);
});