// ai.js — Madame Cinder's brain. System 5: her intent is telegraphed in plain
// words before she acts, so every one of her plays can be read and countered.
// She counters your houses, guards open lanes when hurt, and hunts resonance.

import { HOUSES, cardById, houseMultiplier } from "./cards.js";
import { playCard } from "./engine.js";

const houseName = (h) => `${HOUSES[h].shape} ${HOUSES[h].name}`;

// Score one possible play: lane control, house counters, hero pressure.
function scorePlay(state, cardId, lane) {
  const def = cardById(cardId);
  const yours = state.you.board[lane];
  let score = def.atk * 2 + def.hp + def.cost;
  if (yours) {
    if (houseMultiplier(def.house, yours.house) === 2) score += 9;      // she hunts weakness
    if (houseMultiplier(yours.house, def.house) === 2) score -= 7;      // and avoids feeding yours
    if (def.atk * houseMultiplier(def.house, yours.house) >= yours.hp) score += 6; // a kill
  } else {
    score += def.atk * 1.6;                                              // open lane = hero damage
    if (state.foe.hp <= 9 && def.kw === "guard") score += 5;             // hurt? wall up
  }
  if (state.foe.playedThisTurn.some((u) => u.house === def.house)) score += 5; // resonance
  if (def.kw === "mend" && state.foe.hp <= 11) score += 6;
  if (def.kw === "surge") score += 3;
  return score;
}

export function planFoeTurn(state) {
  const plays = [];
  const hand = [...state.foe.hand];
  let ember = state.foe.ember;
  const lanes = state.foe.board.map((u, i) => (u ? -1 : i)).filter((i) => i >= 0);
  while (lanes.length) {
    let best = null;
    for (const lane of lanes) {
      hand.forEach((cardId, hi) => {
        const def = cardById(cardId);
        if (def.cost > ember) return;
        const s = scorePlay(state, cardId, lane) + state.rng() * 1.5;
        if (!best || s > best.s) best = { s, cardId, lane, hi };
      });
    }
    if (!best) break;
    plays.push(best);
    ember -= cardById(best.cardId).cost;
    hand.splice(best.hi, 1);
    lanes.splice(lanes.indexOf(best.lane), 1);
    // mark the lane in a scratch way scorePlay can see via playedThisTurn
    state.foe.playedThisTurn.push({ house: cardById(best.cardId).house, planned: true });
  }
  state.foe.playedThisTurn = state.foe.playedThisTurn.filter((u) => !u.planned);
  return plays;
}

// The telegraph: what she will do next, in words a player can counter.
export function readIntent(state) {
  const plays = planFoeTurn(state);
  if (!plays.length) return "She folds her hands — no play this turn. Press her.";
  const first = cardById(plays[0].cardId);
  const laneNames = ["left", "centre", "right"];
  const target = state.you.board[plays[0].lane];
  if (target && houseMultiplier(first.house, target.house) === 2)
    return `She will play ${houseName(first.house)} ${laneNames[plays[0].lane]} — it doubles into your ${cardById(target.cardId).name}. Move it or lose it.`;
  if (!target)
    return `She eyes your open ${laneNames[plays[0].lane]} lane — ${first.atk} damage to your face unless you wall it.`;
  if (first.kw === "mend") return "She means to mend. Burst her down before the lanterns relight.";
  if (plays.length >= 2 && cardById(plays[1].cardId).house === first.house)
    return `She is setting a ${houseName(first.house)} resonance ${laneNames[plays[0].lane]} — break the pair.`;
  return `She will contest the ${laneNames[plays[0].lane]} lane with ${houseName(first.house)}.`;
}

// Execute her planned plays one by one (input.js paces them for animation).
export function executeFoePlay(state, planned) {
  const handIndex = state.foe.hand.indexOf(planned.cardId);
  if (handIndex < 0 || state.foe.board[planned.lane]) return null;
  return playCard(state, "foe", handIndex, planned.lane);
}
