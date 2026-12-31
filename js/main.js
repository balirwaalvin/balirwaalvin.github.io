/* Wires the page together. Each demo keeps its rules in its own module. */
import { Phone, CODE } from "./ussd.js";
import { newLoan, move, PEOPLE, STAGES, MOVES } from "./loan.js";
import { GATES, turn, chanceOfZero } from "./qubit.js";

const $ = (s, el = document) => el.querySelector(s), $$ = (s, el = document) => [...el.querySelectorAll(s)];
const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
const make = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
const goTo = (id) => {
  const el = document.getElementById(id); if (!el) return;
  if (el.tagName === "DETAILS") { showAll(); el.open = true; }
  el.scrollIntoView({ behavior: still ? "auto" : "smooth" });
};
const LINKS = { email: "mailto:sanyukalvin@gmail.com", github: "https://github.com/balirwaalvin", linkedin: "https://linkedin.com/in/balirwa-alvin", x: "https://x.com/badd_ug" };

/* The phone ---------------------------------------------------------------- */
const stage = $("#stage"), lcd = $("#lcd"), pad = $("#pad");
let view = null, timer = 0;
const phone = new Phone({
  onAction: (a) => {
    if (a.go) goTo(a.go);
    else if (a.open === "email") location.href = LINKS.email;
    else open(LINKS[a.open], "_blank", "noopener");
  },
  onChange: () => {
    view?.redraw();
    if (lcd.textContent !== phone.text) lcd.textContent = phone.text;
    snakeTimer();
  },
});
lcd.textContent = phone.text;
function snakeTimer() {
  const run = phone.mode === "snake" && !phone.snake.over;
  if (run && !timer) timer = setInterval(() => phone.tick(), 170);
  if (!run && timer) { clearInterval(timer); timer = 0; }
}

/* Key tones: real telephone tone pairs, off until asked for */
let audio = null, tones = false;
const LOW = [697, 770, 852, 941], HIGH = [1209, 1336, 1477], ORDER = "123456789*0#";
function beep(key) {
  if (!tones) return;
  audio ??= new AudioContext();
  const i = ORDER.indexOf(key), f = i < 0 ? [440] : [LOW[Math.floor(i / 3)], HIGH[i % 3]], t = audio.currentTime;
  const g = audio.createGain(); g.connect(audio.destination);
  g.gain.setValueAtTime(0.05, t); g.gain.setTargetAtTime(0, t + 0.1, 0.015);
  f.forEach((hz) => { const o = audio.createOscillator(); o.frequency.value = hz; o.connect(g); o.start(t); o.stop(t + 0.25); });
}
$("#tones").onclick = (e) => { tones = !tones; e.currentTarget.setAttribute("aria-pressed", tones); beep("5"); };

