/* ============================================================
   favorites.js — Saved countries page
   ============================================================ */

function renderFavorites() {
  const el = document.getElementById("favorites-content");
  const favs = getFavorites();

  if (favs.length === 0) {
    el.innerHTML = `
      <div class="empty-state">
        <p data-i18n="favorites_empty"></p>
        <a href="index.html" class="btn btn-primary" data-i18n="favorites_explore"></a>
      </div>`;
    applyTranslations();
    return;
  }

  el.innerHTML = `
    <div class="favorites-grid">
      ${favs
        .map(
          (c) => `
        <div class="favorite-card" data-code="${c.cca3}">
          <img src="${c.flag}" alt="${c.name}" />
          <div class="name">${getLang() === "ar" ? c.nameAr || c.name : c.name}</div>
          <div class="favorite-card-actions">
            <a href="details.html?code=${c.cca3}" class="btn btn-ghost btn-small" data-i18n="view_details" style="justify-content:center"></a>
            <button class="btn btn-danger btn-small remove-btn" data-code="${c.cca3}" data-i18n="remove_favorite"></button>
          </div>
        </div>`
        )
        .join("")}
    </div>
  `;

  applyTranslations();

  el.querySelectorAll(".remove-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      removeFavorite(btn.dataset.code);
      renderFavorites();
    });
  });
}

function onLanguageChanged() {
  renderFavorites();
}

document.addEventListener("DOMContentLoaded", renderFavorites);