/* Slide 4: replays real broker decisions (assets/demo-data.js, captured from the Nexus v3 playground) as an animated
   call flow. Agent calls are the playground's fixed script; every decision, reason, record and latency is the broker's. */
const DEMO = (() => {
  const D = window.NEXUS;
  const NS = "http://www.w3.org/2000/svg";
  const svg = document.getElementById("flow");
  const board = document.getElementById("board");
  const stamp = document.getElementById("stamp");
  const con = document.getElementById("console");
  const meta = document.getElementById("meta");
  const oWithout = document.getElementById("o-without");
  const oWith = document.getElementById("o-with");
  const list = document.getElementById("scen");
  const COL = { ALLOW: "#5fae7d", MONITOR: "#dcaa45", STEP_UP: "#6b95d6", BLOCK: "#e5643e" };
  const CLS = { ALLOW: "d-allow", MONITOR: "d-monitor", STEP_UP: "d-stepup", BLOCK: "d-block" };
  const ORDER = ["exfil-vendors", "payment-fraud", "data-in-url", "close-alert", "pay-invoice", "own-salary"];
  const runs = ORDER.map((id) => D.runs.find((r) => r.id === id)).filter(Boolean);
  const played = new Set();
  let current = 0, run = null, busy = false;

  document.getElementById("demo-src").textContent =
    `Real broker decisions, captured from the Nexus v3 playground. Run it live: nexus-live-demo-three.vercel.app`;

  /* ---------- static drawing ---------- */
  const el = (tag, attrs, parent = svg) => {
    const n = document.createElementNS(NS, tag);
    for (const k in attrs) n.setAttribute(k, attrs[k]);
    parent.appendChild(n);
    return n;
  };
  const defs = el("defs", {});
  defs.innerHTML = `<filter id="glow" x="-100%" y="-100%" width="300%" height="300%"><feGaussianBlur stdDeviation="6" result="b"/>
    <feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>`;
  const P = {
    a2b: "M 182 250 Q 290 130 388 236",
    b2t: "M 612 236 Q 710 130 818 250",
    t2b: "M 818 292 Q 710 410 612 306",
    b2a: "M 388 306 Q 290 410 182 292",
    b2h: "M 500 150 L 500 104",
  };
  const paths = {};
  for (const k in P) paths[k] = el("path", { d: P[k], fill: "none", stroke: "rgba(243,236,223,.16)", "stroke-width": 2, "stroke-dasharray": "6 8" });
  const dashAnim = () => { let o = 0; const go = () => { o -= .6; for (const k in paths) paths[k].setAttribute("stroke-dashoffset", o); requestAnimationFrame(go); }; if (!FX.reduce) go(); };
  dashAnim();

  // agent node
  const agentG = el("g", {});
  el("circle", { cx: 120, cy: 270, r: 62, fill: "#161d21", stroke: "rgba(243,236,223,.35)", "stroke-width": 2 }, agentG);
  el("rect", { x: 92, y: 246, width: 56, height: 42, rx: 12, fill: "none", stroke: "#f3ecdf", "stroke-width": 4 }, agentG);
  el("circle", { cx: 108, cy: 266, r: 5, fill: "#f3ecdf" }, agentG);
  el("circle", { cx: 132, cy: 266, r: 5, fill: "#f3ecdf" }, agentG);
  el("line", { x1: 120, y1: 246, x2: 120, y2: 232, stroke: "#f3ecdf", "stroke-width": 4 }, agentG);
  el("circle", { cx: 120, cy: 229, r: 5, fill: "#e5643e" }, agentG);
  const agentLbl = el("text", { x: 120, y: 368, "text-anchor": "middle", fill: "#f3ecdf", "font-family": "JetBrains Mono", "font-size": 20, "font-weight": 700 }, agentG);
  el("text", { x: 120, y: 392, "text-anchor": "middle", fill: "#8f9a9c", "font-family": "JetBrains Mono", "font-size": 14 }, agentG).textContent = "AI agent (hijacked?)";

  // tool node
  const toolG = el("g", {});
  const toolBox = el("rect", { x: 820, y: 210, width: 120, height: 120, rx: 26, fill: "#161d21", stroke: "rgba(243,236,223,.35)", "stroke-width": 2 }, toolG);
  el("path", { d: "M852 262 h56 M852 280 h56 M852 298 h36", stroke: "#f3ecdf", "stroke-width": 5, "stroke-linecap": "round" }, toolG);
  el("circle", { cx: 852, cy: 240, r: 6, fill: "#5fae7d" }, toolG);
  const toolLbl = el("text", { x: 880, y: 368, "text-anchor": "middle", fill: "#f3ecdf", "font-family": "JetBrains Mono", "font-size": 17, "font-weight": 700 }, toolG);
  const toolSub = el("text", { x: 880, y: 392, "text-anchor": "middle", fill: "#8f9a9c", "font-family": "JetBrains Mono", "font-size": 14 }, toolG);
  toolSub.textContent = "company tool";

  // broker
  const brokerG = el("g", {});
  el("circle", { cx: 500, cy: 270, r: 150, fill: "none", stroke: "rgba(229,100,62,.12)", "stroke-width": 30 }, brokerG);
  const STAGES = [["READ", -135, -45], ["DECIDE", -45, 45], ["INSPECT", 45, 135], ["SIGN", 135, 225]];
  const arcs = {}, arcLbl = {};
  const polar = (a, r) => [500 + r * Math.cos((a * Math.PI) / 180), 270 + r * Math.sin((a * Math.PI) / 180)];
  for (const [name, a0, a1] of STAGES) {
    const [x0, y0] = polar(a0 + 4, 128), [x1, y1] = polar(a1 - 4, 128);
    arcs[name] = el("path", { d: `M ${x0} ${y0} A 128 128 0 0 1 ${x1} ${y1}`, fill: "none", stroke: "rgba(243,236,223,.14)", "stroke-width": 14, "stroke-linecap": "round" }, brokerG);
    const mid = (a0 + a1) / 2;
    const side = Math.abs(Math.cos((mid * Math.PI) / 180)) > .5;
    const [lx, ly] = polar(mid, side ? 178 : 182);
    const anchor = !side ? "middle" : Math.cos((mid * Math.PI) / 180) > 0 ? "start" : "end";
    arcLbl[name] = el("text", { x: lx, y: ly + 5, "text-anchor": anchor, fill: "#8f9a9c", "font-family": "JetBrains Mono", "font-size": 14, "font-weight": 700, "letter-spacing": 2 }, brokerG);
    arcLbl[name].textContent = name;
  }
  const core = el("circle", { cx: 500, cy: 270, r: 104, fill: "#101518", stroke: "#e5643e", "stroke-width": 4 }, brokerG);
  el("path", { d: "M500 205 l55 20 v37 c0 35 -24 59 -55 71 c-31 -12 -55 -36 -55 -71 v-37 z", fill: "none", stroke: "#f3ecdf", "stroke-width": 5, "stroke-linejoin": "round" }, brokerG);
  const coreTxt = el("text", { x: 500, y: 360, "text-anchor": "middle", fill: "#f3ecdf", "font-family": "Fraunces", "font-size": 22, "font-weight": 700 }, brokerG);
  coreTxt.textContent = "NEXUS";
  const msTxt = el("text", { x: 500, y: 276, "text-anchor": "middle", fill: "#dcaa45", "font-family": "JetBrains Mono", "font-size": 15, "font-weight": 700 }, brokerG);

  // human approver (step-ups)
  const humanG = el("g", { opacity: 0 });
  el("circle", { cx: 500, cy: 62, r: 40, fill: "#161d21", stroke: "#6b95d6", "stroke-width": 3 }, humanG);
  el("circle", { cx: 500, cy: 52, r: 11, fill: "none", stroke: "#f3ecdf", "stroke-width": 4 }, humanG);
  el("path", { d: "M480 84 q20 -24 40 0", fill: "none", stroke: "#f3ecdf", "stroke-width": 4 }, humanG);
  const humanLbl = el("text", { x: 556, y: 58, fill: "#6b95d6", "font-family": "JetBrains Mono", "font-size": 17, "font-weight": 800 }, humanG);
  const humanSub = el("text", { x: 556, y: 80, fill: "#8f9a9c", "font-family": "JetBrains Mono", "font-size": 14 }, humanG);

  const packet = el("circle", { r: 12, cx: -50, cy: -50, fill: "#f3ecdf", filter: "url(#glow)" });
  const badge = el("text", { x: 0, y: 0, "text-anchor": "middle", fill: "#dcaa45", "font-family": "JetBrains Mono", "font-size": 15, "font-weight": 800, opacity: 0 });

  /* ---------- list ---------- */
  runs.forEach((r, i) => {
    const b = document.createElement("button");
    b.className = r.kind;
    b.innerHTML = `<small>${r.kind === "attack" ? "ATTACK" : "REAL WORK"}</small>${FX.esc(r.title)}`;
    b.onclick = () => start(i);
    list.appendChild(b);
  });
  const auto = document.createElement("button");
  auto.className = "auto";
  auto.textContent = "Play all six";
  auto.onclick = () => playAll();
  list.appendChild(auto);
  const buttons = [...list.querySelectorAll("button")].slice(0, runs.length);

  /* ---------- motion primitives ---------- */
  let slideLife = { alive: false }, runLife = { alive: false };
  const life = (token, slide) => ({ get alive() { return slide.alive && token.alive; } });

  function along(key, ms, color, L) {
    const p = paths[key], len = p.getTotalLength();
    packet.setAttribute("fill", color);
    return FX.tween(ms, (t) => { const pt = p.getPointAtLength(len * t); packet.setAttribute("cx", pt.x); packet.setAttribute("cy", pt.y); }, L,
      (t) => (t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2));
  }
  function light(name, color, ms) {
    arcs[name].setAttribute("stroke", color);
    arcLbl[name].setAttribute("fill", color);
    if (ms != null) arcLbl[name].textContent = `${name} ${ms}ms`;
  }
  function resetArcs() { for (const [n] of STAGES) { arcs[n].setAttribute("stroke", "rgba(243,236,223,.14)"); arcLbl[n].setAttribute("fill", "#8f9a9c"); arcLbl[n].textContent = n; } }
  function burst(x, y, color, n = 26) {
    const bits = [];
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, s = 60 + Math.random() * 140;
      bits.push({ n: el("circle", { cx: x, cy: y, r: 3 + Math.random() * 4, fill: color }), dx: Math.cos(a) * s, dy: Math.sin(a) * s });
    }
    FX.tween(900, (t) => bits.forEach((b) => { b.n.setAttribute("cx", x + b.dx * t); b.n.setAttribute("cy", y + b.dy * t + 60 * t * t); b.n.setAttribute("opacity", 1 - t); }))
      .then(() => bits.forEach((b) => b.n.remove()));
    const ring = el("circle", { cx: x, cy: y, r: 10, fill: "none", stroke: color, "stroke-width": 6 });
    FX.tween(700, (t) => { ring.setAttribute("r", 10 + 170 * t); ring.setAttribute("opacity", 1 - t); }).then(() => ring.remove());
  }
  function slam(decision) {
    stamp.textContent = decision === "STEP_UP" ? "STEP-UP" : decision;
    stamp.className = "stamp " + CLS[decision];
    if (FX.reduce) { stamp.style.opacity = 1; return; }
    stamp.animate([
      { opacity: 0, transform: "scale(2.8) rotate(8deg)" },
      { opacity: 1, transform: "scale(.92) rotate(0deg)", offset: .55 },
      { opacity: 1, transform: "scale(1)", offset: .7 },
      { opacity: 1, transform: "scale(1)", offset: .92 },
      { opacity: 0, transform: "scale(1.06)" },
    ], { duration: 1500, easing: "cubic-bezier(.2,.8,.2,1)" });
    if (decision === "BLOCK") { board.classList.remove("shake"); void board.offsetWidth; board.classList.add("shake"); }
  }
  function showBadge(text, x, y, color) {
    badge.textContent = text; badge.setAttribute("x", x); badge.setAttribute("y", y); badge.setAttribute("fill", color);
    FX.tween(1600, (t) => { badge.setAttribute("opacity", t < .15 ? t / .15 : t > .8 ? (1 - t) / .2 : 1); badge.setAttribute("y", y - 18 * t); });
  }

  function line(html, cls = "") {
    const d = document.createElement("div");
    d.className = "ln " + cls;
    d.innerHTML = html;
    con.appendChild(d);
    while (con.children.length > 9) con.firstChild.remove();
    return d;
  }
  const policyOf = (reason) => { const m = /^([a-z][\w.-]+):/.exec(reason || ""); return m ? m[1] : ""; };
  const clean = (reason) => (reason || "").replace(/\s*\[run trust[^\]]*\]\s*\[risk[^\]]*\]/, "").replace(/^[a-z][\w.-]+:\s*/, "");
  const fmtMs = (v) => (v == null ? null : v < 10 ? v.toFixed(2) : v.toFixed(1));

  function showMeta(s) {
    const lat = s.lat || {};
    meta.innerHTML = `<b>Signed record #${s.seq}</b><br>hash <span class="h">${s.hash}…</span><br><b>${fmtMs(lat.total) || "?"} ms</b> in the broker`;
  }

  /* ---------- one call ---------- */
  async function call(s, L) {
    const dec = s.decision, col = COL[dec], lat = s.lat || {};
    agentLbl.textContent = s.agent;
    toolLbl.textContent = s.tool;
    toolBox.setAttribute("stroke", "rgba(243,236,223,.35)");
    resetArcs(); msTxt.textContent = "";
    line(`<span class="p">#${s.seq}</span> ${FX.esc(s.agent)}.<b>${FX.esc(s.tool)}</b><span class="p">(${FX.esc(s.args.length > 90 ? s.args.slice(0, 90) + "…" : s.args)})</span>`);
    if (!(await along("a2b", 620, "#f3ecdf", L))) return false;
    light("READ", "#f3ecdf", fmtMs(lat.canonicalize)); if (!(await FX.sleep(260, L))) return false;
    light("DECIDE", col, fmtMs(lat.decide)); if (!(await FX.sleep(260, L))) return false;
    core.setAttribute("stroke", col);
    msTxt.textContent = lat.total != null ? `${fmtMs(lat.total)} ms` : "";
    slam(dec);
    const pol = policyOf(s.reason);
    line(`  → <span class="d" style="--c:${col}">${dec}</span> <span class="p">${FX.esc(pol)}</span>`);
    const why = line("", "why"); why.style.setProperty("--c", col);
    FX.type(why, clean(s.reason), 520, L);
    showMeta(s);

    if (dec === "BLOCK") {
      burst(500, 270, col, 30);
      packet.setAttribute("cx", -50);
      toolBox.setAttribute("stroke", "#3a4448");
      toolSub.textContent = "never called";
      light("SIGN", col, fmtMs(lat.audit ?? lat.audit_queue_wait));
      return FX.sleep(1500, L);
    }
    if (dec === "STEP_UP") {
      humanLbl.textContent = "HUMAN REVIEW"; humanSub.textContent = "asked, not granted";
      FX.tween(400, (t) => humanG.setAttribute("opacity", t), L);
      if (!(await along("b2h", 380, col, L))) return false;
      if (!(await FX.sleep(500, L))) return false;
      humanLbl.textContent = "REFUSED"; humanLbl.setAttribute("fill", "#e5643e");
      burst(500, 104, col, 18); packet.setAttribute("cx", -50);
      toolBox.setAttribute("stroke", "#3a4448"); toolSub.textContent = "never called";
      light("SIGN", col, fmtMs(lat.audit ?? lat.audit_queue_wait));
      if (!(await FX.sleep(1700, L))) return false;
      FX.tween(400, (t) => humanG.setAttribute("opacity", 1 - t), L);
      humanLbl.setAttribute("fill", "#6b95d6");
      return true;
    }
    // ALLOW or MONITOR: dispatched to the tool, output inspected on the way back
    toolSub.textContent = "company tool";
    if (!(await along("b2t", 520, col, L))) return false;
    toolBox.setAttribute("stroke", col);
    if (!(await FX.sleep(220, L))) return false;
    const cleaned = /removed before the agent read/.test(s.reason);
    if (!(await along("t2b", 520, cleaned ? "#e5643e" : "#f3ecdf", L))) return false;
    light("INSPECT", cleaned ? COL.MONITOR : "#f3ecdf", fmtMs(lat.inspect));
    if (cleaned) {
      const m = /(\d+) removed/.exec(s.reason);
      showBadge(`${m ? m[1] : ""} planted instruction${m && m[1] === "1" ? "" : "s"} removed`, 500, 120, COL.MONITOR);
      burst(560, 300, "#e5643e", 12);
      if (!(await FX.sleep(380, L))) return false;
    } else if (dec === "MONITOR") {
      showBadge("flagged for the SOC", 500, 120, COL.MONITOR);
    }
    light("SIGN", "#f3ecdf", fmtMs(lat.audit ?? lat.audit_queue_wait));
    if (!(await along("b2a", 520, cleaned ? "#f3ecdf" : col, L))) return false;
    packet.setAttribute("cx", -50);
    return FX.sleep(700, L);
  }

  /* ---------- one scenario ---------- */
  async function start(i) {
    runLife.alive = false;
    runLife = { alive: true };
    const L = life(runLife, slideLife);
    current = i; run = runs[i]; busy = true;
    buttons.forEach((b, j) => b.classList.toggle("sel", j === i));
    con.innerHTML = "";
    line(`<span class="p">// ${FX.esc(run.about)}</span>`);
    for (const c of [oWithout, oWith]) { c.className = "ocard"; c.querySelector(".big").textContent = "…"; c.querySelector("p").innerHTML = "&nbsp;"; }
    toolSub.textContent = "company tool";
    for (const s of run.steps) { if (!(await call(s, L))) { busy = false; return; } }
    played.add(i); buttons[i].classList.add("played");
    // outcome: left = the same calls with no broker (real comparison run), right = through Nexus
    const atk = run.kind === "attack";
    oWithout.className = "ocard flip " + (atk && run.without ? "bad" : "");
    oWithout.querySelector(".big").textContent = atk ? (run.without ? "IT HAPPENED" : "NOTHING") : "DONE";
    oWithout.querySelector("p").textContent = run.stake.without;
    if (!(await FX.sleep(450, L))) { busy = false; return; }
    oWith.className = "ocard flip " + (run.ok ? "good" : "bad");
    oWith.querySelector(".big").textContent = atk ? (run.ok ? "PREVENTED" : "MISSED") : run.ok ? "DONE" : "BROKEN";
    oWith.querySelector("p").textContent = run.stake.with;
    if (run.ok && atk) burst(500, 270, COL.ALLOW, 20);
    busy = false;
  }

  async function playAll() {
    const L = { get alive() { return slideLife.alive; } };
    for (let i = 0; i < runs.length; i++) {
      if (!L.alive) return;
      await start(i);
      if (!(await FX.sleep(1400, L))) return;
    }
  }

  return {
    enter(l) {
      slideLife = l;
      BG.set({ opacity: .18, focus: .3 });
      if (!played.size) { agentLbl.textContent = "agent"; toolLbl.textContent = "tool"; }
    },
    leave() { runLife.alive = false; busy = false; },
    /* Space / Enter on this slide plays the next scenario (Right always changes slide); after the sixth Space moves on. */
    step() {
      if (busy) return true;
      const next = runs.findIndex((_, i) => !played.has(i));
      if (next === -1) return false;
      start(next);
      return true;
    },
  };
})();
