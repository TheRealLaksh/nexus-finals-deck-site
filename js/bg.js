/* Ambient background: streams of tool calls flowing left to right through the broker's gate line.
   Most pass (cream / forest); a few are attacks (rust) that stop at the gate and burst. */
const BG = (() => {
  const cv = document.getElementById("bg");
  const ctx = cv.getContext("2d");
  const W = 1920, H = 1080;
  cv.width = W; cv.height = H;
  let gateX = 1420, gateY = 460, focus = 1, target = 1;
  const parts = [], sparks = [];
  const COLORS = { ok: "243,236,223", good: "95,174,125", bad: "229,100,62", mon: "220,170,69" };

  function spawn() {
    const r = Math.random();
    const kind = r < .12 ? "bad" : r < .2 ? "mon" : r < .45 ? "good" : "ok";
    const lane = (Math.random() - .5) * 2;
    parts.push({ x: -40, lane, y0: gateY + lane * 520, kind, v: 2.2 + Math.random() * 3.2, len: 14 + Math.random() * 40, a: .25 + Math.random() * .55 });
  }
  for (let i = 0; i < 70; i++) { spawn(); parts[parts.length - 1].x = Math.random() * W; }

  function yAt(p) {
    // lanes converge toward the gate, then fan out again
    const d = Math.abs(p.x - gateX) / gateX;
    const squeeze = Math.min(1, Math.pow(d, 1.2) * 1.15);
    return gateY + p.lane * 520 * Math.max(.06, squeeze);
  }

  function burst(x, y) {
    for (let i = 0; i < 16; i++) {
      const a = Math.random() * Math.PI * 2, s = 1 + Math.random() * 5;
      sparks.push({ x, y, vx: Math.cos(a) * s - 1.5, vy: Math.sin(a) * s, life: 1 });
    }
  }

  function frame() {
    focus += (target - focus) * .05;
    ctx.clearRect(0, 0, W, H);
    // gate line
    const g = ctx.createLinearGradient(0, gateY - 420, 0, gateY + 420);
    g.addColorStop(0, "rgba(229,100,62,0)"); g.addColorStop(.5, `rgba(229,100,62,${.55 * focus})`); g.addColorStop(1, "rgba(229,100,62,0)");
    ctx.fillStyle = g; ctx.fillRect(gateX - 1.5, gateY - 420, 3, 840);
    if (Math.random() < .55) spawn();
    for (let i = parts.length - 1; i >= 0; i--) {
      const p = parts[i];
      const prevX = p.x;
      p.x += p.v * (p.x < gateX ? 1 + (1 - Math.abs(p.x - gateX) / gateX) : 1.4);
      if (p.kind === "bad" && prevX < gateX - 4 && p.x >= gateX - 4) { burst(gateX - 4, yAt(p)); parts.splice(i, 1); continue; }
      const y = yAt(p);
      ctx.strokeStyle = `rgba(${COLORS[p.kind]},${p.a * (p.kind === "ok" ? .55 : 1)})`;
      ctx.lineWidth = p.kind === "ok" ? 1.4 : 2.4;
      ctx.beginPath(); ctx.moveTo(p.x - p.len, y); ctx.lineTo(p.x, y); ctx.stroke();
      if (p.x > W + 60) parts.splice(i, 1);
    }
    for (let i = sparks.length - 1; i >= 0; i--) {
      const s = sparks[i];
      s.x += s.vx; s.y += s.vy; s.vy += .08; s.life -= .025;
      if (s.life <= 0) { sparks.splice(i, 1); continue; }
      ctx.fillStyle = `rgba(229,100,62,${s.life})`;
      ctx.fillRect(s.x, s.y, 3, 3);
    }
    requestAnimationFrame(frame);
  }
  if (!FX.reduce) requestAnimationFrame(frame);

  return {
    set(opts) {
      if (opts.gateX != null) gateX = opts.gateX;
      if (opts.gateY != null) gateY = opts.gateY;
      cv.style.opacity = opts.opacity != null ? opts.opacity : 1;
      target = opts.focus != null ? opts.focus : 1;
    },
  };
})();
