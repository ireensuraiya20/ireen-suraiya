// One data layer with two backends.
//  - Supabase: used when js/config.js has a url and anonKey. Works across all devices.
//  - Local demo: saves to this browser's localStorage so you can try everything before Supabase.
// The rest of the site only ever calls window.DB, so switching backends needs no other change.
(function () {
  var C = window.SITE;
  var hasSb = !!(C.supabase && C.supabase.url && C.supabase.anonKey);
  var PRESENCE_MS = 45000;
  var sb = null;

  window.U = {
    esc: function (s) {
      return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
        return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
      });
    },
    time: function (iso) {
      return new Date(iso).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
    },
    day: function (iso) {
      return new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
    },
  };

  var ready = hasSb
    ? new Promise(function (resolve, reject) {
        var s = document.createElement("script");
        s.src = "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.js";
        s.onload = function () {
          sb = window.supabase.createClient(C.supabase.url, C.supabase.anonKey);
          resolve();
        };
        s.onerror = function () { reject(new Error("Could not load Supabase.")); };
        document.head.appendChild(s);
      })
    : Promise.resolve();

  function groupThreads(messages) {
    var map = {};
    messages.forEach(function (m) {
      var t = map[m.session_id];
      if (!t) t = map[m.session_id] = { session_id: m.session_id, name: null, last_at: m.created_at, unread: 0, messages: [] };
      t.messages.push(m);
      t.last_at = m.created_at;
      if (m.sender === "visitor") {
        if (m.name) t.name = m.name;
        if (!m.read) t.unread++;
      }
    });
    return Object.keys(map).map(function (k) { return map[k]; }).sort(function (a, b) { return b.last_at.localeCompare(a.last_at); });
  }

  function uuid() {
    return (window.crypto && crypto.randomUUID) ? crypto.randomUUID() : String(Date.now()) + Math.random().toString(16).slice(2);
  }
  function check(res) { if (res.error) throw new Error(res.error.message); return res.data; }

  /* ================= Supabase backend ================= */
  var remote = {
    ownerOnline: function () { return sb.rpc("owner_online").then(check).then(Boolean); },
    getMessages: function (sid) { return sb.rpc("get_messages", { sid: sid }).then(check).then(function (d) { return d || []; }); },
    sendMessage: function (m) { return sb.rpc("send_message", { sid: m.session, sname: m.name || null, sbody: m.body, spage: m.page || null }).then(check); },
    botMessage: function (sid, body) { return sb.rpc("send_bot_message", { sid: sid, sbody: body }).then(check); },
    listAdvice: function () { return sb.from("advice").select("*").eq("hidden", false).order("created_at", { ascending: false }).limit(200).then(check); },
    postAdvice: function (a) { return sb.rpc("post_advice", { sname: a.name || null, sbody: a.body }).then(check); },
    admin: {
      needsEmail: true,
      isSignedIn: function () {
        return sb.auth.getSession().then(function (r) {
          if (!r.data.session) return false;
          return sb.rpc("is_admin").then(function (x) { return !!x.data; });
        });
      },
      signIn: function (email, password) {
        return sb.auth.signInWithPassword({ email: email, password: password }).then(function (r) {
          if (r.error) throw new Error(r.error.message);
          return sb.rpc("is_admin").then(function (x) {
            if (!x.data) { sb.auth.signOut(); throw new Error("This account is not listed as an admin."); }
          });
        });
      },
      signOut: function () { return sb.auth.signOut(); },
      touch: function () { return sb.from("presence").upsert({ id: "owner", last_seen: new Date().toISOString() }).then(check); },
      inbox: function () {
        return Promise.all([
          sb.from("messages").select("*").order("created_at", { ascending: true }).limit(2000).then(check),
          sb.from("advice").select("*").order("created_at", { ascending: false }).limit(300).then(check),
        ]).then(function (r) { return { threads: groupThreads(r[0] || []), advice: r[1] || [] }; });
      },
      reply: function (sid, body) { return sb.from("messages").insert({ session_id: sid, sender: "owner", name: C.name, body: body, read: true }).then(check); },
      markRead: function (sid) { return sb.from("messages").update({ read: true }).eq("session_id", sid).eq("sender", "visitor").then(check); },
      deleteThread: function (sid) { return sb.from("messages").delete().eq("session_id", sid).then(check); },
      setHidden: function (id, hidden) { return sb.from("advice").update({ hidden: hidden }).eq("id", id).then(check); },
      deleteAdvice: function (id) { return sb.from("advice").delete().eq("id", id).then(check); },
    },
  };

  /* ================= Local demo backend ================= */
  var KEY = "bluehour-demo-db";
  function read() {
    try { var d = JSON.parse(localStorage.getItem(KEY)); if (d) return d; } catch (e) {}
    return { messages: [], advice: [], presence: null };
  }
  function write(d) { try { localStorage.setItem(KEY, JSON.stringify(d)); } catch (e) {} }
  function addLocal(row) {
    var d = read();
    row.id = uuid();
    row.created_at = new Date().toISOString();
    if (row.read === undefined) row.read = row.sender !== "visitor";
    d.messages.push(row);
    write(d);
  }
  var local = {
    ownerOnline: function () { var p = read().presence; return Promise.resolve(!!p && Date.now() - new Date(p).getTime() < PRESENCE_MS); },
    getMessages: function (sid) { return Promise.resolve(read().messages.filter(function (m) { return m.session_id === sid; })); },
    sendMessage: function (m) { addLocal({ session_id: m.session, sender: "visitor", name: m.name || null, body: m.body, page: m.page || null }); return Promise.resolve(); },
    botMessage: function (sid, body) { addLocal({ session_id: sid, sender: "bot", name: "Assistant", body: body }); return Promise.resolve(); },
    listAdvice: function () {
      return Promise.resolve(read().advice.filter(function (a) { return !a.hidden; }).sort(function (a, b) { return b.created_at.localeCompare(a.created_at); }));
    },
    postAdvice: function (a) {
      var d = read();
      d.advice.push({ id: uuid(), name: a.name || null, body: a.body, hidden: false, created_at: new Date().toISOString() });
      write(d);
      return Promise.resolve();
    },
    admin: {
      needsEmail: false,
      isSignedIn: function () { try { return Promise.resolve(sessionStorage.getItem("bluehour-admin") === "1"); } catch (e) { return Promise.resolve(false); } },
      signIn: function (email, password) {
        if (password !== C.localAdminPassword) return Promise.reject(new Error("Wrong password."));
        try { sessionStorage.setItem("bluehour-admin", "1"); } catch (e) {}
        return Promise.resolve();
      },
      signOut: function () { try { sessionStorage.removeItem("bluehour-admin"); } catch (e) {} return Promise.resolve(); },
      touch: function () { var d = read(); d.presence = new Date().toISOString(); write(d); return Promise.resolve(); },
      inbox: function () {
        var d = read();
        return Promise.resolve({
          threads: groupThreads(d.messages.slice().sort(function (a, b) { return a.created_at.localeCompare(b.created_at); })),
          advice: d.advice.slice().sort(function (a, b) { return b.created_at.localeCompare(a.created_at); }),
        });
      },
      reply: function (sid, body) { addLocal({ session_id: sid, sender: "owner", name: C.name, body: body, read: true }); return Promise.resolve(); },
      markRead: function (sid) {
        var d = read();
        d.messages.forEach(function (m) { if (m.session_id === sid && m.sender === "visitor") m.read = true; });
        write(d); return Promise.resolve();
      },
      deleteThread: function (sid) { var d = read(); d.messages = d.messages.filter(function (m) { return m.session_id !== sid; }); write(d); return Promise.resolve(); },
      setHidden: function (id, hidden) { var d = read(); d.advice.forEach(function (a) { if (a.id === id) a.hidden = hidden; }); write(d); return Promise.resolve(); },
      deleteAdvice: function (id) { var d = read(); d.advice = d.advice.filter(function (a) { return a.id !== id; }); write(d); return Promise.resolve(); },
    },
  };

  /* ================= Public API ================= */
  // Every call waits for the Supabase script (if used) before touching the backend.
  function wrap(fn) {
    return function () {
      var args = arguments;
      return ready.then(function () { return fn.apply(null, args); });
    };
  }
  var impl = hasSb ? remote : local;
  var admin = {};
  Object.keys(impl.admin).forEach(function (k) {
    admin[k] = typeof impl.admin[k] === "function" ? wrap(impl.admin[k]) : impl.admin[k];
  });

  window.DB = {
    mode: hasSb ? "supabase" : "demo",
    ownerOnline: wrap(impl.ownerOnline),
    getMessages: wrap(impl.getMessages),
    sendMessage: wrap(impl.sendMessage),
    botMessage: wrap(impl.botMessage),
    listAdvice: wrap(impl.listAdvice),
    postAdvice: wrap(impl.postAdvice),
    admin: admin,
  };
})();
