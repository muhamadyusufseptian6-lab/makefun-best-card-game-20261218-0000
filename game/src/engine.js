// engine.js — the rules of LANTERNFALL. Pure state transitions, no DOM:
// render.js paints whatever this state says, ai.js decides Madame Cinder's plays.
//
// Six systems live here: (1) the house triangle, (2) three lanes that strike
// the lane opposite, (3) resonance for two cards of one house in a turn,
// (4) burn a card for ember / wager life on a big turn, (5) her readable
// intent, (6) a lantern draft every third round.

import { CARDS, buildDeck, cardById, houseMultiplier } from "./cards.js";

export const LANES = 3;
export const START_HP = 20;
export const MAX_EMBER = 7;
export const HAND_LIMIT = 7;

// Small seeded RNG so ?seed= screenshots and rematches are reproducible.
export function makeRng(seed) {
  let s = (seed >>> 0) || 1;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}

function shuffled(ids, rng) {
  const a = [...ids];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

let uid = 1;
export function spawn(cardId) {
  const c = cardById(cardId);
  return { uid: uid++, cardId, house: c.house, atk: c.atk, hp: c.hp, maxHp: c.hp, kw: c.kw, buffed: false, hurt: false };
}

function hero(rng) {
  return {
    hp: START_HP, maxHp: START_HP, ember: 1, emberMax: 1,
    deck: shuffled(buildDeck(), rng), hand: [], board: [null, null, null],
    discard: 0, playedThisTurn: [], burnedThisTurn: false,
  };
}

export function newMatch(seed = 7) {
  const rng = makeRng(seed);
  const state = {
    rng, round: 1, turn: "you", phase: "play", // play | striking | draft | over
    you: hero(rng), foe: hero(rng),
    wager: false, wagerDamage: 0, log: "Your move. Play a card, then strike.",
    stats: { damageDealt: 0, cardsPlayed: 0, resonances: 0, wagersWon: 0, drafts: 0 },
    winner: null, intent: "She is watching your lanes…",
  };
  for (let i = 0; i < 4; i++) { drawCard(state, state.you); drawCard(state, state.foe); }
  drawCard(state, state.you); // the thief goes first, one card richer
  return state;
}

export function drawCard(state, who) {
  if (who.hand.length >= HAND_LIMIT || who.deck.length === 0) return null;
  const id = who.deck.pop();
  who.hand.push(id);
  return id;
}

function heal(who, amount) { who.hp = Math.min(who.maxHp, who.hp + amount); }

// Play hand[index] into a lane. Returns an events list render/fx can narrate.
export function playCard(state, side, handIndex, lane) {
  const me = state[side], foe = state[side === "you" ? "foe" : "you"];
  const cardId = me.hand[handIndex];
  if (!cardId || me.board[lane]) return null;
  const def = cardById(cardId);
  if (def.cost > me.ember) return null;
  me.ember -= def.cost;
  me.hand.splice(handIndex, 1);
  const unit = spawn(cardId);
  me.board[lane] = unit;
  me.playedThisTurn.push(unit);
  if (side === "you") state.stats.cardsPlayed++;
  const events = [{ type: "play", side, lane, name: def.name }];

  // System 3 — resonance: second card of a house this turn grows both.
  const kin = me.playedThisTurn.filter((u) => u.house === unit.house && u !== unit);
  if (kin.length === 1) {
    for (const u of [kin[0], unit]) { u.atk += 1; u.hp += 1; u.maxHp += 1; u.buffed = true; }
    if (side === "you") state.stats.resonances++;
    events.push({ type: "resonance", side, house: unit.house });
  }
  // Keywords resolve on landing.
  if (def.kw === "mend") { const n = def.cost >= 6 ? 5 : def.cost >= 5 ? 4 : 3; heal(me, n); events.push({ type: "heal", side, amount: n }); }
  if (def.kw === "draw") { drawCard(state, me); events.push({ type: "draw", side }); }
  if (def.kw === "steal") { me.ember = Math.min(MAX_EMBER, me.ember + 1); events.push({ type: "steal", side }); }
  if (def.kw === "blast") {
    const n = def.cost >= 3 ? 2 : 1;
    const target = foe.board[lane];
    if (target) { damageUnit(state, side === "you" ? "foe" : "you", lane, n, events); }
    else { foe.hp -= n; events.push({ type: "heroHit", side: side === "you" ? "foe" : "you", amount: n }); }
  }
  if (def.kw === "surge") strikeLane(state, side, lane, events);
  checkEnd(state);
  return events;
}

export function damageUnit(state, side, lane, amount, events = []) {
  const unit = state[side].board[lane];
  if (!unit) return events;
  unit.hp -= amount;
  unit.hurt = true;
  events.push({ type: "unitHit", side, lane, amount, name: cardById(unit.cardId).name });
  if (unit.hp <= 0) {
    state[side].board[lane] = null;
    state[side].discard++;
    events.push({ type: "death", side, lane, name: cardById(unit.cardId).name });
  }
  return events;
}

// One lane strikes the lane opposite: double damage into a weak house,
// simultaneous counter-blow, or straight into the hero if the lane is empty.
export function strikeLane(state, side, lane, events = []) {
  const me = state[side], foeSide = side === "you" ? "foe" : "you", foe = state[foeSide];
  const attacker = me.board[lane];
  if (!attacker) return events;
  const defender = foe.board[lane];
  events.push({ type: "lunge", side, lane });
  if (!defender) {
    foe.hp -= attacker.atk;
    if (side === "you") { state.stats.damageDealt += attacker.atk; state.wagerDamage += attacker.atk; }
    events.push({ type: "heroHit", side: foeSide, amount: attacker.atk, by: cardById(attacker.cardId).name });
  } else {
    const mult = houseMultiplier(attacker.house, defender.house);
    const dealt = attacker.atk * mult;
    if (side === "you") state.wagerDamage += dealt;
    if (mult === 2) events.push({ type: "weakness", side, lane });
    const counter = defender.atk * houseMultiplier(defender.house, attacker.house);
    damageUnit(state, foeSide, lane, dealt, events);
    if (me.board[lane]) damageUnit(state, side, lane, counter, events);
  }
  checkEnd(state);
  return events;
}

// System 4a — burn a hand card for +1 ember, once a turn.
export function burnCard(state, handIndex) {
  const me = state.you;
  if (me.burnedThisTurn || !me.hand[handIndex]) return null;
  const [id] = me.hand.splice(handIndex, 1);
  me.discard++;
  me.burnedThisTurn = true;
  me.ember = Math.min(MAX_EMBER, me.ember + 1);
  return { type: "burn", name: cardById(id).name };
}

// System 4b — wager 2 life that this strike deals 5+; pays draw 2 + 2 ember.
export function placeWager(state) {
  if (state.wager || state.you.hp <= 2) return false;
  state.wager = true;
  state.wagerDamage = 0;
  state.you.hp -= 2;
  return true;
}

export function settleWager(state) {
  if (!state.wager) return null;
  state.wager = false;
  if (state.wagerDamage >= 5) {
    drawCard(state, state.you); drawCard(state, state.you);
    state.you.ember = Math.min(MAX_EMBER, state.you.ember + 2);
    state.stats.wagersWon++;
    return { type: "wagerWon", damage: state.wagerDamage };
  }
  return { type: "wagerLost", damage: state.wagerDamage };
}

// Start-of-turn upkeep: ember grows by one each round, refill, draw.
export function beginTurn(state, side) {
  const me = state[side];
  me.emberMax = Math.min(MAX_EMBER, state.round);
  me.ember = me.emberMax;
  me.playedThisTurn = [];
  me.burnedThisTurn = false;
  for (const u of me.board) if (u) u.hurt = false;
  drawCard(state, me);
}

// System 6 — every third round the lantern offers a draft of three.
export function draftOffers(state) {
  const offers = [];
  while (offers.length < 3) {
    const c = CARDS[Math.floor(state.rng() * CARDS.length)];
    if (!offers.includes(c.id)) offers.push(c.id);
  }
  return offers;
}

export function takeDraft(state, cardId) {
  state.you.deck.push(cardId);
  state.you.hand.push(cardId);
  state.stats.drafts++;
}

export function checkEnd(state) {
  if (state.phase === "over") return;
  if (state.foe.hp <= 0) { state.phase = "over"; state.winner = "you"; }
  else if (state.you.hp <= 0) { state.phase = "over"; state.winner = "foe"; }
}

export function lanternsLit(state) {
  // Nine lanterns, one per fifth of her life taken — the match score at a glance.
  return Math.max(0, Math.min(9, Math.round((1 - state.foe.hp / state.foe.maxHp) * 9)));
}
