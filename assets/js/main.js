/*
 * Behaviour for epon-wang.github.io. Plain JavaScript, no dependencies.
 * Loaded from <head> so the theme is applied before the first paint.
 */
(function () {
  "use strict";

  var root = document.documentElement;
  root.classList.add("js");

  /* ---------- Theme: system -> light -> dark -> system ---------- */

  var darkQuery = window.matchMedia("(prefers-color-scheme: dark)");

  function getThemeSetting() {
    var saved = null;
    try {
      saved = localStorage.getItem("theme");
    } catch (e) {
      /* storage unavailable: fall back to the system preference */
    }
    return saved === "light" || saved === "dark" ? saved : "system";
  }

  function applyTheme() {
    var setting = getThemeSetting();
    var theme = setting === "system" ? (darkQuery.matches ? "dark" : "light") : setting;
    root.setAttribute("data-theme-setting", setting);
    root.setAttribute("data-theme", theme);
  }

  function cycleTheme() {
    var next = { system: "light", light: "dark", dark: "system" }[getThemeSetting()];
    try {
      localStorage.setItem("theme", next);
    } catch (e) {
      /* not persisted */
    }
    root.classList.add("transition");
    setTimeout(function () {
      root.classList.remove("transition");
    }, 500);
    applyTheme();
  }

  applyTheme();
  darkQuery.addEventListener("change", applyTheme);

  /* ---------- Everything below needs the page content ---------- */

  document.addEventListener("DOMContentLoaded", function () {
    var themeToggle = document.getElementById("theme-toggle");
    if (themeToggle) themeToggle.addEventListener("click", cycleTheme);

    var year = document.getElementById("year");
    if (year) year.textContent = new Date().getFullYear();

    initNavMenu();
    initScrollWidgets();
    initZoom();
  });

  /* Hamburger menu on phones. */
  function initNavMenu() {
    var button = document.querySelector(".nav-toggle");
    var menu = document.getElementById("nav-menu");
    if (!button || !menu) return;
    button.addEventListener("click", function () {
      var open = menu.classList.toggle("open");
      button.setAttribute("aria-expanded", String(open));
    });
  }

  /* Reading-progress line under the navbar and the back-to-top button. */
  function initScrollWidgets() {
    var progress = document.getElementById("progress");
    var toTop = document.getElementById("back-to-top");

    function update() {
      var scrolled = window.scrollY;
      if (progress) {
        progress.max = Math.max(root.scrollHeight - window.innerHeight, 1);
        progress.value = scrolled;
      }
      if (toTop) toTop.classList.toggle("show", scrolled >= 1);
    }

    if (toTop) {
      toTop.addEventListener("click", function () {
        window.scrollTo({ top: 0, behavior: "smooth" });
      });
    }
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    window.addEventListener("load", update);
    update();
  }

  /* Click an image marked data-zoomable to enlarge it; click, scroll or press Esc to close. */
  function initZoom() {
    var overlay = document.createElement("div");
    overlay.className = "zoom-overlay";
    var active = null;
    var openedAt = 0;

    function open(img) {
      var rect = img.getBoundingClientRect();
      var viewW = root.clientWidth;
      var viewH = root.clientHeight;
      var scale = Math.min(
        Math.min(Math.max(rect.width, img.naturalWidth), viewW) / rect.width,
        Math.min(Math.max(rect.height, img.naturalHeight), viewH) / rect.height
      );
      var dx = (viewW - rect.width) / 2 - rect.left;
      var dy = (viewH - rect.height) / 2 - rect.top;

      active = img;
      openedAt = window.scrollY;
      document.body.appendChild(overlay);
      overlay.offsetWidth; // flush styles so the fade-in animates
      overlay.classList.add("show");
      img.classList.add("zoomed");
      img.style.transform = "translate(" + dx + "px, " + dy + "px) scale(" + scale + ")";
    }

    function close() {
      if (!active) return;
      var img = active;
      active = null;
      overlay.classList.remove("show");
      img.style.transform = "";
      setTimeout(function () {
        if (active === img) return; // reopened in the meantime
        img.classList.remove("zoomed");
        if (!active) overlay.remove();
      }, 300);
    }

    document.addEventListener("click", function (event) {
      if (active) {
        close();
      } else if (event.target.matches && event.target.matches("img[data-zoomable]")) {
        open(event.target);
      }
    });
    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape") close();
    });
    window.addEventListener(
      "scroll",
      function () {
        if (active && Math.abs(window.scrollY - openedAt) > 40) close();
      },
      { passive: true }
    );
    window.addEventListener("resize", close);
  }
})();
