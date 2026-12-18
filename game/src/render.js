// render.js — paints the table from engine state: hero bars, her face-down
// hand, both boards, your fanned hand, intent, resonance and the log line.
// Cards are DOM so values stay crisp at thumbnail size; fx.js adds the glow.

import { HOUSES, cardById } from "./cards.js";
import { lanternsLit } from "./engine.js";

const $ = (id) => document.getElementById(id);
const LANE_MARKS = ["Ⅰ", "Ⅱ", "Ⅲ"];

export function cardElement(cardId, { small = false, unit = null, key = null } = {}) {
  const def = cardById(cardId);
  const el = document.createElement("div");
  el.className = `card house-${def.house}${small ? " small" : ""}`;
  el.dataset.house = def.house;
  if (unit?.buffed) el.classList.add("buffed");
  if (unit?.hurt) el.classList.add("hurt");
  const atk = unit ? unit.atk : def.atk;
  const hp = unit ? unit.hp : def.hp;
  el.innerHTML = `
    <div class="cost" title="Ember cost">${def.cost}</div>
    <div class="band">${def.name}</div>
    <div class="art">${def.art}</div>
    <div class="house" title="${HOUSES[def.house].name}">${HOUSES[def.house].shape}</div>
    <div class="rules">${small ? def.text.split(" — ")[0] : def.text}</div>
    <div class="atk" title="Attack">${atk}</div>
    <div class="hp" title="Health"><span>${hp}<small>HP</small></span></div>
    ${key ? `<div class="key">${key}</div>` : ""}`;
  el.title = `${def.name} — ${HOUSES[def.house].shape} ${HOUSES[def.house].name} (${HOUSES[def.house].motto}). ${def.text}`;
  return el;
}

function pips(el, have, max) {
  el.innerHTML = Array.from({ length: max }, (_, i) =>
    i < have ? "◆" : '<span class="off">◆</span>').join("");
}

function paintHero(state, side) {
  const hero = state[side];
  $(`${side === "you" ? "my" : "foe"}-hp`).textContent = Math.max(0, hero.hp);
  $(`${side === "you" ? "my" : "foe"}-hp-fill`).style.width =
    `${Math.max(0, (hero.hp / hero.maxHp) * 100)}%`;
  pips($(`${side === "you" ? "my" : "foe"}-ember`), hero.ember, Math.max(hero.emberMax, 1));
}

function paintBoard(state, side, selectedLaneReady) {
  const row = $(side === "you" ? "my-board" : "foe-board");
  row.innerHTML = "";
  state[side].board.forEach((unit, lane) => {
    const cell = document.createElement("div");
    cell.className = "lane";
    cell.dataset.side = side;
    cell.dataset.lane = lane;
    if (side === "you" && !unit && selectedLaneReady) cell.classList.add("targetable");
    if (unit) cell.appendChild(cardElement(unit.cardId, { small: true, unit }));
    else cell.innerHTML = `<span class="lane-mark">${LANE_MARKS[lane]}</span>`;
    row.appendChild(cell);
  });
}

