(function () {
  var PROJECT_ID = "gen-lang-client-0829755853";
  var DATABASE_ID = "ai-studio-android-ahmat-0994fbfe-ca6d-4865-ac79-17c9ca4b345a";
  var FORM_SLUG = "kadir-arslan";

  function makeId() {
    var chars = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
    var out = "sub_";
    var arr = new Uint8Array(18);
    if (window.crypto && window.crypto.getRandomValues) {
      window.crypto.getRandomValues(arr);
    } else {
      for (var i = 0; i < arr.length; i++) arr[i] = Math.floor(Math.random() * 256);
    }
    for (var j = 0; j < arr.length; j++) out += chars[arr[j] % chars.length];
    return out;
  }

  function showBanner(form, text, isError) {
    var id = "siteusta-form-banner";
    var old = document.getElementById(id);
    if (old) old.remove();
    var el = document.createElement("div");
    el.id = id;
    el.setAttribute("role", "status");
    el.style.cssText = [
      "margin-top:16px",
      "padding:14px 18px",
      "border-radius:12px",
      "font-size:14px",
      "font-weight:600",
      "line-height:1.4",
      "text-align:center",
      isError
        ? "background:#fef2f2;color:#991b1b;border:1px solid #fecaca"
        : "background:#ecfdf5;color:#065f46;border:1px solid #a7f3d0"
    ].join(";");
    el.textContent = text;
    form.appendChild(el);
  }

  function resolveLabel(form, el, fallbackName) {
    if (el && el.id) {
      var lbl = form.querySelector('label[for="' + el.id.replace(/"/g, '') + '"]');
      if (lbl && lbl.textContent) {
        return lbl.textContent.replace(/\*/g, "").trim();
      }
    }
    if (el && el.closest) {
      var wrapLbl = el.closest("label");
      if (wrapLbl && wrapLbl.textContent) {
        return wrapLbl.textContent.replace(/\*/g, "").trim().slice(0, 60);
      }
    }
    return (fallbackName || "Alan").replace(/_/g, " ");
  }

  function collectAnswers(form) {
    var map = {};
    var fd = new FormData(form);
    fd.forEach(function (value, key) {
      if (typeof value !== "string") return;
      var cleanVal = value.trim();
      if (!cleanVal) return;
      var el = form.querySelector('[name="' + key.replace(/"/g, '') + '"]');
      var label = resolveLabel(form, el, key);
      if (map[label]) {
        map[label] = map[label] + ", " + cleanVal;
      } else {
        map[label] = cleanVal;
      }
    });
    return map;
  }

  function pickRespondent(answers) {
    var keys = Object.keys(answers);
    for (var i = 0; i < keys.length; i++) {
      var lk = keys[i].toLowerCase();
      if (lk.indexOf("ad") !== -1 || lk.indexOf("isim") !== -1 || lk.indexOf("name") !== -1) {
        return String(answers[keys[i]]).slice(0, 120);
      }
    }
    return keys.length > 0 ? String(answers[keys[0]]).slice(0, 120) : "Anonim Yanıt";
  }

  document.addEventListener("submit", function (event) {
    var form = event.target;
    if (!form || form.tagName !== "FORM") return;
    event.preventDefault();
    event.stopImmediatePropagation();

    if (typeof form.reportValidity === "function" && !form.reportValidity()) return;

    var answers = collectAnswers(form);
    var keys = Object.keys(answers);
    if (keys.length === 0) {
      showBanner(form, "Lütfen göndermeden önce en az bir alanı doldurun.", true);
      return;
    }

    var submitBtn = form.querySelector('button[type="submit"], input[type="submit"], button:not([type])');
    var originalText = submitBtn ? (submitBtn.tagName === "INPUT" ? submitBtn.value : submitBtn.textContent) : "";
    if (submitBtn) {
      submitBtn.disabled = true;
      if (submitBtn.tagName === "INPUT") submitBtn.value = "Gönderiliyor...";
      else submitBtn.textContent = "Gönderiliyor...";
    }

    var docId = makeId();
    var docName = "projects/" + PROJECT_ID + "/databases/" + DATABASE_ID + "/documents/published_forms/" + FORM_SLUG + "/submissions/" + docId;
    var payload = {
      writes: [
        {
          update: {
            name: docName,
            fields: {
              slug: { stringValue: FORM_SLUG },
              answersJson: { stringValue: JSON.stringify(answers).slice(0, 15900) },
              respondentLabel: { stringValue: pickRespondent(answers) },
              userAgent: { stringValue: (navigator.userAgent || "").slice(0, 190) }
            }
          },
          updateTransforms: [
            { fieldPath: "createdAt", setToServerValue: "REQUEST_TIME" }
          ]
        }
      ]
    };

    var endpoint = "https://firestore.googleapis.com/v1/projects/" + encodeURIComponent(PROJECT_ID) + "/databases/" + encodeURIComponent(DATABASE_ID) + "/documents:commit";
    fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    })
      .then(function (res) {
        if (res.ok) {
          form.reset();
          showBanner(form, "Yanıtınız başarıyla kaydedildi! Teşekkür ederiz.", false);
        } else if (res.status === 403) {
          showBanner(form, "Bu form şu anda yeni yanıt kabul etmiyor.", true);
        } else {
          showBanner(form, "Yanıt gönderilemedi (HTTP " + res.status + "). Lütfen tekrar deneyin.", true);
        }
      })
      .catch(function () {
        showBanner(form, "İnternet bağlantısı hatası. Lütfen tekrar deneyin.", true);
      })
      .finally(function () {
        if (submitBtn) {
          submitBtn.disabled = false;
          if (submitBtn.tagName === "INPUT") submitBtn.value = originalText;
          else submitBtn.textContent = originalText;
        }
      });
  }, true);
})();