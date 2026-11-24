/* =====================================================================
   Ambassador Sprint — DA-D « Blueprint »
   Interface-only enhancements. No learning content, no backend calls.
   ===================================================================== */
(function(){
  "use strict";

  var reduceMotion = window.matchMedia &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- reading progress line ---------- */
  var progress = document.createElement("div");
  progress.className = "read-progress";
  progress.setAttribute("aria-hidden", "true");
  document.body.appendChild(progress);

  /* ---------- section index / scrollspy ---------- */
  var links = Array.prototype.slice.call(document.querySelectorAll(".steppath a"));
  var targets = links.map(function(link){
    var href = link.getAttribute("href") || "";
    return href.charAt(0) === "#" ? document.getElementById(href.slice(1)) : null;
  });

  var ticking = false;
  function paint(){
    ticking = false;

    var doc = document.documentElement;
    var max = doc.scrollHeight - doc.clientHeight;
    var ratio = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
    progress.style.transform = "scaleX(" + ratio + ")";

    if(!targets.length) return;
    var line = window.scrollY + 150;
    var active = 0;
    for(var i = 0; i < targets.length; i++){
      if(!targets[i]) continue;
      var top = targets[i].getBoundingClientRect().top + window.scrollY;
      if(top <= line) active = i;
    }
    /* near the very bottom, always light the last step */
    if(window.innerHeight + window.scrollY >= doc.scrollHeight - 4) active = targets.length - 1;

    links.forEach(function(link, index){
      var on = index === active;
      link.classList.toggle("on", on);
      if(on) link.setAttribute("aria-current", "true");
      else link.removeAttribute("aria-current");
    });
  }
  function onScroll(){
    if(!ticking){ ticking = true; window.requestAnimationFrame(paint); }
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onScroll);
  paint();

  /* ---------- entrance reveal ---------- */
  if(reduceMotion || !("IntersectionObserver" in window)) return;

  var revealables = Array.prototype.slice.call(
    document.querySelectorAll(".hero, .steppath, .mod")
  );
  revealables.forEach(function(el){ el.classList.add("will-reveal"); });

  var observer = new IntersectionObserver(function(entries){
    entries.forEach(function(entry){
      if(entry.isIntersecting){
        entry.target.classList.add("revealed");
        observer.unobserve(entry.target);
      }
    });
  }, { rootMargin: "0px 0px -8% 0px", threshold: 0.04 });

  revealables.forEach(function(el){ observer.observe(el); });
})();
