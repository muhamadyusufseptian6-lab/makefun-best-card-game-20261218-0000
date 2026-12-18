// cards.js — the four houses and every card in the Lantern Court.
// Houses are told apart by colour AND shape, never by text alone:
// Ember ▲ burns Thorn ◆, Thorn ◆ drinks Tide ●, Tide ● douses Ember ▲.
// Star ★ stands outside the triangle: it neither doubles nor is doubled.

export const HOUSES = {
  ember: { name: "EMBER", shape: "▲", beats: "thorn", motto: "burns Thorn" },
  tide:  { name: "TIDE",  shape: "●", beats: "ember", motto: "douses Ember" },
  thorn: { name: "THORN", shape: "◆", beats: "tide",  motto: "drinks Tide" },
  star:  { name: "STAR",  shape: "★", beats: null,    motto: "outside the triangle" },
};

// keyword: guard | surge | mend | draw | blast | steal — one clear trick per card.
export const CARDS = [
  { id:"cinder-imp",     name:"Cinder Imp",        house:"ember", cost:1, atk:2, hp:1, art:"👺", kw:"surge", text:"Surge — strikes the moment it lands." },
  { id:"ash-archer",     name:"Ash Archer",        house:"ember", cost:2, atk:3, hp:2, art:"🏹", kw:"blast", text:"Blast 1 — singes the lane opposite." },
  { id:"kiln-golem",     name:"Kiln Golem",        house:"ember", cost:4, atk:4, hp:6, art:"🗿", kw:"guard", text:"Guard — its lane must fall first." },
  { id:"phoenix-herald", name:"Phoenix Herald",    house:"ember", cost:5, atk:5, hp:4, art:"🔥", kw:"mend",  text:"Mend 3 — relights your lanterns." },
  { id:"puddle-sprite",  name:"Puddle Sprite",     house:"tide",  cost:1, atk:1, hp:2, art:"💧", kw:"draw",  text:"Draw — splashes a card into hand." },
  { id:"mist-oracle",    name:"Mist Oracle",       house:"tide",  cost:2, atk:2, hp:3, art:"🔮", kw:"draw",  text:"Draw — she saw this card coming." },
  { id:"river-serpent",  name:"River Serpent",     house:"tide",  cost:3, atk:3, hp:4, art:"🐍", kw:"guard", text:"Guard — coils across its lane." },
  { id:"leviathan-cousin",name:"Leviathan's Cousin",house:"tide",cost:6, atk:7, hp:7, art:"🐙", kw:"guard", text:"Guard — smaller. Still enormous." },
  { id:"bramble-pup",    name:"Bramble Pup",       house:"thorn", cost:1, atk:1, hp:3, art:"🐶", kw:"guard", text:"Guard — loyal, thorny, brave." },
  { id:"vine-duelist",   name:"Vine Duelist",      house:"thorn", cost:2, atk:3, hp:2, art:"🌿", kw:"surge", text:"Surge — en garde, immediately." },
  { id:"spore-witch",    name:"Spore Witch",       house:"thorn", cost:3, atk:2, hp:4, art:"🍄", kw:"blast", text:"Blast 2 — a cough of spores." },
  { id:"old-oakheart",   name:"Old Oakheart",      house:"thorn", cost:5, atk:4, hp:8, art:"🌳", kw:"mend",  text:"Mend 4 — roots remember rain." },
  { id:"paper-crane",    name:"Paper Crane",       house:"star",  cost:1, atk:1, hp:1, art:"🕊", kw:"draw",  text:"Draw — a wish, folded small." },
  { id:"lantern-thief",  name:"Lantern Thief",     house:"star",  cost:2, atk:2, hp:2, art:"🏮", kw:"steal", text:"Steal — pockets 1 ember for you." },
  { id:"mirror-moth",    name:"Mirror Moth",       house:"star",  cost:3, atk:3, hp:3, art:"🦋", kw:"surge", text:"Surge — arrives already attacking." },
  { id:"comet-knight",   name:"Comet Knight",      house:"star",  cost:4, atk:5, hp:3, art:"☄", kw:"surge", text:"Surge — late, loud, on fire." },
  { id:"ninth-lantern",  name:"The Ninth Lantern", house:"star",  cost:6, atk:6, hp:6, art:"✨", kw:"mend",  text:"Mend 5 — the court holds its breath." },
  { id:"gutter-cat",     name:"Gutter Cat",        house:"ember", cost:2, atk:2, hp:2, art:"🐈", kw:"steal", text:"Steal — nine lives, one ember." },
];

export const cardById = (id) => CARDS.find((c) => c.id === id);

// A 20-card deck: two copies of the cheap tricks, one of each legend.
export function buildDeck() {
  const ids = [];
  for (const c of CARDS) ids.push(c.id);
  ids.push("cinder-imp", "puddle-sprite", "bramble-pup", "paper-crane", "ash-archer", "vine-duelist");
  return ids;
}

// Damage multiplier from the house triangle: weakness doubles, Star never does.
export function houseMultiplier(attackerHouse, defenderHouse) {
  return HOUSES[attackerHouse]?.beats === defenderHouse ? 2 : 1;
}
