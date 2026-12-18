// main.js — boots LANTERNFALL, fits the 1280x720 stage to the window, and
// stages deterministic screenshot scenes (?shot=table|title|win|lose&seed=n)
// from real engine state, so screenshots are renders of the game's own code.

import { newMatch, spawn } from "./engine.js";
import { Controller } from "./input.js";
import { renderEnd, renderTable, renderTitleCards, showScreen } from "./render.js";
import { startEmbers } from "./fx.js";

function fitStage() {
  const scale = Math.min(window.innerWidth / 1280, window.innerHeight / 720);
  document.getElementById("stage").style.transform =
    `translate(-50%,-50%) scale(${scale})`;
}
window.addEventListener("resize", fitStage);
fitStage();
startEmbers();
renderTitleCards();

const params = new URLSearchParams(location.search);
const seed = Number(params.get("seed") || 7);
const shot = params.get("shot");

function stagedTable() {
  // A mid-duel moment that shows every system at once: both boards filled,
  // a weakness lined up, resonance lit, her intent telegraphed, hands visible.
  const s = newMatch(seed);
  s.round = 4;
  s.foe.hp = 13; s.you.hp = 16;
  s.foe.ember = 2; s.foe.emberMax = 4;
  s.you.ember = 3; s.you.emberMax = 4;
  const kiln = spawn("kiln-golem"); kiln.hp = 4; kiln.hurt = true;
  s.foe.board = [kiln, spawn("river-serpent"), spawn("spore-witch")];
  const vine = spawn("vine-duelist"); vine.atk = 4; vine.hp = 3; vine.maxHp = 3; vine.buffed = true;
  const pup = spawn("bramble-pup"); pup.atk = 2; pup.hp = 4; pup.maxHp = 4; pup.buffed = true;
  s.you.board = [vine, spawn("ash-archer"), pup];
  s.you.playedThisTurn = [vine, pup]; // thorn resonance just lit
  s.you.hand = ["comet-knight", "mist-oracle", "lantern-thief", "cinder-imp", "ninth-lantern"];
  s.foe.hand = ["ash-archer", "paper-crane", "vine-duelist", "gutter-cat", "mist-oracle"];
  s.you.deck = s.you.deck.slice(0, 14);
  s.you.discard = 3;
  s.intent = "She will play ● TIDE centre — it doubles into your Ash Archer. Move it or lose it.";
  s.log = "RESONANCE! Vine Duelist and Bramble Pup grow +1/+1. Strike when ready.";
  return s;
}

function stagedEnd(won) {
  const s = newMatch(seed);
  s.phase = "over";
  s.winner = won ? "you" : "foe";
  s.round = won ? 8 : 9;
  s.foe.hp = won ? 0 : 6;
  s.you.hp = won ? 9 : 0;
  s.stats = { damageDealt: won ? 27 : 18, cardsPlayed: 14, resonances: 3, wagersWon: won ? 2 : 1, drafts: 2 };
  return s;
}

let controller = null;
function startMatch() {
  showScreen("table");
  controller = new Controller(newMatch(seed + Math.floor(Math.random() * 100000)));
}
document.getElementById("play-btn").addEventListener("click", startMatch);
document.getElementById("again-btn").addEventListener("click", startMatch);

if (shot === "table") {
  showScreen("table");
  renderTable(stagedTable(), {});
} else if (shot === "win" || shot === "lose") {
  const s = stagedEnd(shot === "win");
  renderEnd(s);
  showScreen("end");
} else if (shot === "title") {
  showScreen("title");
} else {
  showScreen("title");
}
