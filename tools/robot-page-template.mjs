// The parts that every robot page shares. tools/build-robot-pages.mjs fills this in with
// the text from robots/<name>/page.html and writes robots/<name>/index.html.
//
// To change something on every robot page (the header, the view options, the footer, a
// script tag), edit it here, then run `node tools/build-robot-pages.mjs` and commit the
// pages it writes. Values from page.html are HTML and go in as they are.
//
// The page is a String.raw template, so backslashes (in the inline script below) stay as
// they are. Only ${...} is filled in.

// "Show reach" button and its panel: only on pages whose config.js has a `reach` entry (the arms).
const REACH_BUTTON = '                <button type="button" class="button-outline is-small" id="showReach" aria-expanded="false" aria-controls="reachPanel">Show reach</button>\n';
const REACH_PANEL = '        <div class="card tool-panel" id="reachPanel" hidden></div>\n';

// "Drag the hand" button (on the 3D view, where the ring is that it shows) and its panel: only on pages whose config.js
// has a `hands` entry (robots with an arm).
const HAND_BUTTON = '              <button type="button" class="button-outline" id="showHand" aria-expanded="false" aria-controls="handPanel">Drag the hand</button>\n';
const handPanel = (two) => `        <div class="card tool-panel" id="handPanel" hidden>
          <h2 class="panel-title">Drag the hand</h2>
          <p class="panel-note">Drag the green ring on ${two ? 'one of the hands, and that whole arm' : 'the hand, and the whole arm'} follows. The page works out how far each joint has to turn. This is called inverse kinematics. The hand moves across the screen, so turn the view to move it another way. The arrow keys work too.</p>
          <p class="panel-note">It keeps to the joint limits and your locks, and it stops before parts hit when that check is on. It sets where the hand is, not which way it points. A real robot also has to mind speed, weight and what is around it.</p>
        </div>
`;

// "LiDAR mode" button (on the 3D view, so it is easy to find on a phone) and its panel: only on pages whose
// config.js has a `lidar` entry (robots that really carry a LiDAR whose model and mount spot the maker publishes).
const LIDAR_BUTTON = '              <button type="button" class="button-outline" id="showLidar" aria-expanded="false" aria-controls="lidarPanel">LiDAR mode</button>\n';
const LIDAR_PANEL = '        <div class="card tool-panel" id="lidarPanel" hidden></div>\n';

// The same for the "Camera mode" button: only on pages whose config.js has a `cameras` entry (robots that really carry
// a stereo camera whose mount spot is published).
const CAMERA_BUTTON = '              <button type="button" class="button-outline" id="showCamera" aria-expanded="false" aria-controls="cameraPanel">Camera mode</button>\n';
const CAMERA_PANEL = '        <div class="card tool-panel" id="cameraPanel" hidden></div>\n';

// The same for the "Drive mode" button: only on pages of robots on wheels that have neither of the two (LeKiwi).
const DRIVE_BUTTON = '              <button type="button" class="button-outline" id="showDrive" aria-expanded="false" aria-controls="drivePanel">Drive mode</button>\n';
const DRIVE_PANEL = `        <div class="card tool-panel" id="drivePanel" hidden>
          <h2 class="panel-title">Drive mode</h2>
          <p class="panel-note">Hold an arrow button on the 3D view to drive, or use the arrow keys (with Shift, left and right slide). The robot stops before it hits something. The room and the speed are made up.</p>
        </div>
`;

// The pose buttons sit above the sliders, or below them with `poses: below` (SO-101).
const POSES_TOP = `        <div class="pose-actions is-top">
          <span class="label">Poses</span>
          <button type="button" class="button" id="resetPose">Reset</button>
          <div class="preset-bar" id="presets"></div>
        </div>
`;
const POSES = POSES_TOP.replace(' is-top', '');
const SLIDERS = `        <div id="sliders"></div>
        <p class="scroll-hint" id="slidersHint" hidden>Scroll the list to see every joint.</p>
`;

/**
 * @param {object} p  one robot page: slug, urdf, reach, hands (how many), lidar, cameras and drive (from config.js), and the
 *   fields from its page.html (see build-robot-pages.mjs for the list)
 * @returns {string}  the whole index.html
 */
