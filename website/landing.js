// Waitlist counter and sign-up form for the Jobshell platform landing.
// Everything user-supplied (initials, city) is written with textContent, never as HTML.
(function () {
  var ROLES = ["creator", "developer", "seeker", "freelance", "senior", "other"];
  var EMAIL_RE = /^[^\s@]+@[^\s@.]+(\.[^\s@.]+)+$/;
  var i18n = window.JobshellI18n;
  var t = function (key) { return i18n ? i18n.t(key) : key; };
  var reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  var $ = function (id) { return document.getElementById(id); };
  var totalEl = $("count-total"), filled = $("count-filled"), empty = $("count-empty");
  var bars = $("count-bars"), latest = $("count-latest"), errorEl = $("count-error"), demoEl = $("count-demo");

  var lastStats = null;
  var shown = 0;
  var timer = null;

  function countTo(target) {
    if (timer) cancelAnimationFrame(timer);
    if (reduceMotion || target === shown) { shown = target; totalEl.textContent = String(target); return; }
    var from = shown, start = null, duration = 1100;
    function frame(now) {
      if (start === null) start = now;
      var p = Math.min(1, (now - start) / duration);
      var eased = 1 - Math.pow(1 - p, 3);
      shown = Math.round(from + (target - from) * eased);
      totalEl.textContent = String(shown);
      if (p < 1) timer = requestAnimationFrame(frame);
    }
    timer = requestAnimationFrame(frame);
  }

  function renderStats(stats) {
    lastStats = stats;
    errorEl.hidden = true;
    demoEl.hidden = !stats.demo;
    countTo(stats.total);

    var hasMembers = stats.total > 0;
    filled.hidden = !hasMembers;
    empty.hidden = hasMembers;
    if (!hasMembers) return;

    bars.textContent = "";
    ROLES.forEach(function (role) {
      var n = stats.byRole[role] || 0;
      var li = document.createElement("li");
      li.className = "bar";
      var label = document.createElement("span");
      label.textContent = t("role." + role);
      var track = document.createElement("span");
      track.className = "track";
      var fill = document.createElement("span");
      fill.className = "fill";
      track.appendChild(fill);
      var count = document.createElement("span");
      count.className = "n";
      count.textContent = String(n);
      li.appendChild(label); li.appendChild(track); li.appendChild(count);
      bars.appendChild(li);
      var pct = Math.round((n / stats.total) * 100);
      if (reduceMotion) fill.style.width = pct + "%";
      else requestAnimationFrame(function () { requestAnimationFrame(function () { fill.style.width = pct + "%"; }); });
    });

    latest.textContent = "";
    stats.latest.forEach(function (m) {
      var li = document.createElement("li");
      var ini = document.createElement("span");
      ini.className = "ini";
      ini.textContent = m.initials;
      var text = document.createElement("span");
      text.textContent = [t("role." + m.role), m.city].filter(Boolean).join(" · ");
      li.appendChild(ini); li.appendChild(text);
      latest.appendChild(li);
    });
  }

  function loadStats() {
    return fetch("/api/waitlist/stats", { headers: { accept: "application/json" } })
      .then(function (r) { if (!r.ok) throw new Error("stats"); return r.json(); })
      .then(renderStats)
      .catch(function () { errorEl.hidden = false; });
  }

  // Form
  var form = $("join-form");
  var statusEl = $("form-status");
  var submit = $("f-submit");

  function setError(field, code) {
    var holder = form.querySelector('[data-err="' + field + '"]');
    var input = form.elements[field];
    if (holder) holder.textContent = code ? t("err." + code) : "";
    if (input && input.setAttribute) {
      if (code) input.setAttribute("aria-invalid", "true"); else input.removeAttribute("aria-invalid");
    }
  }

  function readForm() {
    var interests = Array.prototype.map.call(form.querySelectorAll('input[name="interests"]:checked'), function (i) { return i.value; });
    return {
      name: form.elements.name.value.trim(),
      email: form.elements.email.value.trim(),
      role: form.elements.role.value,
      city: form.elements.city.value.trim(),
      interests: interests,
      consent: form.elements.consent.checked,
      website: form.elements.website.value
    };
  }

  function check(body) {
    var errors = {};
    if (body.name.length < 2) errors.name = "required";
    if (!body.email) errors.email = "required";
    else if (!EMAIL_RE.test(body.email)) errors.email = "email";
    if (!body.role) errors.role = "required";
    if (!body.consent) errors.consent = "consent";
    return errors;
  }

  function showErrors(errors) {
    ["name", "email", "role", "consent"].forEach(function (f) { setError(f, errors[f] || ""); });
    var first = Object.keys(errors)[0];
    if (first && form.elements[first] && form.elements[first].focus) form.elements[first].focus();
  }

  function status(message, bad) {
    statusEl.textContent = message || "";
    statusEl.className = "form-status" + (bad ? " bad" : "");
  }

  form.addEventListener("submit", function (event) {
    event.preventDefault();
    status("");
    var body = readForm();
    var errors = check(body);
    showErrors(errors);
    if (Object.keys(errors).length) return;

    submit.disabled = true;
    status(t("f.sending"));
    fetch("/api/waitlist", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) })
      .then(function (res) {
        return res.json().catch(function () { return {}; }).then(function (data) { return { res: res, data: data }; });
      })
      .then(function (out) {
        var res = out.res, data = out.data;
        if (res.ok && data.ok) {
          form.hidden = true;
          $("join-success").hidden = false;
          if (data.stats) renderStats(data.stats);
          status("");
          return;
        }
        if (res.status === 409) { status(t("err.duplicate"), true); return; }
        if (res.status === 429) { status(t("err.rate"), true); return; }
        if (res.status === 400 && data.fields) {
          var mapped = {};
          Object.keys(data.fields).forEach(function (f) {
            mapped[f] = f === "email" && data.fields[f] === "invalid" ? "email" : (f === "consent" ? "consent" : "required");
          });
          showErrors(mapped);
          status("");
          return;
        }
        status(t("err.generic"), true);
      })
      .catch(function () { status(t("err.generic"), true); })
      .then(function () { submit.disabled = false; });
  });

  // Clear a field error as soon as the visitor edits it.
  ["name", "email", "role", "consent"].forEach(function (f) {
    var el = form.elements[f];
    if (el) el.addEventListener("input", function () { setError(f, ""); });
    if (el) el.addEventListener("change", function () { setError(f, ""); });
  });

  var copy = $("copy-link");
  copy.addEventListener("click", function () {
    var link = location.origin + "/";
    var done = function () {
      copy.textContent = t("ok.copied");
      setTimeout(function () { copy.textContent = t("ok.copy"); }, 2200);
    };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(link).then(done, done);
    else done();
  });

  // The role labels and messages depend on the language: redraw what is already on screen.
  document.addEventListener("jobshell:lang", function () {
    if (lastStats) renderStats(lastStats);
    ["name", "email", "role", "consent"].forEach(function (f) {
      var holder = form.querySelector('[data-err="' + f + '"]');
      if (holder && holder.textContent) setError(f, form.elements[f].getAttribute("aria-invalid") ? (f === "email" && form.elements.email.value ? "email" : (f === "consent" ? "consent" : "required")) : "");
    });
  });

  loadStats();
})();
