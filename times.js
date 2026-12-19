/* صلاتي — حساب مواقيت الصلاة بنفس معادلات التطبيق (الهيئة المصرية) */
(function () {
  "use strict";

  var D2R = Math.PI / 180;

  /* ===== ٢٧ محافظة بإحداثيات عواصمها (نفس جدول التطبيق) ===== */
  var GOVS = [
    { name: "القاهرة", lat: 30.0444, lon: 31.2357 },
    { name: "الجيزة", lat: 30.0131, lon: 31.2089 },
    { name: "الإسكندرية", lat: 31.2001, lon: 29.9187 },
    { name: "القليوبية", lat: 30.4667, lon: 31.1833 },
    { name: "الشرقية", lat: 30.5877, lon: 31.5020 },
    { name: "الدقهلية", lat: 31.0409, lon: 31.3785 },
    { name: "كفر الشيخ", lat: 31.1107, lon: 30.9388 },
    { name: "الغربية", lat: 30.7865, lon: 31.0004 },
    { name: "المنوفية", lat: 30.5503, lon: 31.0099 },
    { name: "البحيرة", lat: 31.0341, lon: 30.4682 },
    { name: "الإسماعيلية", lat: 30.5965, lon: 32.2715 },
    { name: "بورسعيد", lat: 31.2653, lon: 32.3019 },
    { name: "السويس", lat: 29.9668, lon: 32.5498 },
    { name: "دمياط", lat: 31.4165, lon: 31.8133 },
    { name: "شمال سيناء", lat: 31.1316, lon: 33.7984 },
    { name: "جنوب سيناء", lat: 28.2410, lon: 33.6222 },
    { name: "الفيوم", lat: 29.3084, lon: 30.8428 },
    { name: "بني سويف", lat: 29.0661, lon: 31.0994 },
    { name: "المنيا", lat: 28.1099, lon: 30.7503 },
    { name: "أسيوط", lat: 27.1809, lon: 31.1837 },
    { name: "سوهاج", lat: 26.5591, lon: 31.6957 },
    { name: "قنا", lat: 26.1551, lon: 32.7160 },
    { name: "الأقصر", lat: 25.6872, lon: 32.6396 },
    { name: "أسوان", lat: 24.0889, lon: 32.8998 },
    { name: "البحر الأحمر", lat: 27.2579, lon: 33.8116 },
    { name: "الوادي الجديد", lat: 25.4390, lon: 30.5586 },
    { name: "مطروح", lat: 31.3543, lon: 27.2373 }
  ];

  var DEFAULT_GOV = "الإسماعيلية";
  var STORE_KEY = "salati.gov";

  /* ===== التقويم ===== */
  function julianDay(y, m, d) {
    if (m <= 2) { y -= 1; m += 12; }
    var a = Math.floor(y / 100);
    var b = 2 - a + Math.floor(a / 4);
    return Math.floor(365.25 * (y + 4716)) + Math.floor(30.6001 * (m + 1)) + d + b - 1524.5;
  }
  function sun(jd) {
    var D = jd - 2451545.0;
    var g = ((357.529 + 0.98560028 * D) % 360 + 360) % 360;
    var q = ((280.459 + 0.98564736 * D) % 360 + 360) % 360;
    var L = ((q + 1.915 * Math.sin(g * D2R) + 0.020 * Math.sin(2 * g * D2R)) % 360 + 360) % 360;
    var e = 23.439 - 0.00000036 * D;
    var RA = Math.atan2(Math.cos(e * D2R) * Math.sin(L * D2R), Math.cos(L * D2R)) / D2R / 15;
    var decl = Math.asin(Math.sin(e * D2R) * Math.sin(L * D2R)) / D2R;
    var eot = q / 15 - RA;
    while (eot > 12) eot -= 24;
    while (eot < -12) eot += 24;
    return { decl: decl, eotMin: eot * 60 };
  }
  function hourAngle(lat, decl, alt) {
    var c = (Math.sin(alt * D2R) - Math.sin(lat * D2R) * Math.sin(decl * D2R)) /
            (Math.cos(lat * D2R) * Math.cos(decl * D2R));
    if (c > 1 || c < -1) return null;
    return Math.acos(c) / D2R / 15;
  }

  /* مواقيت يوم واحد، بالدقايق من منتصف الليل بالتوقيت المحلي */
  function dayTimes(lat, lon, y, m, d, tz) {
    var j = julianDay(y, m, d);
    var noon = 12 - lon / 15 - sun(j).eotMin / 60;
    for (var i = 0; i < 3; i++) noon = 12 - lon / 15 - sun(j + noon / 24).eotMin / 60;
    var declNoon = sun(j + noon / 24).decl;
    var near = function (h) { return Math.floor(h * 60 + 0.5); };

    var fajr = noon - hourAngle(lat, declNoon, -19.5) + tz;
    var sunrise = noon - hourAngle(lat, declNoon, -0.833) + tz;
    var dhuhr = noon + tz;
    var maghrib = noon + hourAngle(lat, declNoon, -0.833) + tz;
    var isha = noon + hourAngle(lat, declNoon, -17.5) + tz;

    var altA = Math.atan(1 / (1 + Math.tan(Math.abs(lat - declNoon) * D2R))) / D2R;
    var asr = noon + hourAngle(lat, declNoon, altA) + tz;
    var declAsr = sun(j + (asr - tz) / 24).decl;
    var altA2 = Math.atan(1 / (1 + Math.tan(Math.abs(lat - declAsr) * D2R))) / D2R;
    asr = noon + hourAngle(lat, declAsr, altA2) + tz;

    return {
      fajr: near(fajr),
      sunrise: near(sunrise),
      dhuhr: Math.ceil(dhuhr * 60 - 1e-9),
      asr: near(asr),
      maghrib: near(maghrib),
      isha: near(isha)
    };
  }

  /* ===== توقيت القاهرة ===== */
  function cairoNow() {
    var now = new Date();
    var parts = new Intl.DateTimeFormat("en-GB", {
      timeZone: "Africa/Cairo", year: "numeric", month: "2-digit", day: "2-digit",
      hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false
    }).formatToParts(now).reduce(function (o, p) { o[p.type] = p.value; return o; }, {});
    var y = +parts.year, m = +parts.month, d = +parts.day;
    var hh = +parts.hour % 24, mm = +parts.minute, ss = +parts.second;
    // فرق التوقيت عن جرينتش
    var asUTC = Date.UTC(y, m - 1, d, hh, mm, ss);
    var tz = Math.round((asUTC - now.getTime()) / 3600000);
    return { y: y, m: m, d: d, minutes: hh * 60 + mm, tz: tz, date: now };
  }

  /* ===== تنسيق ===== */
  var AR = ["٠", "١", "٢", "٣", "٤", "٥", "٦", "٧", "٨", "٩"];
  function ar(n) {
    return String(n).replace(/[0-9]/g, function (c) { return AR[+c]; });
  }
  function two(n) { return (n < 10 ? "0" : "") + n; }
  function clock(mins) {
    mins = ((mins % 1440) + 1440) % 1440;
    var h = Math.floor(mins / 60), m = mins % 60;
    var suffix = h < 12 ? "ص" : "م";
    var h12 = h % 12; if (h12 === 0) h12 = 12;
    return ar(h12) + ":" + ar(two(m)) + " " + suffix;
  }
  function clock24(mins) {
    mins = ((mins % 1440) + 1440) % 1440;
    return ar(two(Math.floor(mins / 60))) + ":" + ar(two(mins % 60));
  }
  function gregorian(d) {
    var months = ["يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو", "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"];
    return ar(d.getDate()) + " " + months[d.getMonth()] + " " + ar(d.getFullYear());
  }
  function hijri(dateObj) {
    try {
      return new Intl.DateTimeFormat("ar-EG-u-ca-islamic-umalqura", {
        day: "numeric", month: "long", year: "numeric", timeZone: "Africa/Cairo"
      }).format(dateObj) + " هـ";
    } catch (e) { return ""; }
  }

  /* ===== المحافظة المختارة ===== */
  function savedGov() {
    try {
      var v = localStorage.getItem(STORE_KEY);
      if (v && GOVS.some(function (g) { return g.name === v; })) return v;
    } catch (e) {}
    return DEFAULT_GOV;
  }
  function saveGov(name) {
    try { localStorage.setItem(STORE_KEY, name); } catch (e) {}
  }
  function govByName(name) {
    for (var i = 0; i < GOVS.length; i++) if (GOVS[i].name === name) return GOVS[i];
    return GOVS[0];
  }

  var LABELS = [
    ["fajr", "الفجر"], ["sunrise", "الشروق"], ["dhuhr", "الظهر"],
    ["asr", "العصر"], ["maghrib", "المغرب"], ["isha", "العشاء"]
  ];

  function timesFor(gov, c) {
    return dayTimes(gov.lat, gov.lon, c.y, c.m, c.d, c.tz);
  }

  /* ===== كارت الرئيسية ===== */
  function renderHome() {
    var card = document.getElementById("homeTimes");
    if (!card) return;
    var c = cairoNow();
    var sel = document.getElementById("govSelect");
    var grid = document.getElementById("timesGrid");
    var label = document.getElementById("todayLabel");

    if (label) label.textContent = gregorian(new Date()) + " · " + hijri(new Date());

    if (sel && !sel.options.length) {
      GOVS.forEach(function (g) {
        var o = document.createElement("option");
        o.value = g.name; o.textContent = g.name;
        sel.appendChild(o);
      });
      sel.value = savedGov();
      sel.addEventListener("change", function () {
        saveGov(sel.value);
        renderHome();
      });
    }

    var gov = govByName(sel ? sel.value : savedGov());
    var t = timesFor(gov, c);

    // الصلاة القادمة
    var order = ["fajr", "dhuhr", "asr", "maghrib", "isha"];
    var nextKey = null, nextMin = null;
    for (var i = 0; i < order.length; i++) {
      if (t[order[i]] > c.minutes) { nextKey = order[i]; nextMin = t[order[i]]; break; }
    }
    if (!nextKey) {
      var tomorrow = dayTimes(gov.lat, gov.lon, c.y, c.m, c.d + 1, c.tz);
      nextKey = "fajr"; nextMin = tomorrow.fajr + 1440;
    }
    var diff = nextMin - c.minutes;
    var hrs = Math.floor(diff / 60), mins = diff % 60;
    var nextName = { fajr: "الفجر", dhuhr: "الظهر", asr: "العصر", maghrib: "المغرب", isha: "العشاء" }[nextKey];
    var remain = (hrs > 0 ? ar(hrs) + " س و " : "") + ar(mins) + " دقيقة";

    var head = card.querySelector(".next-prayer");
    if (!head) {
      head = document.createElement("div");
      head.className = "next-prayer";
      card.insertBefore(head, grid);
    }
    head.innerHTML =
      '<div class="np-label">الصلاة القادمة</div>' +
      '<div class="np-name">' + nextName + ' <span class="np-time">' + clock(nextMin) + '</span></div>' +
      '<div class="np-remain">باقي ' + remain + '</div>' +
      '<div class="np-gov">' + gov.name + '</div>';

    grid.innerHTML = LABELS.map(function (l) {
      var active = (l[0] === nextKey) ? " is-next" : "";
      return '<div class="t-item' + active + '"><span class="t-name">' + l[1] + '</span>' +
             '<span class="t-time">' + clock(t[l[0]]) + '</span></div>';
    }).join("");
  }

  /* ===== صفحة كل المحافظات ===== */
  function renderAll() {
    var box = document.getElementById("allTimes");
    if (!box) return;
    var c = cairoNow();
    var lbl = document.getElementById("todayLabel2");
    if (lbl) lbl.textContent = "النهاردة " + gregorian(new Date()) + " · " + hijri(new Date()) + " — لكل محافظات مصر الـ٢٧، بحساب فلكي بنفس طريقة تطبيق صلاتي.";
    box.innerHTML = GOVS.map(function (g) {
      var t = timesFor(g, c);
      var rows = LABELS.map(function (l) {
        return '<div class="g-row"><span>' + l[1] + '</span><b>' + clock(t[l[0]]) + '</b></div>';
      }).join("");
      return '<article class="gov-card"><h3>' + g.name + '</h3>' + rows + '</article>';
    }).join("");
  }

  function init() {
    renderHome();
    renderAll();
    setInterval(renderHome, 30000);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();

  window.SalatiTimes = { GOVS: GOVS, dayTimes: dayTimes, cairoNow: cairoNow, clock: clock };
})();
