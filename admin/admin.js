/* Admin panel behaviour. The panel also works, more simply, without this file. */
window.panelStart = (function () {
  "use strict";
  var D = document, H = D.documentElement;
  function all(s, r) { return Array.prototype.slice.call((r || D).querySelectorAll(s)); }
  function one(s, r) { return (r || D).querySelector(s); }
  function on(e, t, f) { if (e) e.addEventListener(t, f); }
  function make(t, c, x) { var e = D.createElement(t); if (c) e.className = c; if (x) e.textContent = x; return e; }

  var cur = one(".side [aria-current]"), sn = one(".side nav"); if (cur && sn && cur.offsetTop + cur.offsetHeight > sn.clientHeight - 20) sn.scrollTop = cur.offsetTop - sn.clientHeight / 2;

  /* menu on phones */
  all("[data-menu]").forEach(function (b) { on(b, "click", function () { var o = D.body.classList.toggle("menu"), t = one(".tabs [data-menu]"); t.setAttribute("aria-expanded", o); (o ? one(".side .x") : t).focus(); }); });
  on(D, "keydown", function (e) { if (e.key === "Escape" && D.body.classList.contains("menu")) one(".side .x").click(); });
  var typing = /^(text|email|tel|url|search|password|number)$/;
  on(D, "focusin", function (e) { var t = e.target; if (t.tagName === "TEXTAREA" || (t.tagName === "INPUT" && typing.test(t.type))) D.body.classList.add("typing"); });
  on(D, "focusout", function () { setTimeout(function () { var t = D.activeElement; if (!t || !/^(TEXTAREA|INPUT)$/.test(t.tagName)) D.body.classList.remove("typing"); }, 120); });

  /* questions before deleting; stops double pressing */
  var dirty = false, busy = false;
  all("form").forEach(function (f) {
    on(f, "submit", function (e) {
      var by = e.submitter;
      if (busy) { e.preventDefault(); return; }
      if (f.dataset.ask && !confirm(f.dataset.ask)) { e.preventDefault(); return; }
      if (f._shrinking) { e.preventDefault(); alert("Your photo is still being prepared. Press Save again in a moment."); return; }
      if (by && by.value === "preview") return;
      dirty = false; if ("stay" in f.dataset) return;
      busy = true; setTimeout(function () { all("button", f).forEach(function (b) { b.disabled = true; }); }, 0);
    });
    if ("guard" in f.dataset) on(f, "input", function () { dirty = true; });
  });
  on(window, "pageshow", function (e) { if (e.persisted) { busy = false; all("button[disabled]").forEach(function (b) { b.disabled = false; }); } });

  /* show password */
  all("input[type=password]").forEach(function (i) { var w = make("div", "pw"), b = make("button", "", "Show"); b.type = "button"; b.setAttribute("aria-label", "Show password"); i.parentNode.insertBefore(w, i); w.appendChild(i); w.appendChild(b); on(b, "click", function () { var s = i.type === "password"; i.type = s ? "text" : "password"; b.textContent = s ? "Hide" : "Show"; b.setAttribute("aria-label", s ? "Hide password" : "Show password"); }); });

  /* photos: make large phone photos smaller before sending */
  function shrink(file) {
    if (!/^image\/(jpeg|png|webp)$/.test(file.type) || (file.size < 900000 && file.type !== "image/png")) return Promise.resolve(file);
    return new Promise(function (ok) {
      var im = new Image(), u = URL.createObjectURL(file);
      im.onerror = function () { URL.revokeObjectURL(u); ok(file); };
      im.onload = function () {
        var k = Math.min(1, 2000 / Math.max(im.naturalWidth, im.naturalHeight)), c = D.createElement("canvas"); c.width = Math.round(im.naturalWidth * k); c.height = Math.round(im.naturalHeight * k); c.getContext("2d").drawImage(im, 0, 0, c.width, c.height); URL.revokeObjectURL(u);
        c.toBlob(function (b) { ok(b && b.size < file.size ? new File([b], file.name.replace(/\.\w+$/, "") + ".jpg", { type: "image/jpeg" }) : file); }, file.type === "image/png" ? "image/webp" : "image/jpeg", .9);
      }; im.src = u;
    }).then(function (f) { return file.type === "image/png" && f !== file ? new File([f], file.name.replace(/\.\w+$/, "") + ".webp", { type: f.type === "image/jpeg" ? "image/webp" : f.type }) : f; });
  }
  all("input[data-photo]").forEach(function (i) {
    var box = make("div", "shot"); i.insertAdjacentElement("afterend", box);
    on(i, "change", function () {
      var f = i.form, list = Array.prototype.slice.call(i.files); box.textContent = ""; f._shrinking = true;
      Promise.all(list.slice(0, 10).map(shrink)).then(function (r) {
        try { var t = new DataTransfer(); r.forEach(function (x) { t.items.add(x); }); i.files = t.files; } catch (e) {}
        r.forEach(function (x) { var m = new Image(); m.src = URL.createObjectURL(x); m.alt = ""; box.appendChild(m); }); if (list.length > 10) box.appendChild(make("small", "", "Only the first 10 photos will be added."));
        f._shrinking = false;
      });
    });
  });

  /* letters counter, Google preview */
  all("[data-count]").forEach(function (i) { var c = make("div", "count"), n = +i.dataset.count; i.insertAdjacentElement("afterend", c); function go() { var l = i.value.length; c.textContent = l ? l + " letters. " + (l > n ? "Shorten it to about " + n + "." : "Good up to about " + n + ".") : ""; c.classList.toggle("over", l > n); } on(i, "input", go); go(); });
  all("[data-snip]").forEach(function (s) {
    var f = s.closest("form"), q = function (n) { return one('[name="' + n + '"]', f); }, t = q("gtitle") || q("title"), d = q("desc"), slug = q("slug");
    function go() {
      var title = t.value.trim() || (q("title") ? q("title").value.trim() : ""), body = q("body"), text = d.value.trim() || (body ? body.value.replace(/!\[[^\]]*\]\([^)]*\)|[#*>|]/g, "").replace(/\[([^\]]+)\]\([^)]+\)/g, "$1").replace(/\s+/g, " ").trim().slice(0, 152) : "");
      one("i", s).textContent = s.dataset.site + "/" + (slug ? "blog/" + (slug.value || "web-address") + ".html" : s.dataset.path || ""); one("b", s).textContent = (title || "Title of the article").slice(0, 70); one("span", s).textContent = (text || "The description appears here.").slice(0, 160);
    }
    on(f, "input", go); setTimeout(go, 0);
  });

  /* web address from the title */
  var slug = one("input[data-auto='1']"), title = one("#f-title");
  function clean(s) { return s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 70).replace(/-$/, ""); }
  if (slug && title) { on(title, "input", function () { if (slug.dataset.auto === "1") slug.value = clean(title.value); }); on(slug, "input", function () { slug.dataset.auto = "0"; }); on(slug, "change", function () { slug.value = clean(slug.value); }); }

  /* writing tools */
  var ta = one("[data-body]");
  if (ta) {
    var put = function (text, a, b) { ta.focus(); ta.setRangeText(text, a, b, "end"); ta.dispatchEvent(new Event("input", { bubbles: true })); };
    var block = function (text) { var a = ta.selectionStart, b = ta.selectionEnd, v = ta.value, pre = v.slice(0, a), nl = !pre || /\n\n$/.test(pre) ? "" : /\n$/.test(pre) ? "\n" : "\n\n", post = /^\n\n|^$/.test(v.slice(b)) ? "" : /^\n/.test(v.slice(b)) ? "\n" : "\n\n"; put(nl + text + post, a, b); };
    var lines = function (fn, sample) { var s = ta.value.slice(ta.selectionStart, ta.selectionEnd).trim(); block((s ? s.split(/\n+/) : sample).map(fn).join("\n")); };
    var pic = one("[data-inpic]");
    var tool = {
      h2: function () { var s = ta.value.slice(ta.selectionStart, ta.selectionEnd).trim(); block("## " + (s || "Heading")); }, h3: function () { var s = ta.value.slice(ta.selectionStart, ta.selectionEnd).trim(); block("### " + (s || "Small heading")); },
      b: function () { var a = ta.selectionStart, b = ta.selectionEnd, s = ta.value.slice(a, b) || "bold words"; put("**" + s + "**", a, b); ta.setSelectionRange(a + 2, a + 2 + s.length); },
      a: function () { var a = ta.selectionStart, b = ta.selectionEnd, s = ta.value.slice(a, b) || "link words", u = prompt("Paste the link (https://…) or a page such as contact.html"); if (u && u.trim()) put("[" + s + "](" + u.trim().replace(/[\s()]/g, encodeURIComponent) + ")", a, b); },
      ul: function () { lines(function (x) { return "- " + x; }, ["First point", "Second point"]); }, ol: function () { lines(function (x, i) { return i + 1 + ". " + x; }, ["First step", "Second step"]); }, tip: function () { lines(function (x) { return "> " + x; }, ["Write a useful tip here."]); },
      table: function () { block("| Item | Detail |\n| First | Write here |\n| Second | Write here |"); }, pic: function () { pic.click(); }
    };
    all("[data-tool]").forEach(function (b) { on(b, "click", function () { tool[b.dataset.tool](); }); });
    on(pic, "change", function () {
      var f = pic.files[0]; if (!f) return; var form = ta.form, b = one("[data-tool=pic]"); b.disabled = true;
      shrink(f).then(window.panelUpload)
        .then(function (r) { return r.json(); }).then(function (j) { if (j.error) throw new Error(j.error); var t = prompt("What does this photo show? (For Google and blind visitors)", "") || ""; block("![" + t.replace(/[\[\]]/g, "") + "](" + j.name + ")"); })
        .catch(function (e) { alert(e.message && !/JSON|fetch/i.test(e.message) ? e.message : "The photo was not added. Check your internet and try again."); }).then(function () { b.disabled = false; pic.value = ""; });
    });
    var w = one("[data-words]"), words = function () { var n = (ta.value.match(/\S+/g) || []).length; w.textContent = n + " words, about " + Math.max(1, Math.round(n / 200)) + " min to read. "; }; on(ta, "input", words); words();
    /* keeps unsaved writing on this device */
    var form = ta.form, key = "pwf-" + form.dataset.keep, box = one(".keep"), t0, names = ["title", "body", "desc", "gtitle"];
    try {
      if ("saved" in form.dataset) { localStorage.removeItem(key); localStorage.removeItem("pwf-new"); }
      var kept = JSON.parse(localStorage.getItem(key) || "null");
      if (kept && kept.body && names.some(function (n) { return kept[n] !== form.elements[n].value; })) { box.hidden = false; on(one("[data-keep-yes]"), "click", function () { names.forEach(function (n) { form.elements[n].value = kept[n] || ""; }); box.hidden = true; dirty = true; ta.dispatchEvent(new Event("input", { bubbles: true })); title.dispatchEvent(new Event("input", { bubbles: true })); }); on(one("[data-keep-no]"), "click", function () { localStorage.removeItem(key); box.hidden = true; }); }
      on(form, "input", function () { if (!box.hidden) return; clearTimeout(t0); t0 = setTimeout(function () { var o = {}; names.forEach(function (n) { o[n] = form.elements[n].value; }); try { localStorage.setItem(key, JSON.stringify(o)); } catch (e) {} }, 800); });
    } catch (e) {}
  }

  /* search inside lists */
  all("[data-find]").forEach(function (i) {
    on(i, "keydown", function (e) { if (e.key === "Enter") e.preventDefault(); });
    on(i, "input", function (e) { e.stopPropagation(); var q = i.value.trim().toLowerCase(); all("[data-row]").forEach(function (r) { r.hidden = q && r.textContent.toLowerCase().indexOf(q) < 0; }); all(".sect .f").forEach(function (r) { r.hidden = q && one("textarea", r).value.toLowerCase().indexOf(q) < 0; }); all(".sect").forEach(function (s) { s.hidden = q && !one(".f:not([hidden])", s); }); });
  });
  all("[data-org-back]").forEach(function (b) { on(b, "click", function () { var t = one("textarea", b.parentNode); t.value = t.dataset.org; t.focus(); dirty = true; }); });

  /* notice preview */
  var np = one("[data-nprev]"); if (np) { var go = function () { var f = one("form.narrow"); one("span", np).textContent = f.elements.text.value || "Your message appears here."; one("u", np).textContent = f.elements.link.value ? f.elements.label.value || "Read more" : ""; }; on(one("form.narrow"), "input", go); go(); }

  /* QR codes */
  function qr(el, text) { if (!window.makeQR) return; try { var m = window.makeQR(text), n = m.length, p = ""; for (var y = 0; y < n; y++) for (var x = 0; x < n; x++) if (m[y][x]) p += "M" + x + " " + y + "h1v1h-1z"; el.innerHTML = '<svg viewBox="-2 -2 ' + (n + 4) + " " + (n + 4) + '" role="img" aria-label="QR code" shape-rendering="crispEdges"><path d="' + p + '"/></svg>'; } catch (e) { el.textContent = ""; } }
  function codes() { all("[data-qr-text]").forEach(function (e) { qr(e, e.dataset.qrText); }); var u = one("[data-qr]"); if (u) { var a = one("#f-upi_id"), b = one("#f-upi_name"), dr = function () { qr(u, "upi://pay?pa=" + a.value.trim() + "&pn=" + encodeURIComponent(b.value.trim()) + "&cu=INR"); }; on(a, "input", dr); on(b, "input", dr); dr(); } }
  if (window.makeQR) codes(); else on(window, "load", codes);

  /* chart hints */
  all(".chart").forEach(function (c) {
    var b = one(".tipbox", c); all("[data-tip]", c).forEach(function (g) { g.setAttribute("tabindex", "0"); g.setAttribute("aria-label", g.dataset.tip); function show() { var r = g.getBoundingClientRect(), q = c.getBoundingClientRect(); b.textContent = g.dataset.tip; b.hidden = false; var w = b.offsetWidth / 2; b.style.left = Math.max(w, Math.min(q.width - w, r.left - q.left + r.width / 2)) + "px"; b.style.top = "6px"; } on(g, "pointerenter", show); on(g, "focus", show); on(g, "click", show); }); on(c, "pointerleave", function () { b.hidden = true; });
  });
  all("[data-print]").forEach(function (b) { on(b, "click", function () { print(); }); });

});
