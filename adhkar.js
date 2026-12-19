/* صلاتي — عدّاد الأذكار */
(function () {
  "use strict";
  var AR = ["٠","١","٢","٣","٤","٥","٦","٧","٨","٩"];
  function ar(n) { return String(n).replace(/[0-9]/g, function (c) { return AR[+c]; }); }

  document.querySelectorAll(".dhikr").forEach(function (card) {
    var total = parseInt(card.getAttribute("data-count"), 10) || 1;
    var left = total;
    var startBtn = card.querySelector(".dhikr-start");
    var resetBtn = card.querySelector(".dhikr-reset");
    var countEl = card.querySelector(".dhikr-count");
    var doneEl = card.querySelector(".dhikr-done");
    var running = false;

    function paint() {
      if (!countEl) return;
      countEl.textContent = ar(left);
    }
    function reset() {
      left = total; running = false;
      if (countEl) { countEl.hidden = true; countEl.classList.remove("low"); }
      if (resetBtn) resetBtn.hidden = true;
      if (doneEl) doneEl.hidden = true;
      if (startBtn) { startBtn.hidden = false; startBtn.textContent = "ابدأ"; }
      card.classList.remove("is-running", "is-done");
    }
    function tick() {
      if (!running) return;
      left -= 1;
      paint();
      if (left <= 0) {
        running = false;
        card.classList.remove("is-running");
        card.classList.add("is-done");
        if (countEl) countEl.hidden = true;
        if (resetBtn) resetBtn.hidden = true;
        if (doneEl) doneEl.hidden = false;
      }
    }
    if (startBtn) startBtn.addEventListener("click", function (e) {
      e.stopPropagation();
      running = true;
      left = total;
      paint();
      card.classList.add("is-running");
      startBtn.hidden = true;
      if (countEl) countEl.hidden = false;
      if (resetBtn) resetBtn.hidden = false;
    });
    if (resetBtn) resetBtn.addEventListener("click", function (e) { e.stopPropagation(); reset(); });
    card.addEventListener("click", function () { tick(); });
    card.addEventListener("keydown", function (e) {
      if (e.key === " " || e.key === "Enter") { e.preventDefault(); tick(); }
    });
    card.setAttribute("tabindex", "0");
    card.setAttribute("role", "group");
    reset();
  });
})();
