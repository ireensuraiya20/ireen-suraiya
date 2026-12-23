// Advice page: shows approved advice and lets visitors post a note.
(function () {
  var esc = window.U.esc;
  var list = document.getElementById("advice-list");
  var form = document.getElementById("advice-form");
  var body = document.getElementById("adv-body");
  var count = document.getElementById("adv-count");
  var btn = document.getElementById("adv-send");
  var ok = document.getElementById("adv-ok");
  var err = document.getElementById("adv-err");

  function render(items) {
    if (!items.length) { list.innerHTML = '<li class="empty">No advice yet. Be the first to leave a note.</li>'; return; }
    list.innerHTML = items.map(function (a) {
      return '<li class="advice-card"><p class="body">' + esc(a.body) + '</p><p class="by"><span>' + esc(a.name || "Anonymous") + "</span><span>" + esc(window.U.day(a.created_at)) + "</span></p></li>";
    }).join("");
  }
  function load() {
    return window.DB.listAdvice().then(render).catch(function () {
      list.innerHTML = '<li class="empty">Advice could not be loaded right now. Please refresh in a moment.</li>';
    });
  }

  body.addEventListener("input", function () {
    count.textContent = body.value.length + " / 1200";
    btn.disabled = body.value.trim().length < 5;
  });

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    if (document.getElementById("adv-hp").value) return; // honeypot
    btn.disabled = true; btn.textContent = "Posting"; ok.hidden = true; err.hidden = true;
    window.DB.postAdvice({ name: document.getElementById("adv-name").value.trim().slice(0, 60), body: body.value.trim().slice(0, 1200) })
      .then(function () { body.value = ""; count.textContent = "0 / 1200"; ok.hidden = false; return load(); })
      .catch(function (ex) { err.textContent = ex.message || "Could not save your advice."; err.hidden = false; })
      .then(function () { btn.textContent = "Post advice"; btn.disabled = body.value.trim().length < 5; });
  });

  load();
})();
