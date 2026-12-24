// Home page: search box and type filters for the robot cards.
// Without JavaScript the page shows every robot and the type links jump to each group
// (the "js" class set in the page head swaps the links for the search box).
// "Can be built" shows the robots that people can build themselves (data-build="yes"). Every card has data-build,
// "yes" or "no", from the `build` setting in the robot's page.html.
// "With LiDAR" shows the cards that have a data-lidar attribute, from every type:
//   data-lidar="view" shows its point cloud in the lab, data-lidar="no-view" only carries one in real life.
// "With stereo camera" does the same with data-cameras.
// State is kept in the address as ?type=hands&q=unitree, so a filtered list can be shared.
(function () {
  // Lower case, accents removed. The second form also drops spaces and dashes, so "so101" finds "SO-101".
  function norm(s) {
    return s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
  }
  function squash(s) {
    return s.replace(/[^a-z0-9]+/g, "");
  }
  // Does `term`, without spaces, start at the start of a word in `name`? "so101" is in "so-101 arm", but "amr" is not in "yam robot".
  function startsIn(name, term) {
    var words = name.split(/[^a-z0-9]+/);
    return words.some(function (w, i) { return words.slice(i).join("").indexOf(term) === 0; });
  }

  function setup() {
    var finder = document.getElementById("finder");
    var input = document.getElementById("robotSearch");
    var count = document.getElementById("finderCount");
    var empty = document.getElementById("finderEmpty");
    var clear = document.getElementById("finderClear");
    var notes = { build: document.getElementById("finderBuild"), lidar: document.getElementById("finderLidar"), stereo: document.getElementById("finderStereo") };
    if (!finder || !input) return;

    var groups = Array.prototype.slice.call(document.querySelectorAll("section.robot-group"));
    var cards = [];
    groups.forEach(function (sec) {
      var title = sec.querySelector("h2");
      var groupName = title ? title.textContent : "";
      Array.prototype.forEach.call(sec.querySelectorAll(".robot-card"), function (card) {
        var parts = [groupName, card.getAttribute("data-tags") || ""];
        Array.prototype.forEach.call(card.querySelectorAll("h3, p, .meta"), function (el) {
          // Not the tag of a robot that cannot be built, or a search for "built" would find it too.
          if (!el.querySelector(".badge-nobuild")) parts.push(el.textContent);
        });
        var canBuild = card.getAttribute("data-build") === "yes";
        if (canBuild) parts.push("build it yourself DIY");
        var text = norm(parts.join(" "));
        // Only the name and the extra words are also searched without spaces. The full text would
        // give false matches: "leg 12 DOF" holds "g1".
        var name = norm(card.querySelector("h3").textContent + " " + (card.getAttribute("data-tags") || ""));
        // "Coming soon" cards can be found, but only robots you can open are counted.
        cards.push({ el: card, group: sec.id, text: text, name: name, soon: card.classList.contains("is-soon"), build: canBuild, lidar: card.hasAttribute("data-lidar"), stereo: card.hasAttribute("data-cameras") });
      });
    });

    function isType(c, t) {
      return t === "all" || c.group === t || (t === "build" && c.build) || (t === "lidar" && c.lidar) || (t === "stereo" && c.stereo);
    }
    var ready = cards.filter(function (c) { return !c.soon; });
    // Type buttons: one per group, one for robots to build, one for LiDAR and one for stereo cameras, with the number of robots in it.
    var buttons = Array.prototype.slice.call(finder.querySelectorAll("[data-type]"));
    buttons.forEach(function (b) {
      var t = b.getAttribute("data-type");
      var n = ready.filter(function (c) { return isType(c, t); }).length;
      var num = document.createElement("span");
      num.className = "type-count";
      num.textContent = String(n);
      b.appendChild(document.createTextNode(" "));
      b.appendChild(num);
    });

    var params = new URLSearchParams(location.search);
    var type = params.get("type") || "all";
    if (!buttons.some(function (b) { return b.getAttribute("data-type") === type; })) type = "all";
    input.value = params.get("q") || "";

    function apply(updateUrl) {
      var terms = norm(input.value).split(/\s+/).filter(Boolean);
      var shown = 0, shownReady = 0, shownSoon = 0;
      cards.forEach(function (c) {
        var ok = isType(c, type) && terms.every(function (t) {
          return c.text.indexOf(t) !== -1 || (squash(t) && startsIn(c.name, squash(t)));
        });
        c.el.hidden = !ok;
        if (ok) { shown++; if (c.soon) shownSoon++; else shownReady++; }
      });
      groups.forEach(function (sec) {
        sec.hidden = !sec.querySelector(".robot-card:not([hidden])");
      });
      buttons.forEach(function (b) {
        b.setAttribute("aria-pressed", b.getAttribute("data-type") === type ? "true" : "false");
      });
      var filtered = type !== "all" || terms.length > 0;
      var text = filtered ? "Showing " + shownReady + " of " + ready.length + " robots" : ready.length + " robots";
      // A "coming soon" card that matches is shown but not counted, so say why it is there.
      if (filtered && shownSoon) text += ", plus " + shownSoon + " coming soon";
      count.textContent = text;
      empty.hidden = shown > 0;
      for (var t in notes) if (notes[t]) notes[t].hidden = type !== t;
      if (updateUrl) {
        var p = new URLSearchParams(location.search);
        if (type === "all") p.delete("type"); else p.set("type", type);
        if (input.value.trim()) p.set("q", input.value.trim()); else p.delete("q");
        var qs = p.toString();
        history.replaceState(null, "", location.pathname + (qs ? "?" + qs : "") + location.hash);
      }
    }

    buttons.forEach(function (b) {
      b.addEventListener("click", function () {
        type = b.getAttribute("data-type");
        apply(true);
      });
    });
    input.addEventListener("input", function () { apply(true); });
    input.addEventListener("keydown", function (e) {
      // Enter closes the phone keyboard; the list is already filtered.
      // On a computer the box keeps focus, so keyboard users stay where they are.
      if (e.key === "Enter" && window.matchMedia && window.matchMedia("(pointer: coarse)").matches) input.blur();
      if (e.key === "Escape" && input.value) {
        e.preventDefault();
        input.value = "";
        apply(true);
      }
    });
    clear.addEventListener("click", function () {
      input.value = "";
      type = "all";
      apply(true);
      input.focus();
    });
    // "/" jumps to the search box, as on many sites, unless you are typing somewhere.
    document.addEventListener("keydown", function (e) {
      var a = document.activeElement;
      var typing = a && (a.tagName === "INPUT" || a.tagName === "TEXTAREA" || a.isContentEditable);
      if (e.key === "/" && !typing && !e.ctrlKey && !e.metaKey && !e.altKey) {
        e.preventDefault();
        input.focus();
      }
    });

    apply(false);
  }

  document.addEventListener("DOMContentLoaded", setup);
})();
