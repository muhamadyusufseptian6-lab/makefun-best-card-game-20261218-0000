// fx.js — lantern embers on canvas, floating damage numbers, and a tiny
// WebAudio synth (no audio files): card snaps, strikes, heals, victory chime.

const canvas = () => document.getElementById("fx");
let embers = [];
let raf = null;

export function startEmbers() {
  const cv = canvas(), ctx = cv.getContext("2d");
  embers = Array.from({ length: 70 }, () => ({
    x: Math.random() * 1280, y: Math.random() * 720,
    r: 1 + Math.random() * 2.6, vy: -0.25 - Math.random() * 0.7,
    sway: Math.random() * Math.PI * 2, hue: 28 + Math.random() * 22,
  }));
  const tick = () => {
    ctx.clearRect(0, 0, 1280, 720);
    for (const e of embers) {
      e.y += e.vy; e.sway += 0.02; e.x += Math.sin(e.sway) * 0.4;
      if (e.y < -6) { e.y = 726; e.x = Math.random() * 1280; }
      const glow = ctx.createRadialGradient(e.x, e.y, 0, e.x, e.y, e.r * 4);
      glow.addColorStop(0, `hsla(${e.hue},100%,72%,.9)`);
      glow.addColorStop(1, "transparent");
      ctx.fillStyle = glow;
      ctx.beginPath(); ctx.arc(e.x, e.y, e.r * 4, 0, Math.PI * 2); ctx.fill();
    }
    raf = requestAnimationFrame(tick);
  };
  if (!raf) tick();
}

export function burst(x, y, color = "#ffb347", n = 26) {
  const cv = canvas(), ctx = cv.getContext("2d");
  const parts = Array.from({ length: n }, () => {
    const a = Math.random() * Math.PI * 2, v = 1.5 + Math.random() * 4.5;
    return { x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 1.4, life: 1 };
  });
  const step = () => {
    let alive = false;
    for (const p of parts) {
      if (p.life <= 0) continue;
      alive = true;
      p.x += p.vx; p.y += p.vy; p.vy += 0.12; p.life -= 0.03;
      ctx.globalAlpha = Math.max(0, p.life);
      ctx.fillStyle = color;
      ctx.beginPath(); ctx.arc(p.x, p.y, 3.2 * p.life + 0.6, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
    if (alive) requestAnimationFrame(step);
  };
  step();
}

export function floatNumber(stageEl, x, y, text, cls = "") {
  const el = document.createElement("div");
  el.className = `float-num ${cls}`;
  el.textContent = text;
  el.style.left = `${x}px`; el.style.top = `${y}px`;
  stageEl.appendChild(el);
  setTimeout(() => el.remove(), 1150);
}

// ---- sound: four oscillators and a filter, nothing to download ----
let audio = null, muted = false;
export function toggleMute() { muted = !muted; return muted; }
function tone(freq, dur = 0.14, type = "triangle", gain = 0.12, slideTo = null) {
  if (muted) return;
  try {
    audio = audio || new (window.AudioContext || window.webkitAudioContext)();
    const t = audio.currentTime;
    const osc = audio.createOscillator(), g = audio.createGain();
    osc.type = type; osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g).connect(audio.destination);
    osc.start(t); osc.stop(t + dur + 0.02);
  } catch { /* sound is decoration; never break the game for it */ }
}
export const sfx = {
  play: () => { tone(520, 0.1, "triangle", 0.1, 780); },
  strike: () => { tone(180, 0.18, "sawtooth", 0.09, 70); },
  hurt: () => { tone(140, 0.22, "square", 0.07, 60); },
  heal: () => { tone(660, 0.25, "sine", 0.1, 990); },
  resonance: () => { tone(880, 0.3, "sine", 0.11); setTimeout(() => tone(1320, 0.34, "sine", 0.1), 90); },
  burn: () => { tone(300, 0.3, "sawtooth", 0.06, 900); },
  win: () => [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.5, "triangle", 0.13), i * 150)),
  lose: () => [392, 330, 262, 196].forEach((f, i) => setTimeout(() => tone(f, 0.55, "sine", 0.12), i * 190)),
};
