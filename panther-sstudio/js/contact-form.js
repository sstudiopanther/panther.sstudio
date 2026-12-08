(function () {
  "use strict";

  var CFG = window.PANTHER_INTEGRATION || {};
  var SUCCESS = "Solicitarea a fost trimisă cu succes! Te vom contacta în curând.";
  var GENERIC_ERROR = "Nu am putut trimite solicitarea. Te rugăm să încerci din nou.";
  var NETWORK_ERROR = "Nu ne-am putut conecta la server. Verifică internetul și încearcă din nou.";
  var NOT_CONFIGURED = "Formularul nu este configurat încă. Te rugăm să ne contactezi pe Telegram sau WhatsApp.";

  function isHttps(url) {
    try { return new URL(url).protocol === "https:"; } catch (e) { return false; }
  }

  /* ───────── Социальные кнопки ───────── */
  var socialLinks = document.querySelectorAll(".socials [data-social]");
  Array.prototype.forEach.call(socialLinks, function (a) {
    var url = CFG.social && CFG.social[a.getAttribute("data-social")];
    if (!isHttps(url)) return;
    a.href = url;
    a.target = "_blank";
    a.rel = "noopener noreferrer";
  });

  window.addEventListener("click", function (e) {
    var a = e.target && e.target.closest && e.target.closest(".socials [data-social]");
    if (a && a.target === "_blank") e.stopImmediatePropagation();
  }, true);

  /* ───────── Форма ───────── */
  var form = document.getElementById("contact-form");
  if (!form) return;

  var submitBtn = form.querySelector('button[type="submit"]');
  var statusBox = document.getElementById("form-status");
  var statusText = document.getElementById("status-text");
  var statusActions = document.getElementById("status-actions");
  var FIELDS = ["name", "business", "email", "phone", "project", "message"];
  var idleLabel = submitBtn ? submitBtn.textContent : "";
  var sending = false;

  var trap = document.createElement("input");
  trap.type = "text"; trap.name = "website"; trap.tabIndex = -1;
  trap.setAttribute("autocomplete", "off"); trap.setAttribute("aria-hidden", "true");
  trap.style.cssText = "position:absolute;left:-9999px;width:1px;height:1px;opacity:0;";
  form.appendChild(trap);

  function field(name) { return form.elements[name]; }

  function setError(name, message) {
    var input = field(name);
    var out = document.getElementById(name + "-error");
    if (out) out.textContent = message || "";
    if (input) {
      if (message) input.setAttribute("aria-invalid", "true");
      else input.removeAttribute("aria-invalid");
    }
  }

  function clearErrors() { FIELDS.forEach(function (n) { setError(n, ""); }); }

  function showStatus(state, text) {
    if (!statusBox) return;
    statusBox.hidden = false;
    statusBox.setAttribute("data-state", state);
    if (statusText) statusText.textContent = text;
    if (statusActions) statusActions.hidden = true;
    if (state !== "loading") statusBox.focus({ preventScroll: false });
  }

  function hideStatus() { if (statusBox) { statusBox.hidden = true; statusBox.removeAttribute("data-state"); } }

  function setLoading(on) {
    sending = on;
    if (!submitBtn) return;
    submitBtn.disabled = on;
    submitBtn.classList.toggle("is-loading", on);
    submitBtn.textContent = on ? "Se trimite…" : idleLabel;
    form.setAttribute("aria-busy", on ? "true" : "false");
  }

  function validate(v) {
    var e = {};
    if (v.name.length < 2 || v.name.length > 80) e.name = "Introdu numele tău (minimum 2 caractere).";
    if (v.business.length > 80) e.business = "Numele afacerii este prea lung (maximum 80 de caractere).";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.email) || v.email.length > 120) e.email = "Introdu o adresă de e-mail validă.";
    var digits = v.phone.replace(/\D/g, "").length;
    if (!/^\+?[0-9\s().-]{6,20}$/.test(v.phone) || digits < 6) e.phone = "Introdu un număr de telefon valid.";
    if (!v.project) e.project = "Alege tipul proiectului.";
    if (v.message.length < 10 || v.message.length > 1500) e.message = "Scrie un mesaj (minimum 10 caractere).";
    return e;
  }

  function readValues() {
    var v = {};
    FIELDS.forEach(function (n) { v[n] = (field(n).value || "").trim(); });
    return v;
  }

  function submit() {
    if (sending) return;
    clearErrors();
    hideStatus();

    var values = readValues();
    var errors = validate(values);
    var firstBad = null;
    FIELDS.forEach(function (n) {
      if (errors[n]) { setError(n, errors[n]); if (!firstBad) firstBad = n; }
    });
    if (firstBad) { field(firstBad).focus(); return; }

    var apiUrl = CFG.apiUrl;
    if (!apiUrl || /ADRESA-BACKEND/.test(apiUrl)) { showStatus("error", NOT_CONFIGURED); return; }

    values.website = trap.value;
    setLoading(true);
    showStatus("loading", "Se trimite solicitarea…");

    var controller = new AbortController();
    var timer = setTimeout(function () { controller.abort(); }, 20000);

    fetch(apiUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(values),
      signal: controller.signal
    }).then(function (res) {
      return res.json().catch(function () { return {}; }).then(function (data) {
        return { ok: res.ok, status: res.status, data: data || {} };
      });
    }).then(function (r) {
      if (r.ok && r.data.ok === true) {
        form.reset();
        clearErrors();
        showStatus("success", SUCCESS);
        return;
      }
      if (r.status === 422 && r.data.errors) {
        var first = null;
        FIELDS.forEach(function (n) {
          if (r.data.errors[n]) { setError(n, r.data.errors[n]); if (!first) first = n; }
        });
        if (first) field(first).focus();
        hideStatus();
        return;
      }
      showStatus("error", r.data.message || GENERIC_ERROR);
    }).catch(function () {
      showStatus("error", NETWORK_ERROR);
    }).then(function () {
      clearTimeout(timer);
      setLoading(false);
    });
  }

  window.addEventListener("submit", function (e) {
    if (e.target !== form) return;
    e.preventDefault(); e.stopImmediatePropagation();
    submit();
  }, true);

  window.addEventListener("click", function (e) {
    if (!submitBtn || e.target !== submitBtn) return;
    e.preventDefault(); e.stopImmediatePropagation();
    submit();
  }, true);

  form.addEventListener("input", function (e) {
    var n = e.target && e.target.name;
    if (n && FIELDS.indexOf(n) !== -1) setError(n, "");
  });
})();