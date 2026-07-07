/* ============================================================
   game.js — Guess the Flag mini-game (stretch goal)
   ============================================================ */

let pool = [];
let score = 0;
let answerCode = null;
let answering = true;

function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function nameFor(c) {
  return getLang() === "ar" ? c.translations?.ara?.common || c.name.common : c.name.common;
}

function nextRound() {
  answering = true;
  document.getElementById("next-btn").style.display = "none";
  document.getElementById("game-feedback").textContent = "";

  const choices = shuffle(pool).slice(0, 4);
  const answer = choices[Math.floor(Math.random() * 4)];
  answerCode = answer.cca3;

  document.getElementById("game-flag").src = countryFlagUrl(answer);
  document.getElementById("game-flag").alt = answer.flags?.alt || "flag";

  const optsEl = document.getElementById("game-options");
  optsEl.innerHTML = shuffle(choices)
    .map((c) => `<button class="game-option" data-code="${c.cca3}">${nameFor(c)}</button>`)
    .join("");

  optsEl.querySelectorAll(".game-option").forEach((btn) => {
    btn.addEventListener("click", () => handleGuess(btn));
  });
}

function handleGuess(btn) {
  if (!answering) return;
  answering = false;
  const correctBtn = [...document.querySelectorAll(".game-option")].find(
    (b) => b.dataset.code === answerCode
  );
  const feedback = document.getElementById("game-feedback");

  if (btn.dataset.code === answerCode) {
    btn.classList.add("correct");
    feedback.textContent = t("game_correct");
    score++;
  } else {
    btn.classList.add("wrong");
    correctBtn.classList.add("correct");
    const correctCountry = pool.find((c) => c.cca3 === answerCode);
    feedback.textContent = `${t("game_wrong")} ${nameFor(correctCountry)}`;
    score = Math.max(0, score - 0); // score only goes up; no penalty
  }

  document.getElementById("score").textContent = formatNumber(score);
  document.getElementById("next-btn").style.display = "inline-flex";
}

async function initGame() {
  document.getElementById("game-options").innerHTML = `<p class="skeleton" data-i18n="loading"></p>`;
  applyTranslations();
  try {
    const all = await getAllCountriesLite();
    // keep only countries that actually have a flag image
    pool = all.filter((c) => countryFlagUrl(c));
    nextRound();
  } catch (e) {
    document.getElementById("game-options").innerHTML = `<p class="skeleton">${t("country_not_found")}</p>`;
  }
}

function onLanguageChanged() {
  if (pool.length) {
    document.getElementById("score").textContent = formatNumber(score);
    if (!answering) {
      // re-render feedback / labels in new language without changing the round
      nextRound();
    }
  }
}

document.addEventListener("DOMContentLoaded", () => {
  document.getElementById("next-btn").addEventListener("click", nextRound);
  initGame();
});