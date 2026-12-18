// input.js — mouse and keyboard control, turn pacing and event narration.
// Click a card, click a lane; or keys 1–6, Q/W/E, Space to strike, B to burn.

import { cardById } from "./cards.js";
import {
  beginTurn, burnCard, draftOffers, placeWager, playCard, settleWager,
  strikeLane, takeDraft,
} from "./engine.js";
import { executeFoePlay, planFoeTurn, readIntent } from "./ai.js";
import { cardElement, laneCenter, renderEnd, renderTable, showScreen } from "./render.js";
import { burst, floatNumber, sfx, toggleMute } from "./fx.js";

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const $ = (id) => document.getElementById(id);

export class Controller {
  constructor(state) {
    this.state = state;
    this.ui = { selected: null, burnMode: false };
    this.busy = false;
    this.bind();
    this.refresh(true);
  }

  refresh(justDealt = false) {
    renderTable(this.state, { ...this.ui, justDealt });
  }

  bind() {
    $("my-hand").addEventListener("click", (e) => {
      const el = e.target.closest(".card");
      if (el) this.pickCard(Number(el.dataset.handIndex));
    });
    $("my-board").addEventListener("click", (e) => {
      const cell = e.target.closest(".lane");
      if (cell) this.pickLane(Number(cell.dataset.lane));
    });
    $("end-btn").addEventListener("click", () => this.endTurn());
    $("burn-btn").addEventListener("click", () => {
      this.ui.burnMode = !this.ui.burnMode;
      this.state.log = this.ui.burnMode ? "Choose a card to burn for +1 ember." : "Your move.";
      this.refresh();
    });
    $("wager-btn").addEventListener("click", () => {
      if (placeWager(this.state)) {
        this.state.log = "Wager placed: deal 5+ damage this strike to draw 2 and gain 2 ember.";
        sfx.burn();
        this.refresh();
      }
    });
    $("mute-btn").addEventListener("click", () => { $("mute-btn").textContent = toggleMute() ? "✕" : "♪"; });
    document.addEventListener("keydown", (e) => this.key(e));
  }

  key(e) {
    if (this.state.phase === "over" || this.busy) return;
    const k = e.key.toLowerCase();
    if (k >= "1" && k <= "6") this.pickCard(Number(k) - 1);
    else if (k === "q") this.pickLane(0);
    else if (k === "w") this.pickLane(1);
    else if (k === "e") this.pickLane(2);
    else if (k === " ") { e.preventDefault(); this.endTurn(); }
    else if (k === "b") $("burn-btn").click();
    else if (k === "m") $("mute-btn").click();
    else if (k === "escape") { this.ui.selected = null; this.ui.burnMode = false; this.refresh(); }
  }

  myTurn() { return !this.busy && this.state.turn === "you" && this.state.phase === "play"; }

  pickCard(index) {
    if (!this.myTurn() || !this.state.you.hand[index]) return;
    if (this.ui.burnMode) {
      const ev = burnCard(this.state, index);
      if (ev) { this.state.log = `You burn ${ev.name} — the ember flares +1.`; sfx.burn(); }
      this.ui.burnMode = false;
      this.ui.selected = null;
      this.refresh();
      return;
    }
    const def = cardById(this.state.you.hand[index]);
    if (def.cost > this.state.you.ember) {
      this.state.log = `${def.name} costs ${def.cost} ember — you have ${this.state.you.ember}. Burn a card (B)?`;
      this.refresh();
      return;
    }
    this.ui.selected = this.ui.selected === index ? null : index;
    if (this.ui.selected != null) this.state.log = `${def.name}: choose a lane (Q W E).`;
    this.refresh();
  }

  async pickLane(lane) {
    if (!this.myTurn() || this.ui.selected == null) return;
    const events = playCard(this.state, "you", this.ui.selected, lane);
    this.ui.selected = null;
    if (!events) { this.refresh(); return; }
    sfx.play();
    await this.narrate(events);
    if (this.state.phase !== "over") {
      this.state.intent = readIntent(this.state);
      this.refresh();
    }
  }

