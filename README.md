# LANTERNFALL — Duel of the Ninth Lantern

[![make.fun bounty](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/muhamadyusufseptian6-lab/makefun-best-card-game-20261218-0000/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/muhamadyusufseptian6-lab/makefun-best-card-game-20261218-0000/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000)

A tactical card duel against Madame Cinder, Keeper of the Ninth Lantern.
Offline, desktop browser, keyboard + mouse, no build step, no network.

## Six systems, one table

1. **House triangle** — Ember ▲ burns Thorn ◆, Thorn ◆ drinks Tide ●, Tide ●
   douses Ember ▲; Star ★ stands outside. Weakness deals double damage.
2. **Three lanes** — every card strikes the lane opposite; an empty lane
   means the blow lands on the hero (20 life each).
3. **Resonance** — play two cards of one house in a turn and both grow +1/+1.
4. **Burn & wager** — torch a hand card for +1 ember, or bet 2 life that your
   strike deals 5+ to draw 2 and gain 2 ember.
5. **Read her intent** — Madame Cinder telegraphs her next play in plain
   words; counter the lane, the house, or the resonance she is setting up.
6. **Lantern draft** — every third round, draft 1 of 3 cards into your hand.

18 original cards (Cinder Imp, Leviathan's Cousin, The Ninth Lantern…), each
with one clear keyword: Guard, Surge, Mend, Draw, Blast or Steal.

## Play

Serve `game/` with any static server and open it, e.g.
`python3 -m http.server -d game 8080` → http://localhost:8080

Click a card, click a lane — or keys `1–6`, `Q W E`, `Space` to strike,
`B` to burn, `M` to mute.

## Layout

- `game/src/cards.js` — houses, the 18 cards, the triangle
- `game/src/engine.js` — rules and state (pure, no DOM)
- `game/src/ai.js` — Madame Cinder's brain and her telegraphed intent
- `game/src/render.js` — paints the table from state
- `game/src/input.js` — mouse/keyboard, turn pacing, narration
- `game/src/fx.js` — ember particles, floating numbers, WebAudio synth
- `main.ts` — copies `game/` + `screenshots/` out and writes `dossier.json`

Hand in locally: `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts`

---

Built for the make.fun "Make the best card game" bounty.
Join make.fun with referral code **515temp1**.
