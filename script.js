// Dishes. "c" is the plate colour, and the colour sets the price.
const PRICE = { "#ffd21f": 4, "#2f6bff": 6, "#e3262e": 8 };
const DISHES = [
  { k: "onigiri", name: "Onigiri", c: "#ffd21f" }, { k: "futo", name: "Futomaki", c: "#2f6bff" },
  { k: "salmon", name: "Salmon nigiri", c: "#e3262e" }, { k: "spring", name: "Spring rolls", c: "#ffd21f" },
  { k: "temaki", name: "Temaki cone", c: "#2f6bff" }, { k: "rolls", name: "Mixed rolls", c: "#e3262e" },
];
const $ = (id) => document.getElementById(id), still = matchMedia("(prefers-reduced-motion: reduce)").matches;
const box = $("plates"), track = $("track"), paths = [...track.children];
let slots = [], mine = [], orders = [], len = 1, run = 0, speed = 1, want = 1, next = 0, W = 150, starts;

const price = (d) => PRICE[d.c];
const fill = (s, d) => {
  s.dish = d; s.el.hidden = false; s.el.style.setProperty("--c", d.c);
  s.el.innerHTML = `<img src="img/${d.k}.webp" alt="" width="120" height="90"><span>${d.name}</span>`;
  s.el.setAttribute("aria-label", `Take ${d.name}, $${price(d)}`);
};
// The belt is a rounded rectangle that starts under the curtain, so new plates come out from behind it.
const layout = () => {
  W = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--w"));
  const w = track.clientWidth, h = track.clientHeight, o = W / 2 + 4, r = W * 0.62;
  const d = `M${w / 2} ${o}H${w - o - r}a${r} ${r} 0 0 1 ${r} ${r}V${h - o - r}a${r} ${r} 0 0 1 ${-r} ${r}H${o + r}a${r} ${r} 0 0 1 ${-r} ${-r}V${o + r}a${r} ${r} 0 0 1 ${r} ${-r}Z`;
  for (const p of paths) p.setAttribute("d", d);
  len = paths[0].getTotalLength();
  const n = Math.floor(len / (W * 1.12));
  if (n !== slots.length) {
    box.innerHTML = "";
    slots = Array.from({ length: n }, () => {
      const el = document.createElement("button"), s = { el, lap: 0 };
      el.type = "button"; el.className = "plate"; el.onclick = () => take(s); box.append(el); fill(s, DISHES[next++ % DISHES.length]); return s;
    });
  }
  place();
};
const place = () => slots.forEach((s, i) => {
  const at = run + (i / slots.length) * len, lap = Math.floor(at / len), p = paths[0].getPointAtLength(at % len);
  s.x = p.x; s.y = p.y; s.el.style.transform = `translate(${p.x}px,${p.y}px)`;
  if (lap !== s.lap) { s.lap = lap; if (!s.dish || orders.length) fill(s, orders.shift() ?? DISHES[next++ % DISHES.length]); }
});
const frame = (t) => {
  const dt = Math.min(50, t - (starts ?? t)); starts = t;
  speed += (want - speed) * 0.08; run += dt * 0.001 * W * 0.42 * speed;
  paths[2].style.strokeDashoffset = -run % 30; place(); requestAnimationFrame(frame);
};
box.addEventListener("pointerover", () => (want = 0.12)); box.addEventListener("pointerout", () => (want = 1));
box.addEventListener("focusin", (e) => { if (e.target.matches(":focus-visible")) want = 0; }); box.addEventListener("focusout", () => (want = 1));

const take = (s) => {
  const d = s.dish; if (!d) return;
  const from = s.el.getBoundingClientRect(), to = $("pile").getBoundingClientRect();
  if (!still) {
    const g = s.el.cloneNode(true); g.className = "plate"; g.removeAttribute("aria-label"); g.setAttribute("aria-hidden", "true"); g.tabIndex = -1;
    Object.assign(g.style, { position: "fixed", margin: 0, transform: "none", left: from.left + "px", top: from.top + "px", zIndex: 9, pointerEvents: "none" });
    document.body.append(g);
    g.animate([{ transform: "none" }, { transform: `translate(${to.left + to.width / 2 - from.left - from.width / 2}px,${to.bottom - from.top - from.height}px) scale(.5)`, opacity: 0.2 }], { duration: 480, easing: "cubic-bezier(.4,0,.2,1)" }).onfinish = () => g.remove();
  }
  s.dish = null; s.el.hidden = true; want = 1;
  if (still) fill(s, orders.shift() ?? DISHES[next++ % DISHES.length]);
  mine.push(d); show(`${d.name}. Good choice.`);
};
const show = (text) => {
  const n = mine.length, sum = mine.reduce((a, d) => a + price(d), 0);
  $("pile").innerHTML = mine.map((d, i) => `<i style="--i:${i};--c:${d.c};--g:${Math.min(21, ($("pile").clientHeight - 34) / Math.max(1, n - 1))}px;${i < n - 1 ? "animation:none" : ""}"></i>`).join("");
  $("total").textContent = "$" + sum; $("count").textContent = n ? `${n} plate${n > 1 ? "s" : ""}` : "No plates yet";
  $("back").disabled = $("pay").disabled = !n;
  $("talk").textContent = n > 9 ? "That's a proper tower. The chef has noticed." : text; $("say").textContent = `${text} ${n} plates, $${sum}.`;
};
$("back").onclick = () => { const d = mine.pop(); show(`${d.name} goes back. No hard feelings.`); };
$("menu").innerHTML = DISHES.map((d, i) => `<button type="button" data-i="${i}"><span>${d.name}</span><span>$${price(d)}</span></button>`).join("");
const open = (on) => { $("menu").hidden = !on; $("ask").setAttribute("aria-expanded", on); };
$("ask").onclick = () => open($("menu").hidden);
$("menu").onclick = (e) => { const b = e.target.closest("button"); if (!b) return; const d = DISHES[b.dataset.i]; orders.push(d); open(false); $("ask").focus(); $("talk").textContent = $("say").textContent = `One ${d.name.toLowerCase()}, coming out from behind the curtain.`; };
addEventListener("keydown", (e) => { if (e.key === "Escape") open(false); });
document.addEventListener("click", (e) => { if (!e.target.closest(".ask")) open(false); });
$("pay").onclick = () => {
  const by = Object.entries(PRICE).map(([c, p]) => [c, p, mine.filter((d) => d.c === c).length]).filter((x) => x[2]);
  $("lines").innerHTML = by.map(([, p, n]) => `<li><span>${n} plate${n > 1 ? "s" : ""} at $${p}</span><b>$${n * p}</b></li>`).join("");
  $("sum2").textContent = $("total").textContent; $("bill").showModal();
};
$("again").onclick = () => $("bill").close();
$("bill").onclose = () => { mine = []; show("Take whatever you like when it comes past."); };
addEventListener("resize", layout); layout(); if (!still) requestAnimationFrame(frame);