let dialling = false;
const press = (key) => { view?.push(key); beep(key); phone.press(key); };
const userPress = (key) => { if (!dialling) press(key); };
[["call", "Call"], ["back", "Back"], ["end", "End"], ...[..."123456789*0#"].map((d) => [d, d])].forEach(([id, text]) => {
  const b = make("button", { type: "button", textContent: text });
  b.setAttribute("aria-label", { "*": "Star", "#": "Hash" }[id] || text);
  b.onclick = () => userPress(id);
  b.onfocus = () => view?.focus(id);
  b.onblur = () => view?.focus(null);
  pad.append(b);
});
stage.addEventListener("keydown", (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  const arrows = { ArrowUp: "2", ArrowLeft: "4", ArrowRight: "6", ArrowDown: "8" };
  let k = /^[0-9*#]$/.test(e.key) ? e.key : { Backspace: "back", Escape: "end" }[e.key];
  if (phone.mode === "snake") k ??= arrows[e.key];
  if (e.key === "Enter" && e.target === stage) k = "call";
  if (k) { e.preventDefault(); userPress(k); }
});
$("#dial").onclick = async () => {
  if (dialling) return;
  dialling = true;
  stage.focus({ preventScroll: true });
  if (innerWidth < 900) stage.scrollIntoView({ behavior: still ? "auto" : "smooth", block: "center" });
  phone.idle();
  for (const k of [...CODE, "call"]) { press(k); await new Promise((r) => setTimeout(r, still ? 0 : 230)); }
  dialling = false;
};

/* The 3D view loads after the words. Without WebGL, the plain keypad stays. */
const fonts = document.fonts ? Promise.all([document.fonts.load("20px VT323"), document.fonts.load("600 20px 'Instrument Sans'")]).catch(() => {}) : Promise.resolve();
fonts.then(() => import("./phone3d.js")).then(({ mountPhone }) => {
  const canvas = $("#scene");
  view = mountPhone({ canvas, hero: $("#top"), stage, phone, still, onKey: userPress });
  document.documentElement.classList.add("has3d");
}).catch((err) => console.warn("3D phone unavailable, using the plain one.", err));

/* The name: letters widen near the pointer --------------------------------- */
const letters = $$("#name span").flatMap((line) => {
  const chars = [...line.textContent].map((c) => make("i", { textContent: c }));
  line.replaceChildren(...chars); return chars;
});
if (!still && matchMedia("(hover:hover)").matches) {
  let px = -999, py = -999, w = letters.map(() => 88), running = false;
  const step = () => {
    let busy = false;
    const boxes = letters.map((l) => l.getBoundingClientRect());
    letters.forEach((l, i) => {
      const b = boxes[i], d = Math.hypot(px - b.x - b.width / 2, py - b.y - b.height / 2);
      const goal = 88 + 62 * Math.exp(-((d / 130) ** 2)), next = w[i] + (goal - w[i]) * 0.14;
      if (Math.abs(next - w[i]) > 0.05) { busy = true; w[i] = next; l.style.fontVariationSettings = `"wdth" ${next.toFixed(1)}`; }
    });
    running = busy; if (busy) requestAnimationFrame(step);
  };
  $("#top").addEventListener("pointermove", (e) => { px = e.clientX; py = e.clientY; if (!running) { running = true; requestAnimationFrame(step); } });
}

/* Signal bars in the header fill up as you read ----------------------------- */
const bars = $$("#signal i"), onScroll = () => {
  const p = scrollY / Math.max(1, document.documentElement.scrollHeight - innerHeight);
  bars.forEach((b, i) => b.classList.toggle("on", p >= i / 4 - 0.01 && (i === 0 || p > i / 4)));
};
addEventListener("scroll", onScroll, { passive: true }); onScroll();
const spy = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) $$("nav a").forEach((a) => a.toggleAttribute("aria-current", a.hash === "#" + e.target.dataset.nav)); }), { rootMargin: "-45% 0px -50%" });
$$("[data-nav]").forEach((s) => spy.observe(s));

/* Section edges dissolve into the next colour ------------------------------- */
function edges() {
  for (const c of $$("canvas.edge")) {
    const s = 14, cols = Math.ceil(c.clientWidth / s), rows = 5, x = c.getContext("2d");
    c.width = cols * s; c.height = rows * s; c.style.height = rows * s + "px";
    x.fillStyle = getComputedStyle(c).color;
    let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let r = 0; r < rows; r++) for (let i = 0; i < cols; i++) if (rnd() < (r + 0.6) / rows) x.fillRect(i * s, r * s, s, s);
  }
}
edges();

