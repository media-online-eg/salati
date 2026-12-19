/* صلاتي — سلوك الصفحة */
(function () {
  "use strict";

  /* 1) آخر إصدار من ملف واحد: latest.json */
  function formatDate(iso) {
    if (!iso) return "";
    var months = ["يناير","فبراير","مارس","أبريل","مايو","يونيو","يوليو","أغسطس","سبتمبر","أكتوبر","نوفمبر","ديسمبر"];
    var d = new Date(iso + "T12:00:00");
    if (isNaN(d)) return "";
    return d.getDate() + " " + months[d.getMonth()] + " " + d.getFullYear();
  }
  function formatSize(bytes) {
    if (!bytes) return "";
    var mb = bytes / (1024 * 1024);
    return (Math.round(mb * 10) / 10).toString().replace(".", "٫") + " ميجا";
  }
  function applyRelease(data) {
    if (!data) return;
    document.querySelectorAll(".js-version").forEach(function (el) {
      el.textContent = data.versionName || el.textContent;
    });
    document.querySelectorAll(".js-date").forEach(function (el) {
      var t = formatDate(data.releaseDate);
      if (t) el.textContent = t;
    });
    document.querySelectorAll(".js-size").forEach(function (el) {
      var s = formatSize(data.sizeBytes);
      if (s) el.textContent = s;
    });
    if (data.downloadUrl) {
      document.querySelectorAll("a.js-dl").forEach(function (a) {
        a.setAttribute("href", data.downloadUrl);
      });
    }
    document.querySelectorAll(".js-versioncode").forEach(function (el) {
      if (data.versionCode) el.textContent = data.versionCode;
    });
  }
  fetch("latest.json?v=" + Date.now(), { cache: "no-store" })
    .then(function (r) { return r.ok ? r.json() : null; })
    .then(applyRelease)
    .catch(function () { /* القيم المكتوبة في الصفحة تفضل زي ما هي */ });

  /* 2) معرض اللقطات */
  var lb = document.getElementById("lightbox");
  if (lb) {
    var lbImg = document.getElementById("lbImg");
    var lbCap = document.getElementById("lbCap");
    var close = document.getElementById("lbClose");
    document.querySelectorAll(".shot").forEach(function (btn) {
      btn.addEventListener("click", function () {
        lbImg.src = btn.getAttribute("data-src");
        lbImg.alt = btn.getAttribute("data-cap") || "";
        lbCap.textContent = btn.getAttribute("data-cap") || "";
        lb.classList.add("open");
        close.focus();
      });
    });
    function hide() {
      lb.classList.remove("open");
      lbImg.src = "";
    }
    close.addEventListener("click", hide);
    lb.addEventListener("click", function (e) { if (e.target === lb) hide(); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape") hide(); });
  }

  /* 3) ظهور هادي للعناصر */
  var items = document.querySelectorAll(".reveal");
  if (location.search.indexOf("static=1") > -1) {
    items.forEach(function (el) { el.classList.add("in"); });
    return;
  }
  if ("IntersectionObserver" in window && items.length) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); }
      });
    }, { threshold: 0.12 });
    items.forEach(function (el) { io.observe(el); });
  } else {
    items.forEach(function (el) { el.classList.add("in"); });
  }

  /* 4) السنة في الفوتر */
  var y = document.getElementById("year");
  if (y) y.textContent = new Date().getFullYear();
})();
