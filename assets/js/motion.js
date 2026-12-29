/* Perfoyer Welfare Foundation – smooth movement.
   Everything stays visible if this file is missing, and nothing moves when the visitor's device asks for less motion. */
(function () {
  "use strict";
  var D = document, root = D.documentElement;
  if (!("IntersectionObserver" in window) || !root.animate || matchMedia("(prefers-reduced-motion:reduce)").matches) return;
  function all(s, r) { return Array.prototype.slice.call((r || D).querySelectorAll(s)); }
  var SOFT = "cubic-bezier(.2,.75,.25,1)", SPRING = "cubic-bezier(.3,1.7,.5,1)";
  function go(el, frames, ms, wait, ease, extra) {
    var o = { duration: ms, delay: wait || 0, easing: ease || SOFT, fill: "backwards" };
    for (var k in extra || {}) o[k] = extra[k];
    try { return el.animate(frames, o); } catch (e) { return null; }
  }

  /* ---- the logo tree: its dots bloom out of the trunk ---- */
  function bloom(svg, wait) {
    if (!svg || svg.dataset.busy) return; svg.dataset.busy = 1;
    var trunk = svg.querySelector("path"), dots = all("circle", svg), last;
    if (trunk) go(trunk, [{ transform: "scaleY(0)" }, { transform: "none" }], 520, wait || 0);
    dots.sort(function (a, b) { return b.getAttribute("cy") - a.getAttribute("cy"); });
    dots.forEach(function (c, i) { last = go(c, [{ transform: "scale(0)" }, { transform: "none" }], 560, (wait || 0) + 260 + i * 55, SPRING); });
    setTimeout(function () { delete svg.dataset.busy; }, (wait || 0) + 1500);
  }
  /* first visit to Home: the dots start over the photo and fly together into the logo */
  function gather() {
    var hero = D.querySelector(".hero.home"), logo = D.querySelector(".head .logo"); if (!hero || !logo || scrollY > 40) return;
    var a = hero.querySelector(".art").getBoundingClientRect(), box = logo.getBoundingClientRect(), svg = logo.querySelector("svg"); if (!a.width || !box.width) return;
    try { if (sessionStorage.getItem("pwf-tree")) return; sessionStorage.setItem("pwf-tree", 1); } catch (e) {}
    var spots = [[.14, .3], [.28, .09], [.07, .62], [.2, .5], [.22, .86], [.31, .7], [.74, .8], [.75, .22], [.9, .1], [.83, .5], [.94, .84]];
    var trunk = svg.querySelector("path"), h = Math.min(a.bottom, innerHeight) - a.top; if (h < 80) return;
    go(trunk, [{ transform: "scaleY(0)" }, { transform: "none" }], 700, 900);
    all("circle", svg).forEach(function (c, i) {
      var r = c.getBoundingClientRect(), s = D.createElement("i"), p = spots[i % spots.length], wait = 120 + i * 60, ms = 1750;
      var x = a.left + a.width * p[0] - r.left - r.width / 2, y = a.top + h * p[1] - r.top - r.height / 2, big = 2.6 + i % 3;
      s.className = "seed"; s.style.cssText = "left:" + (r.left - box.left) + "px;top:" + (r.top - box.top) + "px;width:" + r.width + "px;height:" + r.height + "px;background:" + c.getAttribute("fill");
      logo.appendChild(s); go(c, [{ opacity: 0 }, { opacity: 0 }], wait + ms - 20);
      var m = go(s, [
        { translate: x + "px " + (y + 26) + "px", scale: 0, opacity: 0, easing: SPRING },
        { translate: x + "px " + y + "px", scale: big, opacity: .95, offset: .3, easing: "cubic-bezier(.65,0,.2,1)" },
        { translate: "0 0", scale: 1, opacity: 1 }], ms, wait, "linear");
      if (m) m.onfinish = function () { s.remove(); }; else s.remove();
    });
  }
  all(".head .logo").forEach(function (l) { l.addEventListener("pointerenter", function (e) { if (e.pointerType === "mouse" && !D.querySelector(".seed")) bloom(l.querySelector("svg")); }); });
  all(".nfn").forEach(function (n) { bloom(n.querySelector("svg:not(.hill)"), 200); });

  /* ---- parts of the page arrive as you reach them ---- */
  var UP = [{ opacity: 0, translate: "0 34px" }, { opacity: 1, translate: "0 0" }],
    LEFT = [{ opacity: 0, translate: "-38px 0" }, { opacity: 1, translate: "0 0" }],
    GROW = [{ opacity: 0, scale: .9 }, { opacity: 1, scale: 1 }],
    POP = [{ opacity: 0, scale: .4 }, { opacity: 1, scale: 1 }];
  var plan = [
    [".rule", "line"], [".brush", "brush"], [".badge", "tree"], [".sproutp", "sprout"], [".join .hands", "sprout"],
    [".fc,.icd,.post,.lead3 li,.ev4>*,.ev .three>*,.m3>*,.a4 .pic,.track>*,.vals li", "card"],
    [".tile", "tile"], [".glance li,.appr li,.docs li", "row"], [".conn a,.tags li,.apps li", "pop"], [".strip div", "card"],
    [".intro>div:first-child,.intro>p,.about-lead,.duo>*,.reg,.green-panel,.vid,.eng>*,.c3 li,.fbox,.map,.getin h2,.getin p,.getin .btns,.dcard>*,.aside,.ban h2,.ban p,.ban .btns,.ban .in>.btn,.join h2,.join p,.join .btns,.change h2,.change p,.change .btn,.pcta h2", "up"]
  ];
  function show(el, i) {
    var w = Math.min(i, 7) * 85, k = el.rvk; el.classList.remove("rv");
    if (k === "row") go(el, LEFT, 720, w);
    else if (k === "tile") go(el, GROW, 800, w);
    else if (k === "pop") go(el, POP, 560, Math.min(i, 10) * 60, SPRING);
    else if (k === "line") { ["::before", "::after"].forEach(function (p, n) { go(el, [{ transform: "scaleX(0)" }, { transform: "scaleX(" + (n ? -1 : 1) + ")" }], 1000, w, SOFT, { pseudoElement: p }); }); if (el.firstElementChild) go(el.firstElementChild, UP, 700, w); }
    else if (k === "brush") go(el, [{ clipPath: "inset(-4px 100% -4px 0)" }, { clipPath: "inset(-4px 0 -4px 0)" }], 900, 260 + w);
    else if (k === "tree") { go(el, UP, 700, w); bloom(el.querySelector("svg"), 200 + w); }
    else if (k === "sprout") go(el, [{ opacity: 0, translate: "0 40%", scale: .8 }, { opacity: 1, translate: "0 0", scale: 1 }], 1100, 120);
    else go(el, UP, 760, w);
    if (k === "card" || k === "row") all(".round", el).slice(0, 1).forEach(function (r) { go(r, [{ scale: 0, rotate: "-40deg" }, { scale: 1, rotate: "0deg" }], 620, w + 260, SPRING); });
    if (k === "card" || k === "tile") all("img", el).slice(0, 1).forEach(function (m) { go(m, [{ scale: 1.16 }, { scale: 1 }], 1300, w); });
  }
  var seen = new IntersectionObserver(function (es) {
    var n = 0;
    es.sort(function (a, b) { var p = a.boundingClientRect, q = b.boundingClientRect; return Math.abs(p.top - q.top) > 12 ? p.top - q.top : p.left - q.left; }).forEach(function (e) {
      if (!e.isIntersecting) return; seen.unobserve(e.target); show(e.target, n++);
    });
  }, { rootMargin: "0px 0px -7% 0px", threshold: .01 });
  plan.forEach(function (p) {
    all(p[0]).forEach(function (el) {
      if (el.rvk || el.closest(".hero,.head,footer,.lb")) return;
      var r = el.getBoundingClientRect(), away = !!el.closest(".pg[hidden]");
      if (!away && r.top < innerHeight * .93) return;          // already on the screen: leave it alone
      el.rvk = p[1]; el.classList.add("rv"); seen.observe(el);
    });
  });

  /* ---- topic buttons: the chosen photos and articles settle into place ---- */
  all(".chips button").forEach(function (b) {
    b.addEventListener("click", function () {
      var g = b.closest(".chips").parentNode.querySelector(".mos,.posts"); if (!g) return;
      all("[data-c]:not([hidden]):not(.rv)", g).forEach(function (t, i) { go(t, [{ opacity: 0, scale: .92 }, { opacity: 1, scale: 1 }], 480, Math.min(i, 8) * 45); });
    });
  });

  /* ---- photo viewer opens and changes softly ---- */
  var lb = D.querySelector(".lb");
  if (lb) {
    var pic = lb.querySelector("img"), open = false;
    new MutationObserver(function () {
      var on = lb.classList.contains("show");
      if (on && !open) { go(lb, [{ opacity: 0 }, { opacity: 1 }], 260); go(lb.querySelector("figure"), [{ scale: .9 }, { scale: 1 }], 420); }
      else if (on) go(pic, [{ opacity: 0, scale: .97 }, { opacity: 1, scale: 1 }], 360);
      open = on;
    }).observe(lb, { subtree: true, attributes: true, attributeFilter: ["class", "src"] });
  }

  /* ---- articles: a thin line shows how far you have read ---- */
  var body = D.querySelector(".pbody");
  if (body && !D.querySelector(".pg")) {
    var bar = D.createElement("i"), busy = 0; bar.className = "readbar"; bar.setAttribute("aria-hidden", "true"); D.body.appendChild(bar);
    var read = function () { busy = 0; var r = body.getBoundingClientRect(); bar.style.transform = "scaleX(" + Math.max(0, Math.min(1, (innerHeight * .6 - r.top) / r.height)) + ")"; };
    addEventListener("scroll", function () { if (!busy) busy = requestAnimationFrame(read); }, { passive: true }); read();
  }
  if (D.readyState === "complete") gather(); else addEventListener("load", gather);
})();
