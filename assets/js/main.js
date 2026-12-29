/* Perfoyer Welfare Foundation – page behaviour */
(function () {
  "use strict";
  var C = window.SITE || {}, D = document;
  function all(s, r) { return Array.prototype.slice.call((r || D).querySelectorAll(s)); }
  function one(s, r) { return (r || D).querySelector(s); }

  /* ---- small message at the bottom of the screen ---- */
  var toastEl, toastT;
  function toast(msg) {
    if (!toastEl) { toastEl = D.createElement("div"); toastEl.className = "toast"; toastEl.setAttribute("role", "status"); D.body.appendChild(toastEl); }
    toastEl.textContent = msg; void toastEl.offsetWidth; toastEl.classList.add("show");
    clearTimeout(toastT); toastT = setTimeout(function () { toastEl.classList.remove("show"); }, 4200);
  }

  /* ---- fill in contact details and links from config.js ---- */
  if (C.email) {
    all("[data-email]").forEach(function (e) { e.textContent = C.email; });
    all("a[data-mail]").forEach(function (a) { a.href = "mailto:" + C.email; });
  }
  if (C.phone) {
    all("[data-phone-text]").forEach(function (e) { e.textContent = C.phone; });
    all("a[data-tel]").forEach(function (a) { a.href = "tel:" + C.phone.replace(/[^+\d]/g, ""); });
  }
  if (C.photoNote === false) all("[data-photonote]").forEach(function (e) { e.hidden = true; });
  all("a[data-soc]").forEach(function (a) {
    var url = C[a.dataset.soc];
    if (url) { a.href = url; a.target = "_blank"; a.rel = "noopener"; }
    else a.addEventListener("click", function (e) { e.preventDefault(); toast("Our " + a.getAttribute("aria-label") + " page link will be added soon."); });
  });
  all("[data-year]").forEach(function (e) { e.textContent = new Date().getFullYear(); });

  /* ---- menu ---- */
  var root = D.documentElement;
  function menu(open) {
    root.classList.toggle("open", open); D.body.style.overflow = open ? "hidden" : "";
    all(".burger").forEach(function (b) { b.setAttribute("aria-expanded", open); });
  }
  all(".burger").forEach(function (b) { b.addEventListener("click", function () { menu(true); var c = one(".nav .close", b.closest(".head")); if (c) setTimeout(function () { c.focus(); }, 60); }); });
  all(".nav .close,.shade").forEach(function (b) { b.addEventListener("click", function () { menu(false); }); });
  all(".nav a").forEach(function (a) { a.addEventListener("click", function () { menu(false); if (D.activeElement) D.activeElement.blur(); }); });
  all(".tog").forEach(function (b) { b.addEventListener("click", function () { var li = b.closest(".has"), on = li.classList.toggle("show"); b.setAttribute("aria-expanded", on); }); });
  D.addEventListener("keydown", function (e) { if (e.key === "Escape") { menu(false); closeLb(); } });
  // touch screens wide enough for the desktop menu: first tap opens the list, second tap follows the link
  all(".has>a.t").forEach(function (a) {
    a.addEventListener("touchend", function (e) {
      if (innerWidth > 1080 && D.activeElement !== a) { e.preventDefault(); a.focus(); }
    });
  });
  function stick() { all(".head").forEach(function (h) { h.classList.toggle("stuck", scrollY > 60); }); }
  addEventListener("scroll", stick, { passive: true }); stick();

  // the phone action bar steps aside while someone is typing
  D.addEventListener("focusin", function (e) { if (/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) root.classList.add("typing"); });
  D.addEventListener("focusout", function () { root.classList.remove("typing"); });

  /* ---- sliders ---- */
  all(".car").forEach(function (c) {
    var t = one(".track", c); if (!t) return;
    function go(d) {
      var step = t.children[0].getBoundingClientRect().width + 20, max = t.scrollWidth - t.clientWidth, x = t.scrollLeft + d * step;
      if (d > 0 && t.scrollLeft >= max - 6) x = 0; if (d < 0 && t.scrollLeft <= 6) x = max;
      t.scrollTo({ left: x, behavior: matchMedia("(prefers-reduced-motion:reduce)").matches ? "auto" : "smooth" });
    }
    one(".pv", c).addEventListener("click", function () { go(-1); });
    one(".nx", c).addEventListener("click", function () { go(1); });
  });

  /* ---- topic buttons: gallery photos and blog articles ---- */
  all(".chips").forEach(function (box) {
    var g = one(".mos,.posts", box.parentNode); if (!g) return;
    all("button", box).forEach(function (b) {
      b.addEventListener("click", function () {
        var f = b.dataset.f;
        all("button", box).forEach(function (o) { o.setAttribute("aria-pressed", o === b); });
        g.classList.toggle("flt", f !== "all");
        all("[data-c]", g).forEach(function (t) { t.hidden = f !== "all" && t.dataset.c.split(" ").indexOf(f) < 0; });
      });
    });
  });

  /* ---- share an article ---- */
  all("[data-share]").forEach(function (b) {
    function link() { var c = one('link[rel="canonical"]'); return c ? c.href : location.href; }
    var kind = b.dataset.share, head = one("h1", b.closest(".post-page") || D), title = head ? head.textContent : D.title;
    b.addEventListener("click", function (e) {
      var u = link();
      if (kind === "copy") {
        var done = function () { toast("Link copied"); };
        if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(u).then(done, function () { toast(u); }); else toast(u);
        return;
      }
      b.href = kind === "wa" ? "https://wa.me/?text=" + encodeURIComponent(title + " " + u) : "https://www.facebook.com/sharer/sharer.php?u=" + encodeURIComponent(u);
      b.target = "_blank"; b.rel = "noopener";
    });
  });

  /* ---- photo viewer ---- */
  var lb = one(".lb"), set = [], at = 0, back;
  function draw() { var i = one("img", set[at]); one("img", lb).src = i.src; one("img", lb).alt = i.alt; one("figcaption", lb).textContent = set[at].dataset.cap || i.alt; }
  function closeLb() { if (lb && lb.classList.contains("show")) { lb.classList.remove("show"); D.body.style.overflow = ""; if (back) back.focus(); } }
  if (lb) {
    all("[data-lb]").forEach(function (t) {
      t.addEventListener("click", function () {
        set = all("[data-lb='" + t.dataset.lb + "']").filter(function (x) { return !x.hidden; }); at = set.indexOf(t); back = t;
        draw(); lb.classList.add("show"); D.body.style.overflow = "hidden"; one(".x", lb).focus();
      });
    });
    one(".x", lb).addEventListener("click", closeLb);
    lb.addEventListener("click", function (e) { if (e.target === lb) closeLb(); });
    function mv(d) { at = (at + d + set.length) % set.length; draw(); }
    one(".p", lb).addEventListener("click", function () { mv(-1); });
    one(".n", lb).addEventListener("click", function () { mv(1); });
    D.addEventListener("keydown", function (e) { if (!lb.classList.contains("show")) return; if (e.key === "ArrowLeft") mv(-1); if (e.key === "ArrowRight") mv(1); });
    var sx = 0;
    lb.addEventListener("touchstart", function (e) { sx = e.touches[0].clientX; }, { passive: true });
    lb.addEventListener("touchend", function (e) { var d = e.changedTouches[0].clientX - sx; if (Math.abs(d) > 45) mv(d > 0 ? -1 : 1); });
  }
  all("[data-video]").forEach(function (b) {
    if (b.tagName === "A" && C.videoUrl) { b.href = C.videoUrl; b.target = "_blank"; b.rel = "noopener"; return; }
    b.addEventListener("click", function (e) { e.preventDefault(); if (C.videoUrl) window.open(C.videoUrl, "_blank", "noopener"); else toast("Our video will be added here soon."); });
  });

  /* ---- live Google map (the drawn map stays underneath as a fallback) ---- */
  var map = one(".map");
  if (map) {
    var q = encodeURIComponent(C.mapQuery || "Sector 46, Noida");
    one(".go", map).href = "https://www.google.com/maps/search/?api=1&query=" + q;
    if (C.liveMap && navigator.onLine !== false && "IntersectionObserver" in window) {
      var io = new IntersectionObserver(function (es) {
        if (!es[0].isIntersecting) return; io.disconnect();
        var f = D.createElement("iframe"); f.title = "Map of Sector 46, Noida"; f.loading = "lazy"; f.referrerPolicy = "no-referrer-when-downgrade";
        f.style.opacity = 0; f.onload = function () { f.style.opacity = 1; };
        f.src = "https://www.google.com/maps?q=" + q + "&z=15&output=embed"; map.insertBefore(f, one(".go", map));
      }, { rootMargin: "300px" }); io.observe(map);
    }
  }

  /* ---- donation QR + UPI ---- */
  var payLink = "upi://pay?pa=" + encodeURIComponent(C.upiId || "").replace("%40", "@") + "&pn=" + encodeURIComponent(C.upiName || "") + "&cu=INR";
  var live = !!(C.upiLive && C.upiId);
  var qb = one(".qbox .code");
  if (qb && window.makeQR) {
    var m = window.makeQR(live ? payLink : "Sample QR - Perfoyer Welfare Foundation - donations not active yet"), S = m.length, p = "";
    for (var y = 0; y < S; y++) for (var x = 0; x < S; x++) if (m[y][x]) p += "M" + x + " " + y + "h1v1h-1z";
    qb.innerHTML = '<svg viewBox="-1 -1 ' + (S + 2) + " " + (S + 2) + '" role="img" aria-label="' + (live ? "UPI payment QR code" : "Sample QR code, not active") + '" shape-rendering="crispEdges"><path fill="#111" d="' + p + '"/></svg>';
    all("[data-upi]").forEach(function (e) { e.textContent = C.upiId; });
    all("[data-sample]").forEach(function (e) { e.hidden = live; });
  }
  all("[data-copy]").forEach(function (b) {
    b.addEventListener("click", function () {
      if (!live) return toast("This UPI ID is a sample. Donations will open soon.");
      var done = function () { toast("UPI ID copied: " + C.upiId); };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(C.upiId).then(done, function () { toast("UPI ID: " + C.upiId); });
      else toast("UPI ID: " + C.upiId);
    });
  });

  /* ---- forms ---- */
  function check(f) {
    var bad = null;
    all(".f", f).forEach(function (w) {
      var i = one("input,textarea,select", w), v = i.value.trim(), ok = true;
      if (i.required && !v) ok = false;
      else if (v && i.type === "email") ok = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v);
      else if (v && i.type === "tel") { var d = v.replace(/\D/g, ""); ok = d.length >= 10 && d.length <= 13; }
      w.classList.toggle("bad", !ok); i.setAttribute("aria-invalid", !ok); if (!ok && !bad) bad = i;
    });
    if (bad) bad.focus(); return !bad;
  }
  function values(f) { var o = {}; all("input[name],textarea[name],select[name]", f).forEach(function (i) { o[i.name] = i.value.trim(); }); return o; }
  function mailto(o, title) {
    var body = Object.keys(o).filter(function (k) { return o[k] && k !== "website"; }).map(function (k) { return k.charAt(0).toUpperCase() + k.slice(1) + ": " + o[k]; }).join("\n");
    location.href = "mailto:" + C.email + "?subject=" + encodeURIComponent(title) + "&body=" + encodeURIComponent(body);
  }
  function say(f, html) { var b = one(".ok", f); b.textContent = html; b.classList.add("show"); b.scrollIntoView({ block: "nearest" }); }
  function send(o, title) {
    o._subject = title;
    if (!C.formEndpoint || location.protocol === "file:") return Promise.reject();
    return fetch(C.formEndpoint, { method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" }, body: JSON.stringify(o) })
      .then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (j) { if (j.ok === false) throw 0; });
  }
  all("form[data-form]").forEach(function (f) {
    all("input,textarea,select", f).forEach(function (i) { i.addEventListener("input", function () { i.closest(".f") && i.closest(".f").classList.remove("bad"); }); });
    f.addEventListener("submit", function (e) {
      e.preventDefault(); if (!check(f)) return;
      var o = values(f), donate = f.dataset.form === "donate", btn = one("button[type=submit]", f), title = donate ? "Donation from " + o.name : "Website message: " + (o.subject || "General enquiry");
      if (o.website) return;                       // hidden box filled in = robot
      if (C.testForm && !donate) { C.testForm(o); f.reset(); say(f, C.testNote); return; }   // GitHub test copy only
      if (C.preview) { say(f, donate ? "Preview: on the live site this opens the donor's UPI app." : "Preview: on the live site this message is emailed to the Foundation."); return; }
      if (donate && !live) { say(f, "Thank you, " + o.name + ". Online donations will open soon. Please write to " + C.email + " to support us today."); return; }
      btn.disabled = true;
      if (donate) {
        send(o, title).catch(function () {}); btn.disabled = false;
        if (/Android|iPhone|iPad|iPod/i.test(navigator.userAgent)) { say(f, "Opening your UPI app. If nothing opens, scan the QR code or pay to " + C.upiId + "."); location.href = payLink; }
        else { say(f, "Thank you, " + o.name + ". Now scan the QR code with any UPI app to complete your donation."); one(".qbox").scrollIntoView({ block: "center", behavior: "smooth" }); }
        return;
      }
      send(o, title).then(function () { f.reset(); say(f, "Thank you, " + o.name + ". Your message has been sent. We will reply soon."); },
        function () { delete o._subject; mailto(o, title); say(f, "Your email app is opening with your message ready. Please press Send. You can also write to " + C.email + "."); })
        .then(function () { btn.disabled = false; });
    });
  });

  /* ---- "Volunteer", "Partner", "Support" links choose the right subject ---- */
  function pick() {
    var h = location.hash.slice(1).split("--").pop(), s = one("#c-subject"), map = { volunteer: "Volunteer", partner: "Partnership", support: "Support our work" };
    if (s && map[h]) s.value = map[h];
  }
  addEventListener("hashchange", pick); pick();
})();