export function robotPage(p) {
  return String.raw`<!DOCTYPE html>
<!-- Built by tools/build-robot-pages.mjs from page.html in this folder. Edit page.html, then run that script. -->
<html lang="en" data-theme="light">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <script defer src="https://analytics.ambarishgk.me/script.js" data-website-id="5d77e5c2-dc0c-47ea-a0ef-83235d6d359c" data-exclude-search="true" data-exclude-hash="true"></script>
  <title>${p.title} | Robot Lab</title>
  <meta name="description" content="${p.description}">
  <link rel="canonical" href="https://ambarishgk.me/lab/robots/${p.slug}/">
  <meta property="og:type" content="website">
  <meta property="og:title" content="${p.title} | Robot Lab">
  <meta property="og:description" content="${p.description}">
  <meta property="og:url" content="https://ambarishgk.me/lab/robots/${p.slug}/">
  <meta property="og:image" content="https://ambarishgk.me/lab/assets/img/${p.slug}-card.png">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="theme-color" content="#f5f6fa" media="(prefers-color-scheme: light)">
  <meta name="theme-color" content="#12141a" media="(prefers-color-scheme: dark)">
  <link rel="icon" type="image/svg+xml" href="../../assets/img/favicon.svg">
  <script>
    (function () {
      var s = null;
      try { s = localStorage.getItem('theme'); } catch (_) { }
      if (s === 'dark' || (!s && window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches)) {
        document.documentElement.setAttribute('data-theme', 'dark');
      } else {
        document.documentElement.setAttribute('data-theme', 'light');
      }
      // ?embed=1 shows only the 3D view (for an iframe), ?theme= picks the colors.
      try {
        var q = new URLSearchParams(location.search);
        if (q.get('embed') === '1') document.documentElement.classList.add('is-embed');
        var t = q.get('theme');
        if (t === 'dark' || t === 'light') document.documentElement.setAttribute('data-theme', t);
      } catch (_) { }
    })();
  </script>
  <!-- Start the robot model download now, while the page code loads. -->
  <link rel="preload" href="../../${p.urdf}" as="fetch" crossorigin id="urdfPreload">
  <script>
    (function () {
      var l = document.getElementById('urdfPreload');
      if (!l || !window.fetch) return;
      fetch(l.href).then(function (r) { return r.ok ? r.text() : ''; }).then(function (t) {
        var seen = {}, re = /filename="([^"]+\.glb)"/g, m;
        while ((m = re.exec(t))) {
          var u = new URL(m[1], l.href).href;
          if (seen[u]) continue;
          seen[u] = 1;
          var p = document.createElement('link');
          p.rel = 'preload'; p.as = 'fetch'; p.crossOrigin = 'anonymous'; p.href = u;
          document.head.appendChild(p);
        }
      }).catch(function () { });
    })();
  </script>
  <link rel="preload" href="../../vendor/inter/inter-latin-wght-normal.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="stylesheet" href="../../assets/css/site.css">
  <link rel="stylesheet" href="../../assets/css/robot.css">
  <link rel="modulepreload" href="../../vendor/lab-vendor.min.js">
  <link rel="modulepreload" href="../../assets/js/robot-viewer.js">
  <link rel="modulepreload" href="../../assets/js/viewer-format.js">
  <link rel="modulepreload" href="../../assets/js/viewer-stage.js">
  <link rel="modulepreload" href="../../assets/js/viewer-blink.js">
  <link rel="modulepreload" href="../../assets/js/viewer-paths.js">
  <link rel="modulepreload" href="../../assets/js/viewer-tags.js">
  <link rel="modulepreload" href="../../assets/js/viewer-drag.js">
  <link rel="modulepreload" href="../../assets/js/collision.js">
  <link rel="modulepreload" href="../../assets/js/motion.js">
  <link rel="modulepreload" href="../../assets/js/share.js">
  <link rel="modulepreload" href="../../assets/js/panels.js">
  <link rel="modulepreload" href="../../assets/js/show-me.js">
  <link rel="modulepreload" href="../../assets/js/robot-page.js">
  <script src="../../assets/js/site.js" defer></script>
</head>
<body>
  <a class="skip-link" href="#content">Skip to content</a>
  <header class="site-header">
    <a class="logo" href="../../">AGK<span>Lab</span></a>
    <nav class="site-nav" id="nav" aria-label="Main">
      <a href="../../">Robots</a>
      <a href="../../about.html">About</a>
      <a href="https://ambarishgk.me/">Portfolio ↗</a>
    </nav>
    <div class="right-ctas">
      <button class="theme-toggle" id="themeToggle" type="button" aria-label="Current theme: Light. Switch to dark">🌞</button>
      <button class="menu-toggle" type="button" aria-label="Toggle navigation" aria-controls="nav" aria-expanded="false">☰</button>
    </div>
  </header>

  <main id="content">
    <p class="crumbs"><a href="../../">Robots</a> / <a href="../../#${p.group.toLowerCase()}">${p.group}</a> / ${p.name}</p>
    <div class="robot-head">
      <h1>${p.heading}</h1>
      <p>${p.intro}</p>
      <p class="lidar-note"><span class="badge ${p.canBuild ? 'badge-build' : 'badge-nobuild'}">${p.canBuild ? 'Can be built' : 'Cannot be built'}</span> ${p.buildNote}${p.canBuild ? ' <a href="#build">Build it yourself</a>' : ''}</p>
${p.lidarNote ? `      <p class="lidar-note"><span class="badge badge-lidar">LiDAR</span> ${p.lidarNote}</p>\n` : ''}${p.cameraNote ? `      <p class="lidar-note"><span class="badge badge-lidar">Stereo camera</span> ${p.cameraNote}</p>\n` : ''}    </div>

    <div class="robot-layout">
      <div class="viewer-col">
        <details class="card view-options" id="viewOptions" open>
          <summary>View options and tools</summary>
          <div class="view-options-body">
            <div class="opt-row" role="group" aria-label="View options">
              <label class="check"><input type="checkbox" id="blockCollisions" checked> ${p.collisionLabel}</label>
              <label class="check"><input type="checkbox" id="showNumbers"${p.numbersOff ? '' : ' checked'}> ${p.numbersLabel}</label>
              <label class="check"><input type="checkbox" id="showFloor"> ${p.floorLabel}</label>
              <label class="check"><input type="checkbox" id="dragParts"> Drag a part of the robot to move its joint</label>
            </div>
            <div class="opt-row opt-actions">
              <div class="opt-group" id="viewButtons" role="group" aria-label="Camera view">
                <span class="opt-label">View</span>
                <button type="button" class="button-outline is-small" data-view="front">Front</button>
                <button type="button" class="button-outline is-small" data-view="side">Side</button>
                <button type="button" class="button-outline is-small" data-view="top">Top</button>
                <button type="button" class="button-outline is-small" data-view="under" id="viewUnder">Under</button>
              </div>
              <div class="opt-group" role="group" aria-label="Share">
                <span class="opt-label">Share</span>
                <button type="button" class="button-outline is-small" id="copyLink">Copy link</button>
                <button type="button" class="button-outline is-small" id="showEmbed" aria-expanded="false" aria-controls="embedPanel">Embed code</button>
              </div>
              <div class="opt-group" role="group" aria-label="Try">
                <span class="opt-label">Try</span>
                <button type="button" class="button-outline is-small" id="showTeach" aria-expanded="false" aria-controls="teachPanel">Teach mode</button>
                <button type="button" class="button-outline is-small" id="showPad" aria-expanded="false" aria-controls="padPanel">Game controller</button>
${p.reach ? REACH_BUTTON : ''}              </div>
              <span class="share-status" id="shareStatus" role="status" aria-live="polite"></span>
            </div>
          </div>
        </details>
        <script>
          // On a phone the options start folded, so the robot comes first. On a computer they stay open.
          (function () {
            var box = document.getElementById('viewOptions'), phone = window.matchMedia('(max-width: 860px)');
            function fit() { box.open = !phone.matches; }
            fit();
            phone.addEventListener('change', fit);
          })();
        </script>
        <div class="card share-panel" id="embedPanel" hidden>
          <label for="embedCode">Paste this code into a web page to show this robot, in this pose, on your own site.</label>
          <textarea id="embedCode" rows="3" readonly spellcheck="false"></textarea>
          <button type="button" class="button is-small" id="copyEmbed">Copy code</button>
        </div>
        <div class="card viewer" id="viewport">
          <img class="viewer-poster" src="../../assets/img/${p.slug}-card.webp" width="800" height="600" alt="" decoding="async">
          <div class="viewer-status" id="status" role="status" aria-live="polite">Loading model…</div>
          <noscript><div class="viewer-status">The 3D view needs JavaScript.</div></noscript>
          <div class="viewer-note" id="viewerNote" role="status" aria-live="polite" hidden></div>
          <div class="viewer-bar">
            <span class="viewer-hint"><span class="hint-long">Drag to turn · Pinch or scroll to zoom · Two fingers or right-drag to pan</span><span class="hint-short">Drag to turn · Pinch to zoom</span></span>
            <span class="viewer-actions">
              <button type="button" class="button-outline" id="playMotion" hidden><span aria-hidden="true">▶</span> Play motion</button>
${p.hands ? HAND_BUTTON : ''}${p.lidar ? LIDAR_BUTTON : ''}${p.cameras ? CAMERA_BUTTON : ''}${p.drive ? DRIVE_BUTTON : ''}              <button type="button" class="button-outline" id="resetView">Reset view</button>
            </span>
          </div>
        </div>
        <div class="card tool-panel" id="teachPanel" hidden></div>
        <div class="card tool-panel" id="padPanel" hidden></div>
${p.hands ? handPanel(p.hands > 1) : ''}${p.reach ? REACH_PANEL : ''}${p.lidar ? LIDAR_PANEL : ''}${p.cameras ? CAMERA_PANEL : ''}${p.drive ? DRIVE_PANEL : ''}      </div>

      <section class="card controls" aria-labelledby="joints-title">
        <h2 id="joints-title">Joints <span class="dof-badge" id="dofCount">${p.dof}</span></h2>
        <p class="dof-note">${p.dofNote}</p>
${p.posesBelow ? SLIDERS + POSES : POSES_TOP + SLIDERS}      </section>
    </div>

    <div class="info-grid">
${p.info}    </div>
  </main>
  <script type="module">
    import config from './config.js';
    import { startRobotPage } from '../../assets/js/robot-page.js';
${p.lidar || p.cameras || p.drive ? "    import { addRoom } from '../../assets/js/room.js';\n    startRobotPage(config, addRoom);" : '    startRobotPage(config);'}
  </script>

  <footer class="site-footer">
    <p>The robot models on this site are shared under open licenses. Each robot page credits the original project and its license.</p>
    <p>&copy; <span id="year">2026</span> Ambarish G K · <a href="https://ambarishgk.me/">ambarishgk.me</a></p>
    <p>AI agents may read and cite this site. Do not use its text to train AI models. The code and the robot models keep their own licenses.</p>
  </footer>
</body>
</html>
`;
}
