// Running rabbit game. Space, Up arrow or tap to jump over the lanterns.
(function () {
  var gc = document.getElementById("game");
  if (!gc) return;
  var c = gc.getContext("2d");
  var GW = 720, GH = 300, G = 240, RX = 84;
  var gdpr = Math.min(window.devicePixelRatio || 1, 2);
  gc.width = GW * gdpr; gc.height = GH * gdpr;

  var scoreEl = document.getElementById("score"), bestEl = document.getElementById("best");
  var startBtn = document.getElementById("startBtn"), statusEl = document.getElementById("status");
  var state = "idle", inView = false, raf = 0, glast = 0, t = 0;
  var best = 0;
  try { best = Number(localStorage.getItem("bluehour-best")) || 0; } catch (e) {}
  bestEl.textContent = best;
  var rb = { h: 0, vy: 0 }, obs = [], dist = 0, speed = 300, spawnIn = 420, shown = -1;
  var gs = [];
  for (var i = 0; i < 34; i++) gs.push({ x: Math.random() * GW, y: Math.random() * 150, r: Math.random() < 0.2 ? 2.4 : 1.4, sp: 0.8 + Math.random() * 2, ph: Math.random() * 6 });

  function reset() { rb.h = 0; rb.vy = 0; obs = []; dist = 0; speed = 300; spawnIn = 420; shown = -1; scoreEl.textContent = 0; }
  function begin() { reset(); state = "running"; startBtn.textContent = "Restart"; statusEl.textContent = "Running"; glast = performance.now(); }
  function jump() { if (rb.h <= 0.5) rb.vy = 760; }
  function act() { if (state !== "running") begin(); else jump(); }
  function over() {
    state = "over";
    var sc = Math.floor(dist / 12);
    if (sc > best) { best = sc; bestEl.textContent = best; try { localStorage.setItem("bluehour-best", String(best)); } catch (e) {} }
    startBtn.textContent = "Run again";
    statusEl.textContent = "Game over. Score " + sc + ".";
  }
  function update(dt) {
    dist += speed * dt;
    speed = Math.min(300 + dist * 0.012, 640);
    rb.vy -= 2300 * dt; rb.h += rb.vy * dt;
    if (rb.h <= 0) { rb.h = 0; rb.vy = 0; }
    spawnIn -= speed * dt;
    if (spawnIn <= 0) {
      var two = speed > 380 && Math.random() < 0.25;
      obs.push({ x: GW + 30, n: two ? 2 : 1, w: two ? 62 : 26, hs: [38 + Math.random() * 22, 38 + Math.random() * 22] });
      spawnIn = 330 + Math.random() * 330 + speed * 0.3;
    }
    for (var i = obs.length - 1; i >= 0; i--) {
      var o = obs[i]; o.x -= speed * dt;
      if (o.x + o.w < -10) { obs.splice(i, 1); continue; }
      for (var k = 0; k < o.n; k++) {
        var lx = o.x + k * 36, lh = o.hs[k];
        if (RX + 30 > lx + 4 && RX + 4 < lx + 22 && rb.h < lh - 6) { over(); return; }
      }
    }
    var sc = Math.floor(dist / 12);
    if (sc !== shown) { shown = sc; scoreEl.textContent = sc; }
  }
  function ell(x, y, rx, ry, rot, fill) { c.beginPath(); c.ellipse(x, y, rx, ry, rot || 0, 0, 6.2832); c.fillStyle = fill; c.fill(); c.stroke(); }
  function hill(off, base, amp, wl, color) {
    c.beginPath(); c.moveTo(0, G);
    for (var x = 0; x <= GW; x += 10) c.lineTo(x, base - amp * Math.sin((x + off) / wl) - amp * 0.5 * Math.sin((x + off) / (wl * 0.43) + 1));
    c.lineTo(GW, G); c.closePath(); c.fillStyle = color; c.fill();
  }
  function lantern(x, h) {
    var r = 13;
    c.beginPath(); c.moveTo(x, G); c.lineTo(x, G - h + r); c.arc(x + r, G - h + r, r, Math.PI, 0); c.lineTo(x + 2 * r, G); c.closePath();
    c.fillStyle = "#D6A6A5"; c.fill(); c.lineWidth = 2; c.strokeStyle = "#3D283D"; c.stroke();
    var s = 6 + 1.5 * Math.sin(t * 4 + x), cxp = x + r, cyp = G - h - 12;
    c.fillStyle = "#F0E6D8"; c.beginPath();
    c.moveTo(cxp, cyp - s); c.quadraticCurveTo(cxp + s * 0.15, cyp - s * 0.15, cxp + s, cyp); c.quadraticCurveTo(cxp + s * 0.15, cyp + s * 0.15, cxp, cyp + s);
    c.quadraticCurveTo(cxp - s * 0.15, cyp + s * 0.15, cxp - s, cyp); c.quadraticCurveTo(cxp - s * 0.15, cyp - s * 0.15, cxp, cyp - s); c.fill();
  }
  function rabbit() {
    var y0 = G - rb.h, run = state === "running" && rb.h <= 0.5;
    var sw = run ? Math.sin(dist * 0.09) : 0, tuck = rb.h > 0.5 ? 4 : 0;
    c.lineWidth = 2; c.strokeStyle = "#3D283D";
    ell(RX + 8 + sw * 7, y0 - 5, 7, 4.5, 0, "#8A7C9D");
    ell(RX + 26 - sw * 7 + tuck, y0 - 5, 6, 4, 0, "#8A7C9D");
    ell(RX + 3, y0 - 23, 5.5, 5.5, 0, "#F0E6D8");
    ell(RX + 17, y0 - 21, 17, 12, 0, "#A99BB8");
    ell(RX + 28, y0 - 50, 3.8, 11, -0.2, "#A99BB8");
    ell(RX + 36, y0 - 49, 3.8, 11, 0.25, "#A99BB8");
    c.lineWidth = 0; c.fillStyle = "#D6A6A5";
    c.beginPath(); c.ellipse(RX + 28, y0 - 50, 1.6, 7, -0.2, 0, 6.3); c.fill();
    c.beginPath(); c.ellipse(RX + 36, y0 - 49, 1.6, 7, 0.25, 0, 6.3); c.fill();
    c.lineWidth = 2;
    ell(RX + 31, y0 - 32, 9, 8.5, 0, "#A99BB8");
    c.fillStyle = "#1F111C"; c.beginPath(); c.arc(RX + 35, y0 - 34, 1.7, 0, 6.3); c.fill();
  }
  function banner(a, b) {
    c.fillStyle = "rgba(31,17,28,.55)"; c.fillRect(0, 0, GW, G);
    c.textAlign = "center"; c.fillStyle = "#F0E6D8";
    c.font = '400 34px "Instrument Serif", Georgia, serif'; c.fillText(a, GW / 2, 104);
    c.font = '500 13px "DM Mono", ui-monospace, monospace'; c.fillText(b, GW / 2, 134);
    c.textAlign = "left";
  }
  function draw() {
    c.setTransform(gdpr, 0, 0, gdpr, 0, 0);
    var g = c.createLinearGradient(0, 0, 0, G);
    g.addColorStop(0, "#1F111C"); g.addColorStop(0.6, "#3D283D"); g.addColorStop(1, "#695167");
    c.fillStyle = g; c.fillRect(0, 0, GW, G);
    for (var i = 0; i < gs.length; i++) { var s = gs[i]; c.globalAlpha = 0.35 + 0.6 * Math.abs(Math.sin(t * s.sp + s.ph)); c.fillStyle = "#F0E6D8"; c.fillRect(s.x, s.y, s.r, s.r); }
    c.globalAlpha = 1;
    var mg = c.createRadialGradient(620, 58, 0, 620, 58, 60); mg.addColorStop(0, "rgba(240,230,216,.4)"); mg.addColorStop(1, "rgba(240,230,216,0)");
    c.fillStyle = mg; c.fillRect(540, 0, 160, 130);
    c.fillStyle = "#F0E6D8"; c.beginPath(); c.arc(620, 58, 19, 0, 6.3); c.fill();
    hill(dist * 0.08, 176, 14, 70, "#3D283D");
    hill(dist * 0.2, 206, 11, 52, "#27344A");
    c.fillStyle = "#F0E6D8"; c.fillRect(0, G, GW, GH - G);
    c.fillStyle = "#D0D7E4"; c.fillRect(0, G, GW, 3);
    c.fillStyle = "#DBCFD1";
    var off = dist % 80;
    for (var x = -off; x < GW; x += 80) { c.fillRect(x, G + 18, 26, 3); c.fillRect(x + 40, G + 34, 18, 3); }
    for (var j = 0; j < obs.length; j++) { var o = obs[j]; for (var k = 0; k < o.n; k++) lantern(o.x + k * 36, o.hs[k]); }
    rabbit();
    if (state === "idle") banner("Ready when you are", "Press Space, \u2191 or tap to start");
    if (state === "over") banner("Game over", "Score " + Math.floor(dist / 12) + " \u00b7 tap to run again");
  }
  function loop(now) {
    raf = requestAnimationFrame(loop);
    var dt = Math.min((now - glast) / 1000, 0.033) || 0; glast = now; t += dt;
    if (state === "running") update(dt);
    draw();
  }
  function run(on) {
    if (on && !raf) { glast = performance.now(); raf = requestAnimationFrame(loop); }
    if (!on && raf) { cancelAnimationFrame(raf); raf = 0; }
  }

  try { new IntersectionObserver(function (es) { inView = es[0].isIntersecting; run(inView); }, { threshold: 0.15 }).observe(gc); }
  catch (e) { inView = true; run(true); }
  draw();

  gc.addEventListener("pointerdown", function (e) { e.preventDefault(); gc.focus({ preventScroll: true }); act(); });
  startBtn.addEventListener("click", function () { begin(); gc.focus({ preventScroll: true }); });
  window.addEventListener("keydown", function (e) {
    if (e.code !== "Space" && e.code !== "ArrowUp") return;
    if (!inView) return;
    var tag = (document.activeElement && document.activeElement.tagName || "").toLowerCase();
    if (tag === "input" || tag === "textarea") return; // never steal keys from the chat box
    if (state === "running" || document.activeElement === gc) { e.preventDefault(); act(); }
  });
})();
