// Admin page: sign in, read and reply to chats, manage advice.
// While this page is open and signed in, you count as "online" (the bot stays quiet).
(function () {
  var DB = window.DB, C = window.SITE, U = window.U, esc = U.esc;
  var root = document.getElementById("admin-root");
  var state = { threads: [], advice: [], tab: "messages", active: null, timer: null, convoSig: "", error: "" };

  /* ---------- login ---------- */
  function showLogin(msg) {
    clearInterval(state.timer);
    var demo = DB.mode === "demo";
    root.innerHTML =
      '<form class="panel login" id="login">' +
      '<p class="eyebrow">Admin</p><h2>Sign in</h2>' +
      (demo ? '<p class="notice">Demo mode: this site is not connected to Supabase yet, so messages are saved only in this browser. The password is <code>localAdminPassword</code> in js/config.js.</p>' : "") +
      (DB.admin.needsEmail ? '<div class="field"><label for="em">Email</label><input id="em" type="email" autocomplete="username" required></div>' : "") +
      '<div class="field"><label for="pw">Password</label><input id="pw" type="password" autocomplete="current-password" required></div>' +
      '<button class="btn" type="submit" id="go">Sign in</button>' +
      '<p class="msg-err" id="lerr" role="alert"' + (msg ? "" : " hidden") + ">" + esc(msg || "") + "</p></form>";
    document.getElementById("login").addEventListener("submit", function (e) {
      e.preventDefault();
      var go = document.getElementById("go"); go.disabled = true; go.textContent = "Signing in";
      var em = document.getElementById("em");
      DB.admin.signIn(em ? em.value.trim() : "", document.getElementById("pw").value)
        .then(start)
        .catch(function (ex) { showLogin(ex.message || "Could not sign in."); });
    });
  }

  /* ---------- inbox shell ---------- */
  function start() {
    root.innerHTML =
      '<div class="admin-bar"><h1>Inbox</h1><div class="actions"><span class="live"><i></i>You\'re marked online while this page is open</span>' +
      '<button class="btn ghost sm" id="out" type="button">Sign out</button></div></div>' +
      (DB.mode === "demo" ? '<p class="notice">Demo mode: messages live in this browser only. Connect Supabase (see README) so visitors on other devices can reach you.</p>' : "") +
      '<p class="msg-err" id="aerr" role="alert" hidden></p>' +
      '<div class="tabs" role="tablist" aria-label="Admin sections">' +
      '<button class="tab" role="tab" id="tab-messages" data-tab="messages"></button>' +
      '<button class="tab" role="tab" id="tab-advice" data-tab="advice"></button></div>' +
      '<div id="panel"></div>';
    document.getElementById("out").addEventListener("click", function () { DB.admin.signOut().then(function () { showLogin(); }); });
    root.querySelector(".tabs").addEventListener("click", function (e) {
      var b = e.target.closest("[data-tab]"); if (!b) return;
      state.tab = b.getAttribute("data-tab"); renderPanel(true);
    });
    poll();
    clearInterval(state.timer);
    state.timer = setInterval(poll, 5000);
  }

  function setError(msg) {
    var el = document.getElementById("aerr"); if (!el) return;
    el.textContent = msg || ""; el.hidden = !msg;
  }

  function poll() {
    return DB.admin.touch()
      .then(function () { return DB.admin.inbox(); })
      .then(function (d) { state.threads = d.threads; state.advice = d.advice; setError(""); renderPanel(false); })
      .catch(function (ex) {
        if (/jwt|auth|permission|not authorized/i.test(ex.message || "")) showLogin("Your session ended. Please sign in again.");
        else setError(ex.message || "Could not load inbox");
      });
  }

  /* ---------- rendering ---------- */
  function lastOf(t) { return t.messages[t.messages.length - 1]; }

  function renderTabs() {
    var unread = state.threads.reduce(function (n, t) { return n + t.unread; }, 0);
    var tm = document.getElementById("tab-messages"), ta = document.getElementById("tab-advice");
    tm.innerHTML = "Messages<b>" + (unread ? unread + " new" : state.threads.length) + "</b>";
    ta.innerHTML = "Advice<b>" + state.advice.length + "</b>";
    tm.setAttribute("aria-selected", String(state.tab === "messages"));
    ta.setAttribute("aria-selected", String(state.tab === "advice"));
  }

  function renderPanel(force) {
    renderTabs();
    var panel = document.getElementById("panel");
    if (state.tab === "advice") { renderAdvice(panel); return; }
    if (!state.threads.length) { panel.innerHTML = '<p class="empty">No messages yet. When a visitor uses "Ask me a question", their conversation appears here.</p>'; return; }
    if (!state.active || !state.threads.some(function (t) { return t.session_id === state.active; })) state.active = state.threads[0].session_id;

    if (force || !document.getElementById("threads")) {
      panel.innerHTML = '<div class="inbox"><div class="threads" id="threads" role="list"></div><div id="convo"></div></div>';
      state.convoSig = "";
    }
    var th = document.getElementById("threads");
    th.innerHTML = state.threads.map(function (t) {
      var l = lastOf(t);
      return '<button class="thread-item" role="listitem" data-sid="' + esc(t.session_id) + '" aria-current="' + (t.session_id === state.active) + '">' +
        '<span class="t1"><span>' + esc(t.name || "Visitor") + "</span>" + (t.unread ? '<span class="badge">' + t.unread + "</span>" : "") + "</span>" +
        '<span class="t2">' + esc(l.body) + '</span><span class="t3">' + esc(U.time(t.last_at)) + "</span></button>";
    }).join("");
    th.onclick = function (e) {
      var b = e.target.closest("[data-sid]"); if (!b) return;
      state.active = b.getAttribute("data-sid"); state.convoSig = ""; renderPanel(false);
    };
    renderConvo();
  }

  function renderConvo() {
    var t = state.threads.filter(function (x) { return x.session_id === state.active; })[0];
    var box = document.getElementById("convo");
    if (!t || !box) return;
    var sig = t.session_id + ":" + t.messages.length + ":" + (lastOf(t) && lastOf(t).id);
    if (sig === state.convoSig) return; // don't rebuild while you are typing a reply
    state.convoSig = sig;
    var draft = document.getElementById("reply") ? document.getElementById("reply").value : "";
    var page = (t.messages.filter(function (m) { return m.page; })[0] || {}).page;
    box.innerHTML =
      '<div class="convo"><div class="convo-head"><strong>' + esc(t.name || "Visitor") + '</strong><span class="meta">' + (page ? "from " + esc(page) : "") + "</span>" +
      '<button class="btn danger sm" id="del" type="button">Delete chat</button></div>' +
      '<div class="ask-log" id="clog">' +
      t.messages.map(function (m) {
        var cls = m.sender === "visitor" ? "owner" : m.sender === "owner" ? "visitor" : "bot";
        var who = m.sender === "visitor" ? (t.name || "Visitor") : m.sender === "owner" ? "You" : "Bot";
        return '<div class="bubble ' + cls + '"><small>' + esc(who) + " · " + esc(U.time(m.created_at)) + "</small>" + esc(m.body) + "</div>";
      }).join("") + "</div>" +
      '<form class="reply-form" id="rf"><textarea id="reply" rows="1" placeholder="Reply as ' + esc(C.name) + '…" aria-label="Reply"></textarea>' +
      '<button class="btn sm" type="submit" id="rsend">Send</button></form></div>';
    var log = document.getElementById("clog"); log.scrollTop = log.scrollHeight;
    var ta = document.getElementById("reply"); ta.value = draft;

    ta.addEventListener("keydown", function (e) { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); document.getElementById("rf").requestSubmit(); } });
    document.getElementById("rf").addEventListener("submit", function (e) {
      e.preventDefault();
      var v = ta.value.trim(); if (!v) return;
      document.getElementById("rsend").disabled = true;
      DB.admin.reply(t.session_id, v.slice(0, 2000)).then(function () { ta.value = ""; return poll(); })
        .catch(function (ex) { setError(ex.message); }).then(function () { var b = document.getElementById("rsend"); if (b) b.disabled = false; });
    });
    document.getElementById("del").addEventListener("click", function () {
      DB.admin.deleteThread(t.session_id).then(function () { state.active = null; state.convoSig = ""; return poll(); }).catch(function (ex) { setError(ex.message); });
    });
    if (t.unread > 0) DB.admin.markRead(t.session_id).then(poll).catch(function () {});
  }

  function renderAdvice(panel) {
    if (!state.advice.length) { panel.innerHTML = '<p class="empty">No advice has been left yet.</p>'; return; }
    panel.innerHTML = '<div class="admin-advice">' + state.advice.map(function (a) {
      return '<div class="advice-card' + (a.hidden ? " is-hidden" : "") + '"><p class="body">' + esc(a.body) + "</p>" +
        '<p class="by"><span>' + esc(a.name || "Anonymous") + "</span><span>" + esc(U.time(a.created_at)) + "</span>" + (a.hidden ? "<span>Hidden from the public page</span>" : "") + "</p>" +
        '<div class="actions"><button class="btn ghost sm" data-act="' + (a.hidden ? "show" : "hide") + '" data-id="' + esc(a.id) + '">' + (a.hidden ? "Show" : "Hide") + "</button>" +
        '<button class="btn danger sm" data-act="delete" data-id="' + esc(a.id) + '">Delete</button></div></div>';
    }).join("") + "</div>";
    panel.onclick = function (e) {
      var b = e.target.closest("[data-act]"); if (!b) return;
      var id = b.getAttribute("data-id"), act = b.getAttribute("data-act");
      var p = act === "delete" ? DB.admin.deleteAdvice(id) : DB.admin.setHidden(id, act === "hide");
      p.then(poll).catch(function (ex) { setError(ex.message); });
    };
  }

  DB.admin.isSignedIn().then(function (ok) { if (ok) start(); else showLogin(); }).catch(function (ex) { showLogin(ex.message); });
})();
