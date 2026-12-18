/* Deck controller: stage scaling, keyboard / clicker navigation, and the slide transitions
   (vertical shutters, horizontal blinds, a diagonal slash, and an iris that opens from the press point). */
const DECK = (() => {
  const stage = document.getElementById("stage");
  const slides = [...document.querySelectorAll(".slide")];
  const tx = document.getElementById("tx");
  const iris = document.getElementById("iris");
  const dots = document.getElementById("dots");
  const num = document.getElementById("num");
  let cur = -1, moving = false, life = { alive: false };

  function fit() {
    const s = Math.min(innerWidth / 1920, innerHeight / 1080);
    stage.style.transform = `translate(-50%, -50%) scale(${s})`;
    stage.style.transformOrigin = "50% 50%";
  }
  addEventListener("resize", fit);
  fit();

  slides.forEach((_, i) => {
    const b = document.createElement("button");
    b.setAttribute("aria-label", `Slide ${i + 1}`);
    b.onclick = () => go(i);
    dots.appendChild(b);
  });

  function show(i) {
    life.alive = false;
    if (cur >= 0 && SLIDES[cur].leave) SLIDES[cur].leave();
    slides.forEach((s, j) => { s.classList.toggle("active", j === i); s.classList.remove("on"); });
    cur = i;
    [...dots.children].forEach((d, j) => { d.classList.toggle("now", j === i); d.classList.toggle("done", j < i); });
    num.textContent = `${i + 1} / ${slides.length}`;
    history.replaceState(null, "", `#${i + 1}`);
    life = { alive: true };
    const el = slides[i];
    getComputedStyle(el.querySelector("[data-in]") || el).opacity; // flush the hidden start state
    void el.offsetWidth;
    el.classList.add("on");
    SLIDES[i].enter(life, el);
  }

  const STRIPS = 12;
  async function transition(kind, swap, dir, origin) {
    if (FX.reduce) { swap(); return; }
    if (kind === "iris") {
      const [x, y] = origin || [1920 / 2, 1080 / 2];
      const px = `${(x / 1920) * 100}% ${(y / 1080) * 100}%`;
      await iris.animate([{ clipPath: `circle(0% at ${px})` }, { clipPath: `circle(150% at ${px})` }], { duration: 520, easing: "cubic-bezier(.7,0,.3,1)", fill: "forwards" }).finished;
      swap();
      await iris.animate([{ clipPath: `circle(150% at ${px})`, opacity: 1 }, { clipPath: `circle(0% at 50% 50%)`, opacity: 1 }], { duration: 560, easing: "cubic-bezier(.7,0,.3,1)", fill: "forwards" }).finished;
      return;
    }
    tx.className = "tx " + (kind === "h" ? "h" : kind === "diag" ? "diag" : "");
    tx.innerHTML = Array.from({ length: STRIPS }, () => "<i></i>").join("");
    const strips = [...tx.children];
    const axis = kind === "h" ? "scaleX" : "scaleY";
    const o1 = kind === "h" ? (dir > 0 ? "right" : "left") : dir > 0 ? "bottom" : "top";
    const o2 = kind === "h" ? (dir > 0 ? "left" : "right") : dir > 0 ? "top" : "bottom";
    const order = dir > 0 ? strips : strips.slice().reverse();
    await Promise.all(order.map((s, i) => {
      s.style.transformOrigin = o1;
      return s.animate([{ transform: `${axis}(0)` }, { transform: `${axis}(1)` }], { duration: 360, delay: i * 28, easing: "cubic-bezier(.7,0,.3,1)", fill: "forwards" }).finished;
    }));
    swap();
    await Promise.all(order.map((s, i) => {
      s.style.transformOrigin = o2;
      return s.animate([{ transform: `${axis}(1)` }, { transform: `${axis}(0)` }], { duration: 420, delay: i * 26, easing: "cubic-bezier(.7,0,.3,1)", fill: "forwards" }).finished;
    }));
    tx.innerHTML = "";
  }

  async function go(i, origin) {
    if (moving || i === cur || i < 0 || i >= slides.length) return;
    moving = true;
    const dir = i > cur ? 1 : -1;
    const kind = cur < 0 ? null : slides[i].dataset.tx || "v";
    if (kind) await transition(kind, () => show(i), dir, origin); else show(i);
    moving = false;
  }
  function next(origin) {
    const s = SLIDES[cur];
    if (s && s.step && s.step(life)) return;
    go(cur + 1, origin);
  }
  const prev = () => go(cur - 1);

  addEventListener("keydown", (e) => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    const k = e.key;
    // Right / PageDown always change slides. Space / Enter / Down play the slide's own step (demo scenario, tamper)
    // where it has one, and otherwise also move on.
    if (["ArrowRight", "PageDown"].includes(k)) { e.preventDefault(); go(cur + 1); }
    else if ([" ", "Enter", "ArrowDown"].includes(k)) { e.preventDefault(); next(); }
    else if (["ArrowLeft", "PageUp", "Backspace"].includes(k)) { e.preventDefault(); prev(); }
    else if (k === "Home") go(0);
    else if (k === "End") go(slides.length - 1);
    else if (/^[1-7]$/.test(k)) go(+k - 1);
    else if (k === "f" || k === "F") { document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.(); }
  });
  document.getElementById("next").onclick = (e) => {
    const r = stage.getBoundingClientRect(), s = r.width / 1920;
    go(cur + 1, [(e.clientX - r.left) / s, (e.clientY - r.top) / s]);
  };
  document.getElementById("prev").onclick = prev;

  // touch swipe for phones and tablets
  let tx0 = null;
  addEventListener("touchstart", (e) => { tx0 = e.touches[0].clientX; }, { passive: true });
  addEventListener("touchend", (e) => {
    if (tx0 == null) return;
    const dx = e.changedTouches[0].clientX - tx0;
    if (Math.abs(dx) > 60) dx < 0 ? go(cur + 1) : prev();
    tx0 = null;
  });

  const start = Math.min(slides.length, Math.max(1, parseInt(location.hash.slice(1), 10) || 1)) - 1;
  let shown = false;
  const first = () => { if (!shown) { shown = true; show(start); } };
  document.fonts?.ready.then(first);
  setTimeout(first, 1200);
  return { go, life: () => life };
})();
