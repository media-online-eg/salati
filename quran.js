/* صلاتي — المصحف: قراءة واستماع آية بآية */
(function () {
  "use strict";

  var AR = ["٠","١","٢","٣","٤","٥","٦","٧","٨","٩"];
  function ar(n) { return String(n).replace(/[0-9]/g, function (c) { return AR[+c]; }); }
  function pad3(n) { return ("00" + n).slice(-3); }

  /* القرّاء اللي عندهم ملفات آية بآية، ومصدرها islamic.network (مجاني)،
     وكل رابط اتأكدنا منه فعليًا قبل النشر. اللي مش هنا: استماع السورة كاملة بس. */
  var AYAH_ED = {
    "أحمد بن علي العجمي": ["ar.ahmedajamy", 128],
    "إبراهيم الأخضر": ["ar.ibrahimakhbar", 32],
    "سعود الشريم": ["ar.saoodshuraym", 64],
    "عبدالباسط عبدالصمد": ["ar.abdulsamad", 64],
    "عبدالرحمن السديس": ["ar.abdurrahmaansudais", 192],
    "علي بن عبدالرحمن الحذيفي": ["ar.hudhaify", 128],
    "ماهر المعيقلي": ["ar.mahermuaiqly", 128],
    "محمد أيوب": ["ar.muhammadayyoub", 128],
    "محمد جبريل": ["ar.muhammadjibreel", 128],
    "محمد صديق المنشاوي": ["ar.minshawi", 128],
    "محمود خليل الحصري": ["ar.husary", 128],
    "مشاري العفاسي": ["ar.alafasy", 128],
    "هاني الرفاعي": ["ar.hanirifai", 192]
  };
  var AYAH_CDN = "https://cdn.islamic.network/quran/audio/";

  var meta = null, ayahs = {}, offsets = [], reciters = [];
  var mode = "idle", curSurah = 1, curIdx = -1;

  var surahSel = document.getElementById("surahSel");
  var juzSel = document.getElementById("juzSel");
  var reciterSel = document.getElementById("reciterSel");
  var mushaf = document.getElementById("mushaf");
  var playBtn = document.getElementById("playBtn");
  var stopBtn = document.getElementById("stopBtn");
  var audioWrap = document.getElementById("audioWrap");
  var audio = document.getElementById("qAudio");
  var audioNote = document.getElementById("audioNote");
  var ayahNote = document.getElementById("ayahNote");

  function currentSurahFromUrl() {
    var m = location.search.match(/[?&]s=(\d+)/);
    var n = m ? parseInt(m[1], 10) : 1;
    return (n >= 1 && n <= 114) ? n : 1;
  }

  function reciter() { return reciters[reciterSel.selectedIndex] || reciters[0]; }
  function edition() { var r = reciter(); return r ? AYAH_ED[r.name] || null : null; }

  function clearHighlight() {
    var on = mushaf.querySelector(".ayah.is-playing");
    if (on) on.classList.remove("is-playing");
    var b = mushaf.querySelector(".ayah-play.is-on");
    if (b) { b.classList.remove("is-on"); b.textContent = "▶"; }
  }

  function highlight(i) {
    clearHighlight();
    var el = mushaf.querySelector('.ayah[data-i="' + i + '"]');
    if (!el) return;
    el.classList.add("is-playing");
    var b = el.querySelector(".ayah-play");
    if (b) { b.classList.add("is-on"); b.textContent = "❙❙"; }
  }

  function stopAudio() {
    mode = "idle";
    try { audio.pause(); } catch (e) {}
    if (stopBtn) stopBtn.hidden = true;
    var b = mushaf.querySelector(".ayah-play.is-on");
    if (b) { b.classList.remove("is-on"); b.textContent = "▶"; }
  }

  function syncAyahMode() {
    var ed = edition();
    if (ed) {
      mushaf.classList.remove("no-ayah");
      if (ayahNote) ayahNote.textContent = "الاستماع آية بآية متاح مع " + reciter().name + " — دوس ▶ عند أي آية، والتالية بتشتغل لوحدها.";
    } else {
      mushaf.classList.add("no-ayah");
      if (ayahNote) ayahNote.textContent = "القارئ " + reciter().name + " متاح له استماع السورة كاملة بس.";
    }
  }

  function playAyah(i) {
    var ed = edition();
    var list = ayahs[curSurah] || [];
    if (!ed || i < 0 || i >= list.length) { stopAudio(); return; }
    mode = "ayah";
    curIdx = i;
    audioWrap.hidden = false;
    audio.src = AYAH_CDN + ed[1] + "/" + ed[0] + "/" + (offsets[curSurah - 1] + list[i].n) + ".mp3";
    if (stopBtn) stopBtn.hidden = false;
    audioNote.textContent = "استماع آية بآية: " + reciter().name + " — " + (reciter().rewaya || "");
    highlight(i);
    var p = audio.play();
    if (p && p.catch) p.catch(function () {
      audioNote.textContent = "اضغط زر التشغيل في المشغّل للاستماع.";
    });
  }

  function playSurah(n) {
    var r = reciter();
    if (!r) return;
    mode = "surah";
    clearHighlight();
    audioWrap.hidden = false;
    audio.src = r.server + pad3(n) + ".mp3";
    if (stopBtn) stopBtn.hidden = false;
    audioNote.textContent = "السورة كاملة: " + r.name + " — " + (r.rewaya || "");
    var p = audio.play();
    if (p && p.catch) p.catch(function () {
      audioNote.textContent = "اضغط زر التشغيل في المشغّل للاستماع.";
    });
  }

  audio.addEventListener("ended", function () {
    if (mode !== "ayah") { stopAudio(); return; }
    var list = ayahs[curSurah] || [];
    if (curIdx + 1 < list.length) playAyah(curIdx + 1);
    else stopAudio();
  });

  audio.addEventListener("error", function () {
    if (mode !== "ayah") return;
    audioNote.textContent = "ملف الآية ده مش متاح للقارئ الحالي. جرّب قارئ تاني، أو استمع للسورة كاملة.";
    stopAudio();
  });

  function renderSurah(n) {
    var s = meta.surahs[n - 1];
    var list = ayahs[n] || [];
    curSurah = n;
    stopAudio();
    var html = '<header class="mushaf-head"><h2>' + s.name + '</h2>' +
      '<p>' + s.type + ' · ' + ar(s.ayahs) + ' آية</p></header>';
    if (s.basmala) {
      html += '<p class="basmala">بِسْمِ ٱللَّهِ ٱلرَّحْمَـٰنِ ٱلرَّحِيمِ</p>';
    }
    html += '<div class="ayahs">' + list.map(function (a, i) {
      return '<span class="ayah" data-i="' + i + '">' +
        '<button class="ayah-play" type="button" aria-label="استماع للآية ' + ar(a.n) + '">▶</button>' +
        a.t + ' <span class="ayah-num">﴿' + ar(a.n) + '﴾</span></span>';
    }).join(" ") + '</div>';
    mushaf.innerHTML = html;
    surahSel.value = String(n);
    history.replaceState(null, "", "?s=" + n);
    syncAyahMode();
    window.scrollTo({ top: 0, behavior: "smooth" });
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
    if (saved !== null && reciters[+saved]) reciterSel.selectedIndex = +saved;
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
      var off = 0;
      meta.surahs.forEach(function (s) { offsets.push(off); off += s.ayahs; });
      fillControls();
      renderSurah(currentSurahFromUrl());
    }).catch(function () {
      mushaf.innerHTML = '<p class="loading">تعذّر تحميل نص المصحف. جرّب تحديث الصفحة.</p>';
    });

    surahSel.addEventListener("change", function () { renderSurah(+surahSel.value); });
    juzSel.addEventListener("change", function () {
      if (juzSel.value) { renderSurah(+juzSel.value); juzSel.value = ""; }
    });
    reciterSel.addEventListener("change", function () {
      try { localStorage.setItem("salati.reciter", String(reciterSel.selectedIndex)); } catch (e) {}
      stopAudio();
      syncAyahMode();
      if (mode !== "idle") updateAfterReciterChange();
    });
    playBtn.addEventListener("click", function () { playSurah(curSurah); });
    if (stopBtn) stopBtn.addEventListener("click", stopAudio);
    mushaf.addEventListener("click", function (e) {
      var b = e.target.closest ? e.target.closest(".ayah-play") : null;
      if (!b) return;
      var wrap = b.parentNode;
      var i = parseInt(wrap.getAttribute("data-i"), 10);
      if (!isNaN(i)) playAyah(i);
    });
  }

  function updateAfterReciterChange() { /* التشغيل الجديد يبدأ بضغطة من المستخدم */ }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
