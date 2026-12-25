// Shared behavior: theme toggle, mobile nav, footer year.
// Same theme logic as ambarishgk.com: localStorage key "theme", data-theme on <html>.
// The first paint is set by a small inline script in each page's <head>.
(function () {
  function setupThemeToggle() {
    var toggle = document.getElementById("themeToggle");
    if (!toggle) return;

    function show(mode) {
      toggle.textContent = mode === "dark" ? "🌙" : "🌞";
      toggle.setAttribute(
        "aria-label",
        mode === "dark"
          ? "Current theme: Dark. Switch to light"
          : "Current theme: Light. Switch to dark"
      );
    }

    function setTheme(mode) {
      document.documentElement.setAttribute("data-theme", mode);
      try { localStorage.setItem("theme", mode); } catch (_) { }
      show(mode);
    }

    show(document.documentElement.getAttribute("data-theme") || "light");

    toggle.addEventListener("click", function () {
      var current = document.documentElement.getAttribute("data-theme") || "light";
      setTheme(current === "light" ? "dark" : "light");
    });
  }

  function setupMobileNav() {
    var btn = document.querySelector(".menu-toggle");
    var nav = document.getElementById("nav");
    if (!btn || !nav) return;
    btn.addEventListener("click", function () {
      var open = nav.classList.toggle("open");
      btn.setAttribute("aria-expanded", open ? "true" : "false");
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && nav.classList.contains("open")) {
        nav.classList.remove("open");
        btn.setAttribute("aria-expanded", "false");
        btn.focus();
      }
    });
    // A tap or click outside the open menu closes it.
    document.addEventListener("click", function (e) {
      if (nav.classList.contains("open") && !nav.contains(e.target) && !btn.contains(e.target)) {
        nav.classList.remove("open");
        btn.setAttribute("aria-expanded", "false");
      }
    });
  }

  function setCurrentYear() {
    var el = document.getElementById("year");
    if (el) el.textContent = String(new Date().getFullYear());
  }

  document.addEventListener("DOMContentLoaded", function () {
    setupThemeToggle();
    setupMobileNav();
    setCurrentYear();
  });
})();
