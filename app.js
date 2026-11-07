/* SmartCiti.X WorldForge — agi.lease VR entry scene.
 * Vendored three.js (r160 UMD, vendor/three.min.js) magic-window scene.
 * IWSDK-PATTERNED only: follows IWSDK interaction patterns (orbit/gaze-style
 * tap selection, waypoint flyover, WebXR session entry). It does NOT import
 * @iwsdk/core and is NOT built with IWSDK.
 * Performance budget for mobile GPUs: 1 instanced building mesh (~48),
 * 1 instanced path-marker mesh, ground, gate, orb, plus 11 sim markers,
 * 8 district markers, 9 advisor orbs, 24 instanced bollards and a gate
 * stoop (all small, shared materials). Pixel ratio capped
 * (2 desktop, 1.5 on coarse-pointer devices). No textures, no external assets.
 * Sim / district / advisor names come from the Trade Craft Academy spec
 * (ACP v3.2) and the Holodeck fabric (my-fabric/holodeck.json): 11 sims,
 * 8 districts / 111 halls, 9 scripted advisors answering 35 questions.
 */
(function () {
  'use strict';

  var canvas = document.getElementById('scene');
  var statusEl = document.getElementById('scene-status');
  var fallbackEl = document.getElementById('webgl-fallback');
  var modeHint = document.getElementById('mode-hint');
  var vrBtn = document.getElementById('enter-vr');
  var vrStatus = document.getElementById('vr-status');
  var districtCard = document.getElementById('district-card');
  var districtName = document.getElementById('district-name');
  var districtText = document.getElementById('district-text');

  var isCoarse = window.matchMedia('(pointer: coarse)').matches;
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function setStatus(msg) {
    // Write into the status pill's BODY only — its minimise/close
    // controls live beside it and must survive status updates.
    var t = statusEl && statusEl.querySelector('.panel-body');
    if (t) t.textContent = msg; else if (statusEl) statusEl.textContent = msg;
  }

  /* ---- UI controls (VR fix 2026-11-07): every panel gets close (×),
     minimise (–, collapsed header bar), and size cycle (⤢ S/M/L);
     a global Hide-UI toggle (button + H key) hides all panels at once
     for a clear view, leaving a minimal restore bar visible.
     DOM panels only — in an immersive-VR session the browser does not
     render these DOM panels, so nothing changes there.
     Runs before the WebGL check so the controls also work on the
     no-WebGL fallback path. ---- */
  var SIZES = ['ui-size-s', 'ui-size-m', 'ui-size-l'];
  var hideAllBtn = document.getElementById('ui-hide-all');
  var restoreBar = document.getElementById('ui-restore-bar');
  var uiPanels = Array.prototype.slice.call(document.querySelectorAll('[data-ui-panel]'));
  function panelLabel(p) { return p.getAttribute('data-panel-label') || p.id || 'Panel'; }
  function syncRestoreBar() {
    if (!restoreBar) return;
    var closed = uiPanels.filter(function (p) { return p.classList.contains('is-hidden'); });
    var allHidden = document.body.classList.contains('ui-all-hidden');
    restoreBar.innerHTML = '';
    if (!closed.length && !allHidden) { restoreBar.hidden = true; return; }
    restoreBar.hidden = false;
    if (allHidden) {
      var showAll = document.createElement('button');
      showAll.type = 'button'; showAll.className = 'restore-all';
      showAll.textContent = 'Show all panels';
      showAll.addEventListener('click', showAllPanels);
      restoreBar.appendChild(showAll);
    }
    closed.forEach(function (p) {
      var b = document.createElement('button');
      b.type = 'button'; b.textContent = 'Show: ' + panelLabel(p);
      b.addEventListener('click', function () { showPanel(p); });
      restoreBar.appendChild(b);
    });
  }
  function closePanel(p) {
    p.classList.add('is-hidden'); p.hidden = true; syncRestoreBar();
  }
  function showPanel(p) {
    p.classList.remove('is-hidden'); p.classList.remove('is-collapsed');
    p.hidden = false; // an explicit Show always unhides, whatever hid it before
    var minBtn = p.querySelector('[data-ui-min]');
    if (minBtn) minBtn.textContent = '–';
    syncRestoreBar();
  }
  function showAllPanels() {
    document.body.classList.remove('ui-all-hidden');
    if (hideAllBtn) { hideAllBtn.textContent = '👁 Hide UI (H)'; hideAllBtn.setAttribute('aria-pressed', 'false'); }
    uiPanels.forEach(function (p) { if (p.classList.contains('is-hidden')) showPanel(p); });
    syncRestoreBar();
  }
  function hideAllPanels() {
    document.body.classList.add('ui-all-hidden');
    if (hideAllBtn) { hideAllBtn.textContent = '👁 Show UI (H)'; hideAllBtn.setAttribute('aria-pressed', 'true'); }
    syncRestoreBar();
  }
  function toggleAllUi() {
    if (document.body.classList.contains('ui-all-hidden')) showAllPanels(); else hideAllPanels();
  }
  function initUiPanels() {
    uiPanels.forEach(function (p) {
      var sizeBtn = p.querySelector('[data-ui-size]');
      if (sizeBtn) sizeBtn.addEventListener('click', function () {
        var cur = SIZES.findIndex(function (s) { return p.classList.contains(s); });
        SIZES.forEach(function (s) { p.classList.remove(s); });
        p.classList.add(SIZES[(cur + 1) % SIZES.length]);
      });
      var minBtn = p.querySelector('[data-ui-min]');
      if (minBtn) minBtn.addEventListener('click', function () {
        var collapsed = p.classList.toggle('is-collapsed');
        minBtn.textContent = collapsed ? '+' : '–';
        minBtn.setAttribute('aria-label', (collapsed ? 'Expand ' : 'Minimise ') + panelLabel(p) + ' panel');
      });
      var closeBtn = p.querySelector('[data-ui-close]');
      if (closeBtn) closeBtn.addEventListener('click', function () { closePanel(p); });
    });
    if (hideAllBtn) hideAllBtn.addEventListener('click', toggleAllUi);
    window.addEventListener('keydown', function (e) {
      if (e.target && /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
      if (e.key === 'h' || e.key === 'H') toggleAllUi();
    });
    syncRestoreBar();
  }
  initUiPanels();

  /* ---------- WebGL availability: honest fallback, never a blank page ---------- */
  var gl = null;
  try { gl = canvas.getContext('webgl2') || canvas.getContext('webgl'); } catch (e) { gl = null; }
  if (!gl || typeof THREE === 'undefined') {
    canvas.hidden = true;
    fallbackEl.hidden = false;
    setStatus('3-D preview unavailable — WebGL not started on this device.');
    initVrButton(null);
    initSteps(null);
    initModePills();
    return;
  }

  /* ---------- Renderer / scene ---------- */
  var renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, powerPreference: 'low-power' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isCoarse ? 1.5 : 2));
  renderer.xr.enabled = true;

  var scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0a1210);
  scene.fog = new THREE.Fog(0x0a1210, 55, 130);

  var camera = new THREE.PerspectiveCamera(55, 1, 0.1, 300);
  var HOME = { pos: new THREE.Vector3(26, 20, 34), target: new THREE.Vector3(0, 3, 0) };
  camera.position.copy(HOME.pos);

  scene.add(new THREE.HemisphereLight(0xdfeee6, 0x1a241f, 0.9));
  var sun = new THREE.DirectionalLight(0xffffff, 1.1);
  sun.position.set(30, 50, 20);
  scene.add(sun);

  /* Ground */
  var ground = new THREE.Mesh(
    new THREE.PlaneGeometry(140, 140),
    new THREE.MeshStandardMaterial({ color: 0x14201a, roughness: 1 })
  );
  ground.rotation.x = -Math.PI / 2;
  scene.add(ground);

  /* City: one InstancedMesh, 48 buildings, district tint by quadrant.
   * District names come from the live agi.lease page itself:
   * "industry hubs, NOLA, SF Bay, and DAO worlds". */
  var DISTRICTS = [
    { name: 'Industry Hubs', text: 'Training worlds built on real industry hubs — one of the 544 Earth training worlds.' },
    { name: 'NOLA', text: 'New Orleans training worlds — one of the 544 Earth training worlds on real maps.' },
    { name: 'SF Bay', text: 'San Francisco Bay training worlds — one of the 544 Earth training worlds on real maps.' },
    { name: 'DAO Worlds', text: 'DAO-governed worlds with ROS 2 robots — one of the 544 Earth training worlds.' }
  ];
  function districtFor(x, z) {
    if (x >= 0 && z >= 0) return DISTRICTS[0];
    if (x < 0 && z >= 0) return DISTRICTS[1];
    if (x < 0 && z < 0) return DISTRICTS[2];
    return DISTRICTS[3];
  }

  var COUNT = 48;
  var geo = new THREE.BoxGeometry(1, 1, 1);
  var mat = new THREE.MeshStandardMaterial({ roughness: 0.85, metalness: 0.1 });
  var city = new THREE.InstancedMesh(geo, mat, COUNT);
  var dummy = new THREE.Object3D();
  var tint = new THREE.Color();
  var palette = [0x2e6f5c, 0x3a7d68, 0x275a4c, 0x4a8a70];
  var spots = [];
  var i, gx, gz, h;
  for (i = 0; i < COUNT; i++) {
    gx = ((i % 8) - 3.5) * 9 + (Math.random() - 0.5) * 2;
    gz = (Math.floor(i / 8) - 2.5) * 9 + (Math.random() - 0.5) * 2;
    if (Math.abs(gx) < 7 && Math.abs(gz) < 7) { gx += gx >= 0 ? 7 : -7; } // keep the plaza clear
    h = 3 + Math.random() * 12;
    dummy.position.set(gx, h / 2, gz);
    dummy.scale.set(4 + Math.random() * 2, h, 4 + Math.random() * 2);
    dummy.updateMatrix();
    city.setMatrixAt(i, dummy.matrix);
    tint.setHex(palette[i % palette.length]);
    city.setColorAt(i, tint);
    spots.push({ x: gx, z: gz });
  }
  city.instanceMatrix.needsUpdate = true;
  if (city.instanceColor) city.instanceColor.needsUpdate = true;
  scene.add(city);

  /* Guide path: instanced glowing markers from plaza to the gate */
  var MARKERS = 24;
  var markerGeo = new THREE.SphereGeometry(0.35, 10, 8);
  var markerMat = new THREE.MeshBasicMaterial({ color: 0xf2b544 });
  var path = new THREE.InstancedMesh(markerGeo, markerMat, MARKERS);
  for (i = 0; i < MARKERS; i++) {
    var t = i / (MARKERS - 1);
    dummy.position.set(-26 + t * 52, 0.6 + Math.sin(t * Math.PI) * 0.4, 6 - t * 26);
    dummy.scale.setScalar(1);
    dummy.updateMatrix();
    path.setMatrixAt(i, dummy.matrix);
  }
  path.instanceMatrix.needsUpdate = true;
  scene.add(path);

  /* Holodeck gate: glowing ring at the end of the path */
  var gate = new THREE.Mesh(
    new THREE.TorusGeometry(5, 0.45, 12, 48),
    new THREE.MeshBasicMaterial({ color: 0x43c59e })
  );
  gate.position.set(26, 5, -20);
  gate.rotation.y = Math.PI / 4;
  scene.add(gate);
  var gateLight = new THREE.PointLight(0x43c59e, 12, 30);
  gateLight.position.set(26, 5, -18);
  scene.add(gateLight);

  /* Guide orb: bobs above the plaza, pulses when "Meet the guide" runs */
  var orb = new THREE.Mesh(
    new THREE.SphereGeometry(1.1, 24, 18),
    new THREE.MeshBasicMaterial({ color: 0xf2b544 })
  );
  orb.position.set(0, 6, 0);
  scene.add(orb);
  var orbLight = new THREE.PointLight(0xf2b544, 10, 25);
  orbLight.position.copy(orb.position);
  scene.add(orbLight);

  /* ---------- Tappable markers: sims, districts, advisors ---------- */
  var pickables = [];
  function showCard(title, text) {
    districtName.textContent = title;
    districtText.textContent = text;
    // Tapping a marker re-opens the card if it was closed on its own;
    // it does not override a global Hide-UI.
    if (!document.body.classList.contains('ui-all-hidden')) showPanel(districtCard);
    else { districtCard.classList.remove('is-hidden', 'is-collapsed'); districtCard.hidden = false; syncRestoreBar(); }
  }

  /* The 11 simulator seats — cyan octahedra in a ring on the plaza, the
   * Simulator Yard at the centre of the Holodeck. Each has a scripted
   * reference operator; boom lift and overhead crane have in-headset
   * control mapping. */
  var SIMS = [
    { name: 'Tower Crane Lift', kind: 'machine' },
    { name: 'Excavator Trench Cut', kind: 'machine' },
    { name: 'Forklift Yard Run', kind: 'driving' },
    { name: 'Weld Bead Run', kind: 'process' },
    { name: 'Scaffold Bay Build', kind: 'process' },
    { name: 'Rigging Signal Call', kind: 'process' },
    { name: 'Load Chart Judgment', kind: 'process' },
    { name: 'Pressure Washer Surface Clean', kind: 'process' },
    { name: 'Airless Paint Sprayer Finish', kind: 'process' },
    { name: 'Boom Lift Basket Work', kind: 'machine' },
    { name: 'Overhead Crane Shop Move', kind: 'machine' }
  ];
  var simGeo = new THREE.OctahedronGeometry(0.7);
  var simMat = new THREE.MeshBasicMaterial({ color: 0x43c59e });
  SIMS.forEach(function (s, idx) {
    var a = (idx / SIMS.length) * Math.PI * 2;
    var m = new THREE.Mesh(simGeo, simMat);
    m.position.set(Math.sin(a) * 5, 0.9, Math.cos(a) * 5);
    var extra = (s.name === 'Boom Lift Basket Work' || s.name === 'Overhead Crane Shop Move')
      ? ' In-headset control mapping.' : '';
    m.userData.title = s.name;
    m.userData.text = 'A ' + s.kind + ' seat in the Simulator Yard at the centre of the Holodeck — an operable training seat with a scripted reference operator.' + extra;
    scene.add(m);
    pickables.push(m);
  });

  /* The 8 Holodeck districts — gold spheres ringing the Holodeck gate.
   * Each hall is a model built from its real room plan; rooms are tinted
   * by skill strand. Cyan course strip = real training stations back the
   * course (11 halls); amber = draft outline (100 halls). */
  var HOLODECK_DISTRICTS = [
    { name: 'Structural District', halls: 12 },
    { name: 'Envelope & Finish District', halls: 21 },
    { name: 'Building Systems District', halls: 18 },
    { name: 'Energy & Utilities District', halls: 17 },
    { name: 'Earthworks & Plant District', halls: 12 },
    { name: 'Heavy Industry District', halls: 10 },
    { name: 'Transport & Mobility District', halls: 10 },
    { name: 'Survey, Safety & Environment District', halls: 11 }
  ];
  var distGeo = new THREE.SphereGeometry(0.8, 16, 12);
  var distMat = new THREE.MeshBasicMaterial({ color: 0xe8c85a });
  HOLODECK_DISTRICTS.forEach(function (d, idx) {
    var a = (idx / HOLODECK_DISTRICTS.length) * Math.PI * 2;
    var m = new THREE.Mesh(distGeo, distMat);
    m.position.set(26 + Math.sin(a) * 8, 1.4, -20 + Math.cos(a) * 8);
    m.userData.title = d.name;
    m.userData.text = 'One of the 8 Holodeck districts — ' + d.halls + ' union halls. Each hall is a model built from its real room plan; rooms are tinted by skill strand.';
    scene.add(m);
    pickables.push(m);
  });

  /* The 9 scripted advisors — green orbs lining the guide path. An advisor
   * is a scripted guide, not an instructor and not an AI: no model runs
   * behind one. Between them they answer exactly 35 questions; answers are
   * say (written, cited) or read (bound to a live record). 21 of the 35
   * topics carry no words. Advisors are not scored. */
  var ADVISORS = [
    { name: 'Orientation guide', room: 'hall door', ask: '“What is this hall?”' },
    { name: 'Safety steward', room: 'safety room', ask: 'PPE, hazards, light, air, noise — “Can I refuse the work?”' },
    { name: 'Crib keeper', room: 'tools room', ask: 'Stands in the tools room.' },
    { name: 'Layout hand', room: 'layout room', ask: 'Control points.' },
    { name: 'Inspector', room: 'inspection room', ask: '“Can I talk my way to a pass?”' },
    { name: 'Foreman', room: 'coordination room', ask: 'Shift brief, walkaround, hand-offs.' },
    { name: 'Records clerk', room: 'documentation room', ask: 'Progress, certification, school partners.' },
    { name: 'Operator', room: 'the running seat’s own yard', ask: 'Task, controls, gauges, rubric, walkaround, reference procedure.' },
    { name: 'Dispatcher', room: 'campus green', ask: 'Campus districts, other campuses, nearby anchors; 10- and 15-minute walk bands (800 m / 1,200 m).' }
  ];
  var advGeo = new THREE.SphereGeometry(0.45, 14, 10);
  var advMat = new THREE.MeshBasicMaterial({ color: 0x2fbf71 });
  ADVISORS.forEach(function (adv, idx) {
    var t = (idx + 0.5) / ADVISORS.length;
    var px = -26 + t * 52, pz = 6 - t * 26;
    var m = new THREE.Mesh(advGeo, advMat);
    m.position.set(px + 0.98, 1.0, pz + 1.97); // offset beside the amber path
    m.userData.title = adv.name;
    m.userData.text = 'Scripted advisor — ' + adv.room + '. ' + adv.ask;
    scene.add(m);
    pickables.push(m);
  });

  /* Building-kit street furniture: bollards lining the guide path and an
   * entrance stoop at the Holodeck gate. Bollard and Entrance stoop are
   * two of the kit's 18 pieces (43 primitives, 556 triangles total). */
  var bollardGeo = new THREE.CylinderGeometry(0.18, 0.22, 0.9, 8);
  var bollardMat = new THREE.MeshStandardMaterial({ color: 0x3a4450, roughness: 0.8 });
  var bollards = new THREE.InstancedMesh(bollardGeo, bollardMat, 24);
  for (i = 0; i < 12; i++) {
    var s = i / 11;
    var bx = -26 + s * 52, bz = 6 - s * 26;
    dummy.position.set(bx + 0.98, 0.45, bz + 1.97);
    dummy.scale.setScalar(1);
    dummy.updateMatrix();
    bollards.setMatrixAt(i * 2, dummy.matrix);
    dummy.position.set(bx - 0.98, 0.45, bz - 1.97);
    dummy.updateMatrix();
    bollards.setMatrixAt(i * 2 + 1, dummy.matrix);
  }
  bollards.instanceMatrix.needsUpdate = true;
  scene.add(bollards);
  var stoop = new THREE.Mesh(
    new THREE.BoxGeometry(3, 0.5, 2),
    new THREE.MeshStandardMaterial({ color: 0x8a8f98, roughness: 0.9 })
  );
  stoop.position.set(26, 0.25, -20);
  scene.add(stoop);

  /* ---------- Camera: orbit + zoom + tweened waypoints ---------- */
  var orbit = { theta: 0.65, phi: 1.05, radius: 46, target: HOME.target.clone() };
  var tween = null; // {fromPos,toPos,fromTg,toTg,start,dur}
  var autoRotate = !reduceMotion;
  var clock = new THREE.Clock();

  function applyOrbit() {
    var sp = Math.sin(orbit.phi), cp = Math.cos(orbit.phi);
    camera.position.set(
      orbit.target.x + orbit.radius * sp * Math.sin(orbit.theta),
      orbit.target.y + orbit.radius * cp,
      orbit.target.z + orbit.radius * sp * Math.cos(orbit.theta)
    );
    camera.lookAt(orbit.target);
  }
  function flyTo(pos, target, durMs) {
    tween = {
      fromPos: camera.position.clone(), toPos: pos.clone(),
      fromTg: orbit.target.clone(), toTg: target.clone(),
      start: performance.now(), dur: durMs || 2200
    };
    autoRotate = false;
  }
  function ease(k) { return k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2; }

  /* Pointer controls: drag orbits, pinch zooms, short tap raycasts.
   * Pointer events cover mouse + touch with one code path. */
  var pointers = new Map();
  var downAt = null, downMoved = 0, pinchD0 = 0;
  canvas.addEventListener('pointerdown', function (e) {
    canvas.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.size === 1) { downAt = { x: e.clientX, y: e.clientY, t: performance.now() }; downMoved = 0; }
    if (pointers.size === 2) {
      var p = Array.from(pointers.values());
      pinchD0 = Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y);
    }
    tween = null; autoRotate = false;
  });
  canvas.addEventListener('pointermove', function (e) {
    if (!pointers.has(e.pointerId)) return;
    var prev = pointers.get(e.pointerId);
    var dx = e.clientX - prev.x, dy = e.clientY - prev.y;
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.size === 1) {
      downMoved += Math.abs(dx) + Math.abs(dy);
      orbit.theta -= dx * 0.005;
      orbit.phi = Math.min(1.45, Math.max(0.35, orbit.phi - dy * 0.004));
    } else if (pointers.size === 2) {
      var p = Array.from(pointers.values());
      var d = Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y);
      if (pinchD0 > 0) orbit.radius = Math.min(90, Math.max(14, orbit.radius * (pinchD0 / d)));
      pinchD0 = d;
    }
  });
  function endPointer(e) {
    if (pointers.has(e.pointerId)) pointers.delete(e.pointerId);
    if (downAt && performance.now() - downAt.t < 400 && downMoved < 12) tapAt(e);
    if (pointers.size === 0) downAt = null;
  }
  canvas.addEventListener('pointerup', endPointer);
  canvas.addEventListener('pointercancel', function (e) { pointers.delete(e.pointerId); downAt = null; });
  canvas.addEventListener('wheel', function (e) {
    e.preventDefault();
    orbit.radius = Math.min(90, Math.max(14, orbit.radius + e.deltaY * 0.03));
    tween = null; autoRotate = false;
  }, { passive: false });

  /* Tap: raycast the markers first (sims / districts / advisors), then
   * the city, and show the info card. */
  var raycaster = new THREE.Raycaster();
  var ndc = new THREE.Vector2();
  function tapAt(e) {
    var r = canvas.getBoundingClientRect();
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    raycaster.setFromCamera(ndc, camera);
    var markerHit = raycaster.intersectObjects(pickables, false)[0];
    if (markerHit) {
      showCard(markerHit.object.userData.title, markerHit.object.userData.text);
      return;
    }
    var hit = raycaster.intersectObject(city, false)[0];
    if (hit) {
      var d = districtFor(hit.point.x, hit.point.z);
      showCard(d.name, d.text);
    }
  }
  // The district card's × button is wired by initUiPanels (data-ui-close);
  // tapping a marker re-opens the card via showCard.

  /* ---------- Guided steps ---------- */
  function markStep(n) {
    document.querySelectorAll('.step').forEach(function (el) { el.classList.remove('is-active'); });
    var el = document.getElementById('step-' + n);
    if (el) el.classList.add('is-active');
  }
  function initSteps(rendererRef) {
    document.querySelectorAll('[data-step]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var n = btn.getAttribute('data-step');
        markStep(n);
        if (!rendererRef) return; // WebGL unavailable: steps still mark, scene just isn't there
        if (n === '1') {
          // Flyover: high sweep across the city, ending at home.
          flyTo(new THREE.Vector3(-34, 30, 30), new THREE.Vector3(0, 4, -6), 3200);
          setTimeout(function () { flyTo(HOME.pos, HOME.target, 2600); }, 3400);
          setStatus('Flyover: industry hubs → NOLA → SF Bay → DAO worlds.');
        } else if (n === '2') {
          flyTo(new THREE.Vector3(6, 8, 12), new THREE.Vector3(0, 6, 0), 1800);
          orb.scale.setScalar(1.6);
          setTimeout(function () { orb.scale.setScalar(1); }, 2200);
          setStatus('Guide orb: follow the amber markers to the green Holodeck gate.');
          showCard('Your guide', 'The amber orb marks the path through the city and waits at the Holodeck gate. Step 3 walks you through.');
        }
      });
    });
  }
  initSteps(renderer);

  /* ---------- Mode pills ---------- */
  function initModePills() {
    var hints = {
      desktop: 'Desktop: drag to orbit · scroll to zoom · click a building to identify its district.',
      mobile: 'Mobile: one finger drags to look · pinch zooms · tap a building to identify its district.',
      vr: 'VR headset: open this page in the headset browser and tap Enter VR below.'
    };
    document.querySelectorAll('.pill').forEach(function (pill) {
      pill.addEventListener('click', function () {
        document.querySelectorAll('.pill').forEach(function (p) { p.classList.remove('is-active'); });
        pill.classList.add('is-active');
        modeHint.textContent = hints[pill.getAttribute('data-mode')] || hints.desktop;
        var target = document.getElementById('mode-' + pill.getAttribute('data-mode'));
        if (target) {
          // If the mode card's section was closed, re-open it before scrolling to it.
          var section = target.closest('[data-ui-panel]');
          if (section && section.classList.contains('is-hidden')) showPanel(section);
          target.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'nearest' });
        }
      });
    });
  }
  initModePills();

  /* ---------- WebXR entry (honest capability check) ---------- */
  function initVrButton(rendererRef) {
    if (!vrBtn) return;
    function unsupported(msg) {
      vrStatus.textContent = msg;
      vrBtn.disabled = true;
      vrBtn.textContent = 'VR not available here';
    }
    if (!rendererRef) { unsupported('VR needs WebGL, which this device could not start. Use the desktop or mobile tour instead.'); return; }
    if (!('xr' in navigator)) { unsupported('This browser does not expose WebXR. Open this page in a headset browser (e.g. on Quest) to enter VR.'); return; }
    navigator.xr.isSessionSupported('immersive-vr').then(function (ok) {
      if (!ok) { unsupported('No immersive-VR headset was detected on this device. The desktop and mobile tours above work now.'); return; }
      vrStatus.textContent = 'Headset detected — ready. Tap Enter VR to step in.';
      vrBtn.addEventListener('click', function () {
        navigator.xr.requestSession('immersive-vr', { optionalFeatures: ['local-floor', 'bounded-floor'] })
          .then(function (session) {
            vrStatus.textContent = 'In VR — look around the entry scene. Exit from the headset menu to return.';
            rendererRef.xr.setSession(session);
            session.addEventListener('end', function () {
              vrStatus.textContent = 'Back on the flat screen — welcome back.';
            });
          })
          .catch(function () {
            vrStatus.textContent = 'The VR session could not start. You can still use the desktop or mobile tour.';
          });
      });
    }).catch(function () {
      unsupported('WebXR check failed on this device. The desktop and mobile tours above work now.');
    });
  }
  initVrButton(renderer);

  /* ---------- Resize + render loop ---------- */
  function resize() {
    var w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  window.addEventListener('resize', resize);
  resize();
  applyOrbit();
  setStatus(isCoarse ? 'World loaded — drag to look, tap a building to identify it.' : 'World loaded — drag to orbit, scroll to zoom.');

  var paused = false;
  document.addEventListener('visibilitychange', function () { paused = document.hidden; });

  renderer.setAnimationLoop(function () {
    if (paused) return;
    var dt = Math.min(clock.getDelta(), 0.05);
    var t = clock.elapsedTime;
    if (tween) {
      var k = Math.min(1, (performance.now() - tween.start) / tween.dur);
      var e = ease(k);
      camera.position.lerpVectors(tween.fromPos, tween.toPos, e);
      orbit.target.lerpVectors(tween.fromTg, tween.toTg, e);
      camera.lookAt(orbit.target);
      if (k >= 1) tween = null;
    } else {
      if (autoRotate) orbit.theta += dt * 0.03;
      applyOrbit();
    }
    orb.position.y = 6 + Math.sin(t * 1.2) * 0.5;
    orbLight.position.copy(orb.position);
    gate.rotation.z = t * 0.25;
    renderer.render(scene, camera);
  });
})();
