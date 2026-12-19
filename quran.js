/* صلاتي — المصحف: قراءة واستماع */
(function () {
  "use strict";

  var AR = ["٠","١","٢","٣","٤","٥","٦","٧","٨","٩"];
  function ar(n) { return String(n).replace(/[0-9]/g, function (c) { return AR[+c]; }); }
  function pad3(n) { return ("00" + n).slice(-3); }

  var meta = null, ayahs = {}, reciters = [];
  var surahSel = document.getElementById("surahSel");
  var juzSel = document.getElementById("juzSel");
  var reciterSel = document.getElementById("reciterSel");
  var mushaf = document.getElementById("mushaf");
  var playBtn = document.getElementById("playBtn");
  var audioWrap = document.getElementById("audioWrap");
  var audio = document.getElementById("qAudio");
  var audioNote = document.getElementById("audioNote");

  function currentSurah() {
    var m = location.search.match(/[?&]s=(\d+)/);
    var n = m ? parseInt(m[1], 10) : 1;
    if (!(n >= 1 && n <= 114)) n = 1;
    return n;
  }

  function renderSurah(n) {
    var s = meta.surahs[n - 1];
    var list = ayahs[n] || [];
    var html = '<header class="mushaf-head"><h2>' + s.name + '</h2>' +
      '<p>' + s.type + ' · ' + ar(s.ayahs) + ' آية</p></header>';
    if (s.basmala) {
      html += '<p class="basmala">بِسْمِ ٱللَّهِ ٱلرَّحْمَـٰنِ ٱلرَّحِيمِ</p>';
    }
    html += '<div class="ayahs">' + list.map(function (a) {
      return '<span class="ayah">' + a.t +
        ' <span class="ayah-num">﴿' + ar(a.n) + '﴾</span></span>';
    }).join(" ") + '</div>';
    mushaf.innerHTML = html;
    surahSel.value = String(n);
    history.replaceState(null, "", "?s=" + n);
    window.scrollTo({ top: 0, behavior: "smooth" });
    updateAudio(n);
  }

  function updateAudio(n) {
    var r = reciters[reciterSel.selectedIndex];
    if (!r) return;
    audio.src = r.server + pad3(n) + ".mp3";
    audioNote.textContent = "استماع: " + r.name + " — " + (r.rewaya || "");
  }

  function fillControls() {
    surahSel.innerHTML = meta.surahs.map(function (s) {
      return '<option value="' + s.n + '">' + ar(s.n) + ' — ' + s.name + '</option>';
    }).join("");
    juzSel.innerHTML = '<option value="">انتقل إلى جزء…</option>' + meta.juzs.map(function (j) {
      return '<option value="' + j.surah + '">' + 'الجزء ' + ar(j.n) + '</option>';
    }).join("");
    reciterSel.innerHTML = reciters.map(function (r, i) {
      return '<option value="' + i + '">' + r.name + ' — ' + (r.rewaya || "") + '</option>';
    }).join("");
    var saved = null;
    try { saved = localStorage.getItem("salati.reciter"); } catch (e) {}
    if (saved && reciters[+saved]) reciterSel.selectedIndex = +saved;
  }

  function init() {
    Promise.all([
      fetch("quran_meta.json").then(function (r) { return r.json(); }),
      fetch("reciters.json").then(function (r) { return r.json(); }),
      fetch("quran.txt").then(function (r) { return r.text(); })
    ]).then(function (res) {
      meta = res[0];
      reciters = res[1].reciters || res[1];
      res[2].split("\n").forEach(function (line) {
        if (!line) return;
        var p = line.split("|");
        if (p.length < 3) return;
        var s = +p[0], a = +p[1];
        (ayahs[s] = ayahs[s] || []).push({ n: a, t: p.slice(2).join("|") });
      });
      fillControls();
      renderSurah(currentSurah());
    }).catch(function () {
      mushaf.innerHTML = '<p class="loading">تعذّر تحميل نص المصحف. جرّب تحديث الصفحة.</p>';
    });

    surahSel.addEventListener("change", function () { renderSurah(+surahSel.value); });
    juzSel.addEventListener("change", function () {
      if (juzSel.value) { renderSurah(+juzSel.value); juzSel.value = ""; }
    });
    reciterSel.addEventListener("change", function () {
      try { localStorage.setItem("salati.reciter", String(reciterSel.selectedIndex)); } catch (e) {}
      updateAudio(currentSurah());
    });
    playBtn.addEventListener("click", function () {
      audioWrap.hidden = false;
      updateAudio(currentSurah());
      audio.play().catch(function () {
        audioNote.textContent = "اضغط زر التشغيل في المشغّل للاستماع.";
      });
    });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