export function renderTable(state, ui = {}) {
  paintHero(state, "you");
  paintHero(state, "foe");
  $("intent-text").textContent = state.intent;
  $("round-label").textContent = `ROUND ${state.round}`;
  const lit = lanternsLit(state);
  $("score-pips").textContent = `🏮 ${"●".repeat(Math.ceil(lit / 3))}${"○".repeat(3 - Math.ceil(lit / 3))} ${lit}/9 lit`;
  $("log").textContent = state.log;
  $("deck-count").textContent = state.you.deck.length;
  $("discard-count").textContent = state.you.discard;

  // Her hand: face-down backs, count readable at a glance.
  const foeHand = $("foe-hand");
  foeHand.innerHTML = "";
  state.foe.hand.forEach((_, i) => {
    const back = document.createElement("div");
    back.className = "card back";
    back.style.transform = `rotate(${(i - (state.foe.hand.length - 1) / 2) * 5}deg)`;
    foeHand.appendChild(back);
  });

  paintBoard(state, "foe", false);
  paintBoard(state, "you", ui.selected != null);

  // Your hand, fanned; unaffordable cards dim, the selected one rises.
  const hand = $("my-hand");
  hand.innerHTML = "";
  const n = state.you.hand.length;
  state.you.hand.forEach((cardId, i) => {
    const def = cardById(cardId);
    const el = cardElement(cardId, { key: String(i + 1) });
    const tilt = (i - (n - 1) / 2) * 4.5;
    el.style.transform = `rotate(${tilt}deg) translateY(${Math.abs(i - (n - 1) / 2) * 7}px)`;
    el.dataset.handIndex = i;
    if (def.cost > state.you.ember) el.classList.add("unaffordable");
    if (ui.selected === i) el.classList.add("selected");
    if (ui.justDealt) el.classList.add("dealt");
    hand.appendChild(el);
  });

  const houses = state.you.playedThisTurn.map((u) => u.house);
  const resonating = houses.length >= 2 && new Set(houses).size < houses.length;
  $("resonance-pips").textContent = resonating ? "◆ ◆ RESONANT!" : `${"◆ ".repeat(Math.min(houses.length, 1))}${houses.length ? "○" : "○ ○"}`;
  $("resonance").style.color = resonating ? "#ffe27a" : "";
  $("wager-btn").classList.toggle("armed", state.wager);
  $("wager-btn").disabled = state.wager || state.phase !== "play" || state.turn !== "you";
  $("burn-btn").classList.toggle("armed", !!ui.burnMode);
  $("burn-btn").disabled = state.you.burnedThisTurn || state.phase !== "play" || state.turn !== "you";
  $("end-btn").disabled = state.phase !== "play" || state.turn !== "you";
}

export function renderTitleCards() {
  const row = $("title-cards");
  row.innerHTML = "";
  ["phoenix-herald", "leviathan-cousin", "ninth-lantern", "old-oakheart"].forEach((id, i) => {
    const el = cardElement(id);
    el.style.transform = `rotate(${-9 + i * 6}deg) translateY(${Math.abs(i - 1.5) * 10}px)`;
    row.appendChild(el);
  });
}

export function renderEnd(state) {
  const won = state.winner === "you";
  const end = $("end");
  end.classList.toggle("defeat", !won);
  $("end-title").textContent = won ? "VICTORY" : "THE LANTERNS DIM";
  $("end-line").textContent = won
    ? "All nine lanterns burn for you, Lantern Thief. Madame Cinder bows — and smiles like a rematch."
    : "Madame Cinder keeps her lanterns… this time. Shuffle up and steal them back.";
  $("end-lanterns").textContent = won ? "🏮 ".repeat(9).trim() : "🏮 ○ ○ ○ ○ ○ ○ ○ ○ ○";
  const s = state.stats;
  $("end-stats").innerHTML = [
    [state.round, "ROUNDS"], [s.damageDealt, "DAMAGE DEALT"], [s.cardsPlayed, "CARDS PLAYED"],
    [s.resonances, "RESONANCES"], [s.wagersWon, "WAGERS WON"], [s.drafts, "DRAFTED"],
  ].map(([v, label]) => `<div class="stat"><b>${v}</b><span>${label}</span></div>`).join("");
}

export function showScreen(name) {
  for (const id of ["title", "table", "end"]) $(id).classList.toggle("hidden", id !== name);
}

export function laneCenter(side, lane) {
  const cell = document.querySelector(`.lane[data-side="${side}"][data-lane="${lane}"]`);
  if (!cell) return { x: 640, y: 360 };
  const stage = $("stage").getBoundingClientRect();
  const r = cell.getBoundingClientRect();
  const scale = stage.width / 1280;
  return { x: (r.left - stage.left + r.width / 2) / scale, y: (r.top - stage.top + r.height / 2) / scale };
}