/* PDM: the journey ---------------------------------------------------------- */
const shots = [
  ["Register", "duplicate-nin-refused", "The Parish Chief profiles a household. A national ID number that is already registered is refused, with a link to the record that holds it."],
  ["Appraise", "appraisal-form", "A SACCO official scores the business, the ability to repay and the group's word, and has to write down why."],
  ["Decide", "maker-checker", "Maker-checker: whoever appraised the loan is locked out of approving it. A second official must decide."],
  ["Repay", "loan-repaying-stepper", "Each payment gets a numbered receipt and a text message. A loan 90 days late is flagged as defaulted."],
  ["Check", "ussd-my-loan", "A household dials a code on any phone and sees its balance and next instalment, in English or Luganda."],
  ["Speak up", "complaint-resolved", "Someone asked for a bribe? Report it by USSD. If nobody resolves a complaint within 7 days, it moves up a level."],
  ["Oversee", "national-dashboard", "Totals for the officer's own area, from one village up to the whole country, always from live records."],
  ["Audit", "audit-log", "Every change is kept with who made it and when. The auditor can read everything and change nothing."],
];
const tabs = $("#journey"), img = $("#shot"), veil = $("#veil");
let current = 0;
function show(i, focus) {
  if (i === current && tabs.children[i].ariaSelected === "true") return;
  const [title, file, text] = shots[i];
  $$("button", tabs).forEach((b, n) => { b.ariaSelected = String(n === i); b.tabIndex = n === i ? 0 : -1; });
  if (focus) tabs.children[i].focus();
  $("#caption").textContent = text;
  if (!still && img.complete && img.naturalWidth && i !== current) dissolve();
  img.src = `assets/pdm/${file}.webp`; img.alt = `${title}: a screen from the PDM Tracking System`;
  current = i;
}
let run = 0;
function dissolve() {
  // Paint the old screen on top, then switch its blocks off in random order.
  const cols = 32, rows = 20, x = veil.getContext("2d"), id = ++run;
  veil.width = 960; veil.height = 600; x.drawImage(img, 0, 0, 960, 600);
  const cells = Array.from({ length: cols * rows }, (_, i) => i).sort(() => Math.random() - 0.5), start = performance.now();
  let done = 0;
  const step = (t) => {
    if (id !== run) return;
    const upTo = Math.min(cells.length, Math.floor(((t - start) / 520) * cells.length));
    for (; done < upTo; done++) x.clearRect((cells[done] % cols) * 30, Math.floor(cells[done] / cols) * 30, 30, 30);
    if (done < cells.length) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}
shots.forEach(([title], i) => {
  const b = make("button", { type: "button", role: "tab", textContent: title, onclick: () => show(i) });
  b.setAttribute("aria-controls", "panel"); tabs.append(b);
});
tabs.addEventListener("keydown", (e) => {
  const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
  if (d) { e.preventDefault(); show((current + d + shots.length) % shots.length, true); }
});
show(0);
new IntersectionObserver(([e], o) => { if (e.isIntersecting) { shots.forEach((s) => { new Image().src = `assets/pdm/${s[1]}.webp`; }); o.disconnect(); } }, { rootMargin: "400px" }).observe(tabs);

/* PDM: try to break the loan rules ------------------------------------------ */
let loan = newLoan(), who = PEOPLE[0];
const rail = $("#rail"), people = $("#people"), moves = $("#moves"), verdict = $("#verdict"), log = $("#log");
STAGES.forEach((s) => rail.append(make("li", { textContent: s })));
PEOPLE.forEach((p) => people.append(make("button", { type: "button", onclick: () => { who = p; drawLoan(); } }, make("b", { textContent: p.name }), p.title)));
MOVES.forEach((m) => moves.append(make("button", { type: "button", textContent: m.label, onclick: () => {
  const r = move(loan, m.id, who);
  verdict.textContent = r.ok ? `Allowed. ${r.message}` : `Refused. ${r.message}`;
  verdict.className = r.ok ? "yes" : "no";
  if (!still) verdict.animate(r.ok ? [{ transform: "scale(1.03)" }, { transform: "none" }] : [0, -7, 6, -4, 2, 0].map((x) => ({ transform: `translateX(${x}px)` })), 320);
  drawLoan();
  if (loan.status === "Paid out" && r.ok) verdict.textContent += ". Two officials, one signed trail. Reset and try to do it alone.";
} })));
function drawLoan() {
  const n = STAGES.indexOf(loan.status);
  $$("li", rail).forEach((li, i) => { li.className = i < n ? "past" : i === n ? "now" : ""; i === n ? li.setAttribute("aria-current", "step") : li.removeAttribute("aria-current"); });
  $$("button", people).forEach((b, i) => b.setAttribute("aria-pressed", PEOPLE[i] === who));
  log.replaceChildren(...loan.log.slice(0, 5).map((l) => make("li", { className: l.ok ? "" : "no" }, make("b", { textContent: `${l.who}, ${l.action.toLowerCase()}` }), l.ok ? l.message : "refused")));
  if (!loan.log.length) log.append(make("li", { textContent: "Nothing yet. Every attempt lands here." }));
}
$("#reset").onclick = () => { loan = newLoan(); who = PEOPLE[0]; verdict.className = ""; verdict.textContent = "Pick a person, then a move."; drawLoan(); };
drawLoan();

/* Omega: the Bloch sphere ---------------------------------------------------- */
{
  const c = $("#bloch"), x = c.getContext("2d");
  let v = [0, 0, 1], yaw = 0.6, pitch = 0.32, busy = false, trail = [], size = 0, drag = null, seen = false;
  const project = ([a, b, d]) => {
    const X = a * Math.sin(yaw) - b * Math.cos(yaw), Y0 = a * Math.cos(yaw) + b * Math.sin(yaw);
    return [size / 2 - X * size * 0.37, size / 2 - (d * Math.cos(pitch) - Y0 * Math.sin(pitch)) * size * 0.37, Y0 * Math.cos(pitch) + d * Math.sin(pitch)];
  };
  const path = (pts, colour, width) => {
    for (let i = 1; i < pts.length; i++) {
      const p = project(pts[i - 1]), q = project(pts[i]);
      x.globalAlpha = (p[2] + q[2]) / 2 > 0 ? 1 : 0.28; x.strokeStyle = colour; x.lineWidth = width;
      x.beginPath(); x.moveTo(p[0], p[1]); x.lineTo(q[0], q[1]); x.stroke();
    }
    x.globalAlpha = 1;
  };
  const ring = (f) => Array.from({ length: 73 }, (_, i) => f((i * Math.PI) / 36));
  const LIME = "#c8d94a", DIM = "#6d7a35", RED = "#ff7347";
  const draw = () => {
    if (!size) return;
    x.clearRect(0, 0, size, size); x.lineCap = "round";
    const g = x.createRadialGradient(size * 0.38, size * 0.32, size * 0.03, size / 2, size / 2, size * 0.38);
    g.addColorStop(0, "#38431f"); g.addColorStop(1, "#1c2213");
    x.fillStyle = g; x.beginPath(); x.arc(size / 2, size / 2, size * 0.37, 0, 7); x.fill();
    path(ring((t) => [Math.cos(t), Math.sin(t), 0]), DIM, 1.5);
    path(ring((t) => [Math.cos(t), 0, Math.sin(t)]), DIM, 1.5);
    path(ring((t) => [0, Math.cos(t), Math.sin(t)]), DIM, 1.5);
    path([[0, 0, -1], [0, 0, 1]], DIM, 1.5);
    path(trail, RED, 3);
    const [a, b] = project(v), o = size / 2;
    x.strokeStyle = LIME; x.lineWidth = 6; x.beginPath(); x.moveTo(o, o); x.lineTo(a, b); x.stroke();
    x.fillStyle = LIME; x.beginPath(); x.arc(a, b, 11, 0, 7); x.fill();
    x.font = "600 19px 'Instrument Sans', sans-serif"; x.textAlign = "center"; x.textBaseline = "middle"; x.fillStyle = "#eef2dc";
    [[[0, 0, 1.17], "|0⟩"], [[0, 0, -1.17], "|1⟩"], [[1.17, 0, 0], "|+⟩"], [[-1.17, 0, 0], "|−⟩"]].forEach(([p, t]) => { const q = project(p); x.fillText(t, q[0], q[1]); });
  };
  const read = () => {
    const p = Math.round(chanceOfZero(v) * 100);
    $("#p0").style.width = p + "%"; $("#p1").style.width = 100 - p + "%"; $("#n0").textContent = p + "%"; $("#n1").textContent = 100 - p + "%";
  };
  const say = (t) => { $("#qsay").textContent = t; };
  const SAY = {
    H: "H makes or undoes a superposition: from |0⟩, a perfect coin toss.", X: "X flips the qubit: |0⟩ and |1⟩ swap places.", Y: "Y flips the qubit and its phase together.",
    Z: "Z changes only the phase, so the odds stay the same.", S: "S is a quarter turn of phase. The odds stay the same.", T: "T is an eighth turn of phase. The odds stay the same.",
  };
  const apply = (name) => {
    if (busy) return;
    const { axis, angle } = GATES[name], from = v, t0 = performance.now(), ms = still ? 1 : 520; busy = true; trail = [from]; say(SAY[name]);
    const step = (t) => {
      const k = Math.min(1, Math.max(0, (t - t0) / ms)), e = k * k * (3 - 2 * k);
      v = turn(from, axis, angle * e); trail.push(v); draw(); read();
      if (k < 1) requestAnimationFrame(step); else busy = false;
    };
    requestAnimationFrame(step);
  };
  Object.keys(GATES).forEach((g) => $("#gates").append(make("button", { type: "button", textContent: g, ariaLabel: `Apply the ${g} gate`, onclick: () => apply(g) })));
  $("#measure").onclick = () => { if (busy) return; const zero = Math.random() < chanceOfZero(v); v = [0, 0, zero ? 1 : -1]; trail = []; draw(); read(); say(`You measured ${zero ? 0 : 1}. The superposition is gone, so measuring again gives ${zero ? 0 : 1} every time.`); };
  c.onpointerdown = (e) => { drag = [e.clientX, e.clientY, yaw, pitch]; c.setPointerCapture(e.pointerId); };
  c.onpointermove = (e) => { if (!drag) return; yaw = drag[2] + (e.clientX - drag[0]) * 0.01; pitch = Math.max(-1.2, Math.min(1.2, drag[3] + (e.clientY - drag[1]) * 0.01)); draw(); };
  c.onpointerup = c.onpointercancel = () => { drag = null; };
  new ResizeObserver(() => { size = c.clientWidth; const d = Math.min(devicePixelRatio, 2); c.width = c.height = size * d; x.setTransform(d, 0, 0, d, 0, 0); draw(); }).observe(c);
  if (!still) {
    const spinObserver = new IntersectionObserver(([e]) => { const was = seen; seen = e.isIntersecting; if (seen && !was) requestAnimationFrame(idle); });
    const idle = () => { if (!seen) return; if (!drag && !busy) { yaw += 0.0025; draw(); } requestAnimationFrame(idle); };
    spinObserver.observe(c);
  }
  read();
}

/* Projects: pixel icons, and tools that filter the list ---------------------- */
const ICONS = {
  coin: "00111100 01000010 10011001 10100001 10100001 10011001 01000010 00111100", leaf: "00000111 00011111 00111011 01110111 01101110 01011100 01110000 10000000",
  scan: "11100111 10000001 10111101 00100100 00100100 10111101 10000001 11100111", cart: "11000000 01111111 01000001 01111110 01000000 01111110 00000000 01100110",
  chat: "01111110 10000001 10110101 10000001 01111110 00110000 00100000 00000000", book: "01100110 10011001 10011001 10011001 10011001 10011001 01111110 00011000",
  grad: "00011000 01111110 11111111 01111110 01011010 01011010 01111110 00000000", net: "11000011 11000011 00100100 00011000 00011000 00100100 11000011 11000011",
  till: "00111110 00100010 00111110 01111111 01010101 01101011 01010101 01111111", path: "00000011 00000011 00001100 00001100 00110000 00110000 11000000 11000000",
  gem: "00111100 01011010 11111111 01000010 01100110 00100100 00011000 00011000", shirt: "01100110 11111111 11111111 10111101 00111100 00111100 00111100 00111100",
};
$$("[data-icon]").forEach((el) => {
  el.innerHTML = `<svg viewBox="0 0 8 8" aria-hidden="true">${ICONS[el.dataset.icon].split(" ").flatMap((r, y) => [...r].map((b, x) => (b === "1" ? `<rect x="${x}" y="${y}" width="1.02" height="1.02"/>` : ""))).join("")}</svg>`;
});
const rows = $$("#list details"), tools = $("#tools"), count = $("#count");
const names = [...new Set(rows.flatMap((r) => r.dataset.tools.split(",")))].map((n) => [n, rows.filter((r) => r.dataset.tools.split(",").includes(n)).length]).sort((a, b) => b[1] - a[1]);
const filter = (name) => {
  const go = () => {
    let n = 0;
    rows.forEach((r) => { r.hidden = !!name && !r.dataset.tools.split(",").includes(name); n += !r.hidden; });
    $$("button", tools).forEach((b) => b.setAttribute("aria-pressed", b.dataset.tool === (name || "")));
    count.textContent = name ? `${n} of ${rows.length} projects use ${name}` : `${rows.length} projects`;
  };
  document.startViewTransition && !still ? document.startViewTransition(go) : go();
};
function showAll() { rows.forEach((r) => { r.hidden = false; }); $$("button", tools).forEach((b) => b.setAttribute("aria-pressed", b.dataset.tool === "")); count.textContent = `${rows.length} projects`; }
[["", rows.length], ...names].forEach(([n, k]) => {
  const b = make("button", { type: "button", onclick: () => filter(b.getAttribute("aria-pressed") === "true" ? "" : n) }, n || "All", make("small", { textContent: k }));
  b.dataset.tool = n; tools.append(b);
});
showAll();

/* Method: records queue offline and sync when the signal returns -------------- */
{
  const sw = $("#net"), phoneBox = $("#queue"), cloud = $("#cloud"), status = $("#sync");
  const PEOPLE_SEEN = ["Visit 1: blood pressure", "Visit 2: weight", "Visit 3: next date", "Visit 4: SMS consent", "Visit 5: referral", "Visit 6: vaccine"];
  let online = false, made = 0, sending = false;
  const tell = () => { const q = phoneBox.children.length, s = cloud.children.length; status.textContent = `${q} waiting on the phone, ${s} safe on the server${online ? "" : ". No signal, no problem: keep saving."}`; };
  const flush = async () => {
    if (sending) return; sending = true;
    while (online && phoneBox.firstElementChild) {
      const el = phoneBox.firstElementChild, a = el.getBoundingClientRect();
      cloud.append(el); const b = el.getBoundingClientRect(); tell();
      if (!still) await el.animate([{ transform: `translate(${a.x - b.x}px,${a.y - b.y}px)` }, { transform: "none" }], { duration: 380, easing: "cubic-bezier(.3,.8,.3,1)" }).finished;
    }
    sending = false; tell();
  };
  $("#save").onclick = () => {
    if (cloud.children.length >= 6) cloud.replaceChildren();
    if (phoneBox.children.length >= 6) { status.textContent = "Six visits waiting. Turn the signal on to send them."; return; }
    phoneBox.append(make("li", { textContent: PEOPLE_SEEN[made++ % 6] })); tell(); if (online) flush();
  };
  sw.onclick = () => { online = !online; sw.setAttribute("aria-checked", online); tell(); if (online) flush(); };
  $("#save").click(); $("#save").click();
}

/* The portrait: a dot matrix that resolves under the pointer ------------------ */
{
  const c = $("#portrait"), x = c.getContext("2d"), pic = new Image();
  pic.onload = () => {
    const W = pic.width, H = pic.height, s = 7, off = make("canvas", { width: W, height: H }), o = off.getContext("2d", { willReadFrequently: true });
    o.drawImage(pic, 0, 0); const d = o.getImageData(0, 0, W, H).data, dots = [];
    for (let j = 0; j < H; j += s) for (let i = 0; i < W; i += s) {
      let l = 0, a = 0, n = 0;
      for (let q = 0; q < s && j + q < H; q += 2) for (let p = 0; p < s && i + p < W; p += 2) { const k = ((j + q) * W + i + p) * 4; l += 0.3 * d[k] + 0.59 * d[k + 1] + 0.11 * d[k + 2]; a += d[k + 3]; n++; }
      if (a / n > 120) dots.push([i, j, Math.min(1, Math.pow(1 - l / n / 255, 0.85) * 1.06)]);
    }
    c.width = W; c.height = H;
    let r = 0, goal = 0, mx = W * 0.45, my = H * 0.3, on = false;
    const draw = () => {
      r += (goal - r) * (still ? 1 : 0.14);
      x.clearRect(0, 0, W, H); x.fillStyle = "#171c10";
      for (const [i, j, k] of dots) {
        if (Math.hypot(i - mx, j - my) < r) continue;
        const z = s * k; x.fillRect(i + (s - z) / 2, j + (s - z) / 2, z, z);
      }
      if (r > 1) { x.save(); x.beginPath(); for (let j = 0; j < H; j += s) for (let i = 0; i < W; i += s) if (Math.hypot(i - mx, j - my) < r) x.rect(i, j, s, s); x.clip(); x.drawImage(pic, 0, 0); x.restore(); }
      if (Math.abs(goal - r) > 0.5) requestAnimationFrame(draw); else on = false;
    };
    const wake = () => { if (!on) { on = true; requestAnimationFrame(draw); } };
    const move = (e) => { const b = c.getBoundingClientRect(); mx = ((e.clientX - b.x) / b.width) * W; my = ((e.clientY - b.y) / b.height) * H; goal = 150; wake(); };
    c.onpointermove = move; c.onpointerdown = move; c.onpointerleave = () => { goal = 0; wake(); };
    draw();
  };
  pic.src = "assets/portrait.webp";
}

/* Contact -------------------------------------------------------------------- */
$("#copy").onclick = async (e) => {
  const b = e.currentTarget;
  try { await navigator.clipboard.writeText(LINKS.email.slice(7)); b.textContent = "Copied"; } catch { b.textContent = "Select it above"; }
  setTimeout(() => { b.textContent = "Copy address"; }, 1800);
};
const clock = () => { $("#clock").textContent = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: "Africa/Kampala" }).format(new Date()); };
clock(); setInterval(clock, 15000);
let lastWidth = innerWidth;
addEventListener("resize", () => { if (innerWidth !== lastWidth) { lastWidth = innerWidth; edges(); } });
