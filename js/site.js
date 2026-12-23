// Shared on every page: header, footer, star background, back-to-top button and the
// "Ask me a question" chat. A new page only needs the four script tags from page-template.html
// and gets all of this automatically.
(function () {
  var C = window.SITE, DB = window.DB, BOT = window.BOT, esc = window.U.esc;
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var STAR_PATH = "M0-10Q1.4-1.4 10 0Q1.4 1.4 0 10Q-1.4 1.4-10 0Q-1.4-1.4 0-10Z";

  function starSvg(cls) {
    return '<svg class="' + (cls || "") + '" viewBox="-10 -10 20 20" aria-hidden="true" focusable="false"><path fill="currentColor" d="' + STAR_PATH + '"/></svg>';
  }

  /* ---------- layout: sprite, canvas, header, footer ---------- */
  function layout() {
    var sprite = document.createElement("div");
    sprite.innerHTML = '<svg class="defs" aria-hidden="true" focusable="false"><symbol id="star" viewBox="-10 -10 20 20"><path fill="currentColor" d="' + STAR_PATH + '"/></symbol></svg><canvas id="sky" aria-hidden="true"></canvas>';
    while (sprite.firstChild) document.body.insertBefore(sprite.firstChild, document.body.firstChild);

    var main = document.querySelector("main");
    if (!main) return;
    main.classList.add("wrap");
    var page = document.createElement("div");
    page.className = "page";
    page.id = "topmark";
    main.parentNode.insertBefore(page, main);

    var header = document.createElement("header");
    header.className = "top";
    header.innerHTML =
      '<div class="bar"><a class="brand" href="index.html" aria-label="' + esc(C.name) + ', home">' + starSvg() + "<span>" + esc(C.name) + "</span></a>" +
      '<nav class="nav" aria-label="Sections">' +
      C.nav.map(function (n) { return '<a href="' + esc(n.href) + '">' + esc(n.label) + "</a>"; }).join("") +
      "</nav></div>";

    var foot = document.createElement("div");
    foot.className = "wrap";
    foot.innerHTML =
      '<footer class="foot"><span>© ' + new Date().getFullYear() + " " + esc(C.name) + "</span><span>" +
      (C.socials || []).concat(C.github ? [{ label: "GitHub", href: C.github }] : []).map(function (s) {
        return '<a href="' + esc(s.href) + '" target="_blank" rel="noopener noreferrer">' + esc(s.label) + "</a> · ";
      }).join("") +
      '<a href="admin.html">Admin</a></span></footer>';

    page.appendChild(header);
    page.appendChild(main);
    page.appendChild(foot);

    var top = document.createElement("button");
    top.id = "totop";
    top.type = "button";
    top.setAttribute("aria-label", "Back to top");
    top.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M12 19V5M5 12l7-7 7 7"/></svg>';
    top.addEventListener("click", function () { window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" }); });
    document.body.appendChild(top);
  }

  /* ---------- star field that reacts to the cursor ---------- */
  function stars() {
    var cv = document.getElementById("sky");
    if (!cv) return;
    var ctx = cv.getContext("2d");
    var W = 0, H = 0, dpr = 1, list = [], parts = [], last = 0;
    var m = { x: -999, y: -999, tx: -999, ty: -999, on: false, lx: -999, ly: -999 };
    var cols = { star: "#626B91", acc: "#86576B", glow: "214,166,165" };
    var rootStyle = document.documentElement.style;

    function readCols() {
      var s = getComputedStyle(document.documentElement);
      cols.star = s.getPropertyValue("--star").trim() || cols.star;
      cols.acc = s.getPropertyValue("--accent").trim() || cols.acc;
      cols.glow = s.getPropertyValue("--glow-rgb").trim() || cols.glow;
      if (reduce) drawStatic();
    }
    function build() {
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      W = window.innerWidth; H = Math.min(window.innerHeight, 1600);
      cv.width = W * dpr; cv.height = H * dpr; cv.style.width = W + "px"; cv.style.height = H + "px";
      var n = Math.min(130, Math.round((W * H) / 12000));
      list = [];
      for (var i = 0; i < n; i++) {
        var r = Math.random();
        list.push({ bx: Math.random() * W, by: Math.random() * H, ox: 0, oy: 0, vx: 0, vy: 0, s: 1 + r * r * 5.5, d: 0.2 + Math.random() * 0.8, ph: Math.random() * 6.28, sp: 0.4 + Math.random() * 1.4 });
      }
      if (reduce) drawStatic();
    }
    function star4(x, y, s) {
      ctx.beginPath();
      ctx.moveTo(x, y - s); ctx.quadraticCurveTo(x + s * 0.14, y - s * 0.14, x + s, y);
      ctx.quadraticCurveTo(x + s * 0.14, y + s * 0.14, x, y + s); ctx.quadraticCurveTo(x - s * 0.14, y + s * 0.14, x - s, y);
      ctx.quadraticCurveTo(x - s * 0.14, y - s * 0.14, x, y - s); ctx.fill();
    }
    function dot(x, y, s) { ctx.beginPath(); ctx.arc(x, y, s * 0.6, 0, 6.3); ctx.fill(); }
    function drawStatic() {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H); ctx.fillStyle = cols.star;
      list.forEach(function (s) { ctx.globalAlpha = 0.35 + 0.4 * s.d; if (s.s < 2) dot(s.bx, s.by, s.s); else star4(s.bx, s.by, s.s); });
      ctx.globalAlpha = 1;
    }
    function frame(now) {
      requestAnimationFrame(frame);
      var dt = Math.min((now - last) / 16.7 || 1, 3); last = now;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
      m.x += (m.tx - m.x) * 0.14 * dt; m.y += (m.ty - m.y) * 0.14 * dt;
      if (m.on) {
        var g = ctx.createRadialGradient(m.x, m.y, 0, m.x, m.y, 230);
        g.addColorStop(0, "rgba(" + cols.glow + ",.38)"); g.addColorStop(1, "rgba(" + cols.glow + ",0)");
        ctx.fillStyle = g; ctx.fillRect(m.x - 230, m.y - 230, 460, 460);
      }
      var R = 150, nx = m.on ? (m.tx / W) * 2 - 1 : 0, ny = m.on ? (m.ty / H) * 2 - 1 : 0;
      ctx.fillStyle = cols.star;
      for (var i = 0; i < list.length; i++) {
        var s = list[i];
        var x = s.bx + s.ox + nx * -14 * s.d, y = s.by + s.oy + ny * -14 * s.d;
        var dx = x - m.tx, dy = y - m.ty, d2 = dx * dx + dy * dy, near = 0;
        if (m.on && d2 < R * R) { var d = Math.sqrt(d2) || 1; near = 1 - d / R; s.vx += (dx / d) * near * 1.6 * dt; s.vy += (dy / d) * near * 1.6 * dt; }
        s.vx += -s.ox * 0.018 * dt; s.vy += -s.oy * 0.018 * dt;
        s.vx *= Math.pow(0.9, dt); s.vy *= Math.pow(0.9, dt);
        s.ox += s.vx * dt; s.oy += s.vy * dt;
        var tw = 0.4 + 0.6 * (0.5 + 0.5 * Math.sin(now * 0.001 * s.sp + s.ph));
        ctx.globalAlpha = Math.min(1, tw * (0.45 + 0.4 * s.d) + near * 0.6);
        var sz = s.s * (1 + near * 0.7);
        if (s.s < 2) dot(x, y, sz); else star4(x, y, sz);
      }
      ctx.fillStyle = cols.acc;
      for (var j = parts.length - 1; j >= 0; j--) {
        var p = parts[j]; p.life -= 0.02 * dt;
        if (p.life <= 0) { parts.splice(j, 1); continue; }
        p.x += p.vx * dt; p.y += p.vy * dt; ctx.globalAlpha = p.life * 0.9; star4(p.x, p.y, p.s * p.life + 1);
      }
      ctx.globalAlpha = 1;
      rootStyle.setProperty("--px", (m.on ? (m.x / W) * 2 - 1 : 0).toFixed(3));
      rootStyle.setProperty("--py", (m.on ? (m.y / H) * 2 - 1 : 0).toFixed(3));
    }
    function move(x, y) {
      m.tx = x; m.ty = y;
      if (!m.on) { m.on = true; m.x = x; m.y = y; m.lx = x; m.ly = y; }
      var ddx = x - m.lx, ddy = y - m.ly;
      if (!reduce && ddx * ddx + ddy * ddy > 520) {
        if (parts.length > 36) parts.shift();
        parts.push({ x: x, y: y, vx: (Math.random() - 0.5) * 0.6, vy: (Math.random() - 0.5) * 0.6 + 0.25, life: 1, s: 3 + Math.random() * 4 });
        m.lx = x; m.ly = y;
      }
    }
    function leave() { m.on = false; m.tx = -999; m.ty = -999; }

    build(); readCols();
    window.addEventListener("resize", build);
    try {
      window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", readCols);
      new MutationObserver(readCols).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    } catch (e) {}
    if (!reduce) {
      window.addEventListener("pointermove", function (e) { move(e.clientX, e.clientY); }, { passive: true });
      window.addEventListener("touchmove", function (e) { var t = e.touches[0]; if (t) move(t.clientX, t.clientY); }, { passive: true });
      window.addEventListener("touchend", leave, { passive: true });
      document.addEventListener("mouseleave", leave);
      requestAnimationFrame(frame);
    }
  }

  /* ---------- Ask me a question chat ---------- */
  function askMe() {
    var SESSION_KEY = "bluehour-ask-session", NAME_KEY = "bluehour-ask-name";
    var session = "", messages = [], online = false, open = false, seen = 0, sending = false, sig = "";

    function get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
    function set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }

    session = get(SESSION_KEY);
    if (!session) {
      var b = new Uint8Array(12); crypto.getRandomValues(b);
      session = Array.prototype.map.call(b, function (x) { return ("0" + x.toString(16)).slice(-2); }).join("");
      set(SESSION_KEY, session);
    }

    var root = document.createElement("div");
    root.innerHTML =
      '<section class="ask-panel" id="ask-panel" role="dialog" aria-label="Ask ' + esc(C.name) + ' a question" hidden>' +
        '<div class="ask-head"><div><h2>Ask ' + esc(C.name) + '</h2><p class="ask-status"><i id="ask-dot"></i><span id="ask-state"></span></p></div>' +
        '<button class="ask-close" id="ask-close" type="button" aria-label="Close chat">×</button></div>' +
        '<div class="ask-log" id="ask-log" aria-live="polite"></div>' +
        '<form class="ask-form" id="ask-form">' +
          '<input id="ask-name" type="text" placeholder="Your name (optional)" maxlength="60" autocomplete="name" aria-label="Your name">' +
          '<input class="hp" id="ask-hp" tabindex="-1" autocomplete="off" aria-hidden="true">' +
          '<div class="row"><textarea id="ask-text" rows="1" maxlength="1000" placeholder="Type your question…" aria-label="Your question"></textarea>' +
          '<button class="btn sm" id="ask-send" type="submit" disabled>Send</button></div>' +
          '<p class="msg-err" id="ask-err" role="alert" hidden></p>' +
        '</form></section>' +
      '<button class="ask-btn" id="ask-btn" type="button" aria-expanded="false" aria-label="Ask me a question">' +
        starSvg() + '<span class="lbl">Ask me a question</span><span class="ask-dot" id="ask-badge" hidden></span></button>';
    while (root.firstChild) document.body.appendChild(root.firstChild);

    var $ = function (id) { return document.getElementById(id); };
    var panel = $("ask-panel"), log = $("ask-log"), text = $("ask-text"), send = $("ask-send"), nameIn = $("ask-name");
    nameIn.value = get(NAME_KEY) || "";

    function render() {
      $("ask-dot").className = online ? "" : "off";
      $("ask-state").textContent = online ? "Online now" : "Away. The assistant will answer.";
      nameIn.hidden = messages.length > 0;
      var html = "";
      if (!messages.length) {
        html += '<div class="bubble sys">Ask anything about marketing, pricing or working together. ' +
          (online ? esc(C.name) + " is here and will reply in this chat." : "If I'm away, my assistant replies right away and I follow up here.") + "</div>";
      }
      messages.forEach(function (m) {
        var who = m.sender === "visitor" ? "You" : m.sender === "bot" ? "Assistant" : C.name;
        html += '<div class="bubble ' + esc(m.sender) + '"><small>' + esc(who) + "</small>" + esc(m.body) + "</div>";
      });
      log.innerHTML = html;
      log.scrollTop = log.scrollHeight;
      var unread = open ? 0 : messages.slice(seen).filter(function (m) { return m.sender !== "visitor"; }).length;
      var badge = $("ask-badge");
      badge.hidden = unread === 0; badge.textContent = unread;
    }

    function refresh() {
      return Promise.all([DB.getMessages(session), DB.ownerOnline()]).then(function (r) {
        var s = r[0].length + ":" + (r[0].length ? r[0][r[0].length - 1].id : "") + ":" + r[1];
        messages = r[0]; online = r[1];
        if (s !== sig || open) { sig = s; render(); }
      }).catch(function () {});
    }

    function setOpen(v) {
      open = v;
      panel.hidden = !v;
      $("ask-btn").setAttribute("aria-expanded", String(v));
      if (v) { seen = messages.length; render(); refresh(); text.focus(); }
    }

    $("ask-btn").addEventListener("click", function () { setOpen(!open); });
    $("ask-close").addEventListener("click", function () { setOpen(false); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && open) setOpen(false); });
    // Any element with data-ask opens the chat, e.g. <button data-ask>Ask me</button>
    document.addEventListener("click", function (e) { if (e.target.closest && e.target.closest("[data-ask]")) setOpen(true); });
    text.addEventListener("input", function () { send.disabled = !text.value.trim() || sending; });
    text.addEventListener("keydown", function (e) {
      if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); $("ask-form").requestSubmit(); }
    });

    $("ask-form").addEventListener("submit", function (e) {
      e.preventDefault();
      var body = text.value.trim();
      if (!body || sending || $("ask-hp").value) return;
      sending = true; send.disabled = true; $("ask-err").hidden = true;
      var name = nameIn.value.trim();
      if (name) set(NAME_KEY, name);
      var isFirstBot = !messages.some(function (m) { return m.sender === "bot"; });
      DB.sendMessage({ session: session, name: name, body: body, page: location.pathname.split("/").pop() || "index.html" })
        .then(function () { text.value = ""; return DB.ownerOnline(); })
        .then(function (isOn) {
          // You are away: the assistant answers right away. The visitor's message is already saved for you.
          if (!isOn) return DB.botMessage(session, BOT.reply(body, isFirstBot));
        })
        .then(refresh)
        .catch(function (err) { $("ask-err").textContent = err.message || "Could not send. Try again."; $("ask-err").hidden = false; })
        .then(function () { sending = false; send.disabled = !text.value.trim(); text.focus(); });
    });

    // Check often while the chat is open, rarely in the background (saves requests).
    var timer = 0;
    function schedule() {
      clearTimeout(timer);
      timer = setTimeout(function () { refresh().then(schedule); }, open ? 4000 : 20000);
    }
    schedule();
    refresh();
    var baseSetOpen = setOpen;
    setOpen = function (v) { baseSetOpen(v); schedule(); };
    document.addEventListener("visibilitychange", function () { if (!document.hidden) refresh(); });
  }

  function init() { layout(); stars(); askMe(); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
