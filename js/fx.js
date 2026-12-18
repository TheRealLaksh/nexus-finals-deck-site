/* Small animation helpers shared by every slide. Each async effect takes a `life` token; when the slide is left,
   life.alive turns false and the effect stops where it is. */
const FX = (() => {
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const GLYPHS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#$%&*<>/\\=+_{}[]";
  const sleep = (ms, life) => new Promise((res) => setTimeout(res, reduce ? 0 : ms)).then(() => !life || life.alive);
  const ease = (t) => 1 - Math.pow(1 - t, 4);

  function tween(ms, fn, life, curve = ease) {
    return new Promise((res) => {
      if (reduce) { fn(1); return res(true); }
      const t0 = performance.now();
      const tick = (now) => {
        if (life && !life.alive) return res(false);
        const t = Math.min(1, (now - t0) / ms);
        fn(curve(t));
        t < 1 ? requestAnimationFrame(tick) : res(true);
      };
      requestAnimationFrame(tick);
    });
  }

  /* Cipher-text to plain-text reveal, left to right. */
  function scramble(el, text, ms = 1100, life) {
    const chars = [...text];
    return tween(ms, (t) => {
      const done = Math.floor(chars.length * t);
      let out = "";
      for (let i = 0; i < chars.length; i++) {
        if (i < done || chars[i] === " ") out += chars[i];
        else out += GLYPHS[(Math.random() * GLYPHS.length) | 0];
      }
      el.textContent = out;
    }, life, (t) => t).then((ok) => { el.textContent = text; return ok; });
  }

  function count(el, from, to, ms = 1400, life, fmt) {
    const f = fmt || ((v) => Math.round(v).toLocaleString("en-US"));
    return tween(ms, (t) => { el.textContent = f(from + (to - from) * t); }, life);
  }

  async function type(el, text, cps = 260, life) {
    el.textContent = "";
    if (reduce) { el.textContent = text; return true; }
    const step = Math.max(1, Math.round(cps / 60));
    for (let i = 0; i < text.length; i += step) {
      if (life && !life.alive) return false;
      el.textContent = text.slice(0, i + step);
      await new Promise(requestAnimationFrame);
    }
    el.textContent = text;
    return true;
  }

  const rot13 = (s) => s.replace(/[a-z]/gi, (c) => {
    const b = c <= "Z" ? 65 : 97;
    return String.fromCharCode(((c.charCodeAt(0) - b + 13) % 26) + b);
  });
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

  return { reduce, sleep, tween, scramble, count, type, rot13, esc, ease };
})();