  // Turn engine events into log lines, bursts, floating numbers and sound.
  async narrate(events) {
    for (const ev of events || []) {
      if (ev.type === "play") this.state.log = `${ev.side === "you" ? "You play" : "Madame Cinder plays"} ${ev.name}.`;
      if (ev.type === "resonance") { this.state.log = `RESONANCE! Two ${ev.house} cards grow +1/+1.`; sfx.resonance(); }
      if (ev.type === "heal") { this.state.log = `Mend — ${ev.side === "you" ? "your" : "her"} lanterns relight +${ev.amount}♥.`; sfx.heal(); }
      if (ev.type === "weakness") this.state.log = "House weakness — DOUBLE damage!";
      if (ev.type === "death") this.state.log = `${ev.name} falls.`;
      if (ev.type === "heroHit") {
        const c = laneCenter(ev.side, 1);
        floatNumber($("stage"), ev.side === "foe" ? 300 : 300, ev.side === "foe" ? 40 : 560, `-${ev.amount}♥`);
        burst(c.x, c.y, "#ff5d3c", 18);
        sfx.hurt();
        $("stage").classList.remove("shake"); void $("stage").offsetWidth; $("stage").classList.add("shake");
      }
      if (ev.type === "unitHit") {
        const c = laneCenter(ev.side, ev.lane);
        floatNumber($("stage"), c.x - 20, c.y - 60, `-${ev.amount}`);
      }
      this.refresh();
      await sleep(ev.type === "lunge" ? 60 : 260);
    }
  }

  async strikeAll(side) {
    for (let lane = 0; lane < 3; lane++) {
      if (!this.state[side].board[lane] || this.state.phase === "over") continue;
      const cell = document.querySelector(`.lane[data-side="${side}"][data-lane="${lane}"] .card`);
      if (cell) cell.classList.add(side === "you" ? "lunge-up" : "lunge-down");
      sfx.strike();
      await sleep(400);
      const events = strikeLane(this.state, side, lane, []);
      await this.narrate(events.filter((e) => e.type !== "lunge"));
      await sleep(180);
    }
  }

  async endTurn() {
    if (!this.myTurn()) return;
    this.busy = true;
    this.ui.selected = null;
    this.state.phase = "striking";
    this.state.log = "Your court strikes!";
    this.refresh();
    await this.strikeAll("you");
    const wager = settleWager(this.state);
    if (wager) {
      this.state.log = wager.type === "wagerWon"
        ? `WAGER WON — ${wager.damage} damage! Draw 2, +2 ember.`
        : `Wager lost — only ${wager.damage} damage. The lantern keeps your 2♥.`;
      if (wager.type === "wagerWon") sfx.resonance();
      this.refresh();
      await sleep(650);
    }
    if (this.state.phase === "over") return this.finish();

    // Madame Cinder's turn: upkeep, her telegraphed plays, then her strike.
    this.state.turn = "foe";
    this.state.phase = "play";
    beginTurn(this.state, "foe");
    this.state.log = "Madame Cinder considers the table…";
    this.refresh();
    await sleep(650);
    for (const planned of planFoeTurn(this.state)) {
      const events = executeFoePlay(this.state, planned);
      if (events) { sfx.play(); await this.narrate(events); await sleep(220); }
      if (this.state.phase === "over") return this.finish();
    }
    this.state.log = "Her court strikes!";
    this.refresh();
    await this.strikeAll("foe");
    if (this.state.phase === "over") return this.finish();

    this.state.round++;
    this.state.turn = "you";
    beginTurn(this.state, "you");
    this.state.intent = readIntent(this.state);
    this.state.log = `Round ${this.state.round}. Your move — ember ${this.state.you.ember}.`;
    this.busy = false;
    this.refresh(true);
    if (this.state.round % 3 === 0) await this.offerDraft();
  }

  async offerDraft() {
    this.busy = true;
    const offers = draftOffers(this.state);
    const row = $("draft-cards");
    row.innerHTML = "";
    $("draft").classList.remove("hidden");
    await new Promise((resolve) => {
      for (const id of offers) {
        const el = cardElement(id);
        el.addEventListener("click", () => {
          takeDraft(this.state, id);
          this.state.log = `Drafted ${cardById(id).name} — straight into your hand.`;
          sfx.resonance();
          resolve();
        });
        row.appendChild(el);
      }
    });
    $("draft").classList.add("hidden");
    this.busy = false;
    this.refresh(true);
  }

  finish() {
    this.busy = false;
    renderEnd(this.state);
    showScreen("end");
    if (this.state.winner === "you") sfx.win(); else sfx.lose();
  }
}
