import * as THREE from "./vendor/three.module.js";

const ru = document.documentElement.lang === "ru";
const motionButton = document.querySelector("#motion");
const helloButton = document.querySelector("#hello");
const status = document.querySelector("#scene-status");
const greeting = document.querySelector("#greeting");
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
let paused = reduced.matches;
let renderer;
function fallback(error) {
  document.body.classList.add("static-mode");
  document.body.classList.remove("ready");
  status.hidden = false;
  status.textContent = status.dataset.fallback;
  motionButton.hidden = true;
  helloButton.hidden = true;
  if (error) console.warn("Illustrated fallback:", error.message || error);
}
try {
  if (new URLSearchParams(location.search).get("view") === "illustrated")
    throw new Error("Illustrated view requested");
  renderer = new THREE.WebGLRenderer({
    canvas: document.querySelector("#scene"),
    antialias: true,
    alpha: true,
    powerPreference: "default",
  });
  renderer.setPixelRatio(
    Math.min(devicePixelRatio, innerWidth < 700 ? 1.5 : 1.8),
  );
  renderer.setSize(innerWidth, innerHeight);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  init();
} catch (error) {
  fallback(error);
}

function init() {
  const scene = new THREE.Scene();
  const world = document.querySelector("#world");
  const skyNight = new THREE.Color("#4b4665"),
    skyDawn = new THREE.Color("#805e73"),
    sky = new THREE.Color();
  const camera = new THREE.PerspectiveCamera(
    34,
    innerWidth / innerHeight,
    0.1,
    120,
  );
  const hemi = new THREE.HemisphereLight(0xe1d8ff, 0x393143, 2.4);
  scene.add(hemi);
  const key = new THREE.DirectionalLight(0xffe9c6, 4.2);
  key.position.set(-3, 7, 7);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.camera.left = -8;
  key.shadow.camera.right = 8;
  key.shadow.camera.top = 8;
  key.shadow.camera.bottom = -8;
  key.shadow.normalBias = 0.035;
  scene.add(key);
  const rim = new THREE.DirectionalLight(0xa48cfa, 3.8);
  rim.position.set(5, 4, -4);
  scene.add(rim);
  const fill = new THREE.PointLight(0xeac3ff, 12, 16);
  fill.position.set(2, 2, 4);
  scene.add(fill);
  const sphere = new THREE.SphereGeometry(1, 32, 24);
  const lowSphere = new THREE.IcosahedronGeometry(1, 1);
  const mat = (color, roughness = 0.85) =>
    new THREE.MeshStandardMaterial({ color, roughness });
  const plum = mat(0x8f83a6),
    feather = mat(0xb6a8cb),
    cream = mat(0xf1e7d5),
    white = mat(0xfff8e5),
    wingMat = mat(0x746c91),
    rose = mat(0xc0a4b3),
    gold = mat(0xeab25f, 0.35),
    dark = mat(0x161527, 0.27),
    bark = mat(0x625471),
    moss = mat(0x667879),
    rock = mat(0x49475d);
  const eyeMat = new THREE.MeshPhysicalMaterial({
    color: 0xe5b759,
    roughness: 0.22,
    clearcoat: 1,
    clearcoatRoughness: 0.1,
  });
  function mesh(
    geo,
    material,
    parent,
    x = 0,
    y = 0,
    z = 0,
    sx = 1,
    sy = sx,
    sz = sx,
  ) {
    const m = new THREE.Mesh(geo, material);
    m.position.set(x, y, z);
    m.scale.set(sx, sy, sz);
    m.castShadow = true;
    m.receiveShadow = true;
    parent.add(m);
    return m;
  }
  function ball(material, parent, x, y, z, sx, sy = sx, sz = sx) {
    return mesh(sphere, material, parent, x, y, z, sx, sy, sz);
  }
  function tube(points, radius, material, parent) {
    return mesh(
      new THREE.TubeGeometry(
        new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p))),
        24,
        radius,
        7,
        false,
      ),
      material,
      parent,
    );
  }
  // A small articulated character: head, eyelids, wings and tail each have their own pivots.
  function makeOwl(scale = 1) {
    const owl = new THREE.Group();
    owl.scale.setScalar(scale);
    const body = new THREE.Group();
    owl.add(body);
    ball(plum, body, 0, 0.03, 0, 0.84, 1.04, 0.65);
    ball(cream, body, 0, -0.08, 0.43, 0.63, 0.8, 0.3);
    // Overlapping chest plumage, arranged like a scalloped storybook drawing.
    for (let row = 0; row < 4; row++)
      for (let col = 0; col < 5 - (row % 2); col++) {
        const x = (col - (4 - (row % 2)) / 2) * 0.215,
          y = 0.35 - row * 0.22;
        const f = ball(
          row % 2 ? feather : cream,
          body,
          x,
          y,
          0.68 - Math.abs(x) * 0.18,
          0.105,
          0.15,
          0.045,
        );
        f.rotation.z = x * 0.25;
      }
    const tail = new THREE.Group();
    tail.position.set(0, -0.74, -0.35);
    body.add(tail);
    for (let i = -1; i <= 1; i++) {
      const f = ball(wingMat, tail, i * 0.16, -0.26, 0, 0.13, 0.42, 0.075);
      f.rotation.z = -i * 0.12;
      f.rotation.x = -0.45;
    }
    const head = new THREE.Group();
    head.position.set(0, 0.85, 0.06);
    body.add(head);
    ball(feather, head, 0, 0, 0, 1, 0.84, 0.7);
    // Sculpted ear tufts.
    for (const side of [-1, 1]) {
      const ear = mesh(
        new THREE.ConeGeometry(0.27, 0.72, 5),
        plum,
        head,
        side * 0.67,
        0.66,
        -0.04,
      );
      ear.rotation.z = -side * 0.36;
      ear.rotation.x = -0.18;
      ball(feather, head, side * 0.65, 0.43, 0.17, 0.3, 0.44, 0.28);
    }
    const eyes = [];
    for (const side of [-1, 1]) {
      const disc = ball(
        cream,
        head,
        side * 0.395,
        -0.055,
        0.49,
        0.49,
        0.56,
        0.2,
      );
      disc.rotation.z = side * 0.12;
      ball(rose, head, side * 0.43, -0.16, 0.637, 0.325, 0.32, 0.075);
      const eye = new THREE.Group();
      eye.position.set(side * 0.4, -0.025, 0.685);
      head.add(eye);
      eyes.push(eye);
      ball(eyeMat, eye, 0, 0, 0, 0.287, 0.307, 0.11);
      ball(dark, eye, -side * 0.018, -0.005, 0.105, 0.145, 0.206, 0.047);
      ball(white, eye, -0.075, 0.1, 0.144, 0.064, 0.073, 0.026);
      ball(white, eye, 0.075, -0.08, 0.143, 0.023, 0.027, 0.012);
      const brow = ball(plum, head, side * 0.43, 0.3, 0.65, 0.36, 0.075, 0.1);
      brow.rotation.z = side * 0.17;
      ball(rose, head, side * 0.67, -0.36, 0.63, 0.16, 0.075, 0.025);
    }
    const beak = mesh(
      new THREE.ConeGeometry(0.14, 0.32, 4),
      gold,
      head,
      0,
      -0.34,
      0.77,
    );
    beak.rotation.x = Math.PI;
    beak.rotation.y = Math.PI / 4;
    const wings = [];
    for (const side of [-1, 1]) {
      const w = new THREE.Group();
      w.position.set(side * 0.64, 0.39, -0.07);
      w.rotation.z = side * 0.12;
      body.add(w);
      wings.push(w);
      ball(wingMat, w, side * 0.15, -0.39, 0, 0.29, 0.64, 0.26);
      for (let i = 0; i < 6; i++) {
        let f = ball(
          i % 2 ? plum : feather,
          w,
          side * (0.07 + i * 0.065),
          -0.55 - i * 0.058,
          0.12 - i * 0.022,
          0.1,
          0.43 - i * 0.017,
          0.085,
        );
        f.rotation.z = side * (0.04 + i * 0.11);
      }
    }
    for (const side of [-1, 1])
      for (let j = 0; j < 3; j++) {
        const toe = ball(
          gold,
          body,
          side * 0.29 + (j - 1) * 0.105,
          -1.0,
          0.27,
          0.055,
          0.065,
          0.2,
        );
        toe.rotation.y = (j - 1) * 0.2;
      }
    return { group: owl, body, head, eyes, wings, tail };
  }
  const owl = makeOwl();
  scene.add(owl.group);
  const island = new THREE.Group();
  scene.add(island);
  mesh(
    new THREE.CylinderGeometry(2.5, 1.7, 0.5, 9),
    moss,
    island,
    0,
    -1.55,
    0,
    1,
    0.7,
    0.7,
  );
  const mainRock = mesh(
    lowSphere,
    rock,
    island,
    0,
    -2.1,
    -0.05,
    2.6,
    1.0,
    1.75,
  );
  mainRock.rotation.z = 0.13;
  mesh(lowSphere, mat(0x655974), island, -0.8, -2.55, 0.2, 1.1, 0.8, 0.85);
  mesh(lowSphere, mat(0x35364f), island, 0.8, -2.5, -0.1, 1.3, 0.85, 0.8);
  // A twisted branch gives the owl a tangible perch.
  tube(
    [
      [-2, -1.25, -0.2],
      [-1, -1.04, 0.15],
      [0, -1.04, 0.25],
      [1.5, -1.12, 0],
      [2.1, -0.8, -0.2],
    ],
    0.13,
    bark,
    island,
  );
  tube(
    [
      [1, -1.08, 0],
      [1.45, -0.5, -0.15],
      [1.85, -0.26, -0.2],
    ],
    0.06,
    bark,
    island,
  );
  function tree(parent, x, y, z, s = 1) {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.scale.setScalar(s);
    parent.add(g);
    mesh(new THREE.CylinderGeometry(0.055, 0.09, 1.4, 6), bark, g, 0, 0.6, 0);
    for (let i = 0; i < 3; i++) {
      const c = mesh(
        new THREE.ConeGeometry(0.57 - i * 0.11, 0.95, 7),
        mat([0x4b6066, 0x5c7477, 0x728689][i]),
        g,
        0,
        0.85 + i * 0.38,
        0,
      );
      c.rotation.y = i * 0.6;
    }
    return g;
  }
  tree(island, -1.6, -1.4, -0.55, 0.9);
  tree(island, 1.6, -1.4, -0.6, 0.65);
  // Tiny luminous mushrooms and grasses.
  const mushroomMat = mat(0xd3accc);
  mushroomMat.emissive.set(0x6a315c);
  mushroomMat.emissiveIntensity = 0.3;
  for (let i = 0; i < 9; i++) {
    const a = i * 2.4,
      x = Math.cos(a) * (1.4 + (i % 2) * 0.4),
      z = Math.sin(a) * 0.65;
    mesh(
      new THREE.CylinderGeometry(0.025, 0.04, 0.22, 5),
      cream,
      island,
      x,
      -1.31,
      z,
    );
    ball(mushroomMat, island, x, -1.18, z, 0.13, 0.075, 0.12);
  }
  const grassGeo = new THREE.ConeGeometry(0.025, 0.29, 3);
  const grass = new THREE.InstancedMesh(grassGeo, mat(0x9d9b9b), 65);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < 65; i++) {
    const a = i * 2.399,
      r = 0.9 + (i % 11) * 0.13;
    dummy.position.set(Math.cos(a) * r, -1.36, Math.sin(a) * r * 0.61);
    dummy.rotation.set(0, a, 0.2 * Math.sin(i));
    dummy.scale.setScalar(0.55 + (i % 4) * 0.2);
    dummy.updateMatrix();
    grass.setMatrixAt(i, dummy.matrix);
  }
  island.add(grass);
  const distant = new THREE.Group();
  scene.add(distant);
  for (const [x, y, z, s] of [
    [-4, -1.6, -5, 0.7],
    [3, -0.4, -6, 0.6],
    [5, -2, -9, 1.0],
    [-3, 1, -12, 0.5],
  ]) {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.scale.setScalar(s);
    distant.add(g);
    mesh(lowSphere, rock, g, 0, -0.5, 0, 1.4, 0.7, 1);
    mesh(new THREE.CylinderGeometry(1.1, 0.9, 0.18, 7), moss, g, 0, 0, 0);
    tree(g, 0, 0, 0, 1.15);
    tree(g, 0.65, 0, -0.2, 0.55);
  }
  const moonShape = new THREE.Shape();
  moonShape.moveTo(0.55, 0.82);
  moonShape.bezierCurveTo(-1.2, 1.5, -1.45, -1.15, 0.42, -0.88);
  moonShape.bezierCurveTo(-0.51, -0.67, -0.69, 0.47, 0.55, 0.82);
  const moon = new THREE.Mesh(
    new THREE.ShapeGeometry(moonShape, 48),
    new THREE.MeshBasicMaterial({ color: 0xf6dfab, side: THREE.DoubleSide }),
  );
  moon.position.set(2.5, 3.8, -5);
  moon.rotation.z = -0.25;
  scene.add(moon);
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(1.48, 0.006, 4, 100),
    new THREE.MeshBasicMaterial({
      color: 0x9b85b7,
      transparent: true,
      opacity: 0.28,
    }),
  );
  ring.position.copy(moon.position);
  scene.add(ring);
  // Self-contained soft particle texture. No external images or services.
  const textureCanvas = document.createElement("canvas");
  textureCanvas.width = 64;
  textureCanvas.height = 64;
  const ctx = textureCanvas.getContext("2d");
  const glow = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  glow.addColorStop(0, "#fff8df");
  glow.addColorStop(0.15, "#ffe2b9");
  glow.addColorStop(0.45, "rgba(226,187,255,.15)");
  glow.addColorStop(1, "rgba(226,187,255,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(textureCanvas);
  const starPositions = new Float32Array(160 * 3);
  let seed = 314;
  function rand() {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  }
  for (let i = 0; i < 160; i++) {
    starPositions[i * 3] = (rand() - 0.5) * 24;
    starPositions[i * 3 + 1] = (rand() - 0.35) * 16;
    starPositions[i * 3 + 2] = -4 - rand() * 16;
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute("position", new THREE.BufferAttribute(starPositions, 3));
  const stars = new THREE.Points(
    starGeo,
    new THREE.PointsMaterial({
      size: 0.075,
      map: tex,
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
      color: 0xf0d7ff,
      blending: THREE.AdditiveBlending,
    }),
  );
  scene.add(stars);
  const fireGeo = new THREE.BufferGeometry(),
    firePositions = new Float32Array(25 * 3);
  fireGeo.setAttribute("position", new THREE.BufferAttribute(firePositions, 3));
  const fireflies = new THREE.Points(
    fireGeo,
    new THREE.PointsMaterial({
      size: 0.13,
      map: tex,
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      color: 0xffd78c,
    }),
  );
  scene.add(fireflies);
  const companion = makeOwl(0.45);
  companion.group.position.set(1.2, -0.55, -0.15);
  scene.add(companion.group);
  let width = innerWidth,
    height = innerHeight,
    mobile = width < 600,
    scroll = scrollY,
    targetScroll = scrollY,
    pointerX = 0,
    pointerY = 0,
    helloAt = -10,
    t = 0,
    last = performance.now(),
    frame = 0,
    visible = true;
  const chapterEls = [...document.querySelectorAll(".chapter")];
  let bounds = [],
    studioTop = 0;
  function measure() {
    bounds = chapterEls.map((el) => ({
      top: el.getBoundingClientRect().top + scrollY,
      height: el.offsetHeight,
    }));
    studioTop =
      document.querySelector("#studio").getBoundingClientRect().top + scrollY;
  }
  measure();
  const clamp = THREE.MathUtils.clamp,
    lerp = THREE.MathUtils.lerp,
    smooth = (a, b, v) => {
      const x = clamp((v - a) / (b - a), 0, 1);
      return x * x * (3 - 2 * x);
    };
  function progress() {
    const view = height * (mobile ? 0.35 : 0.5);
    return clamp((scroll + view - bounds[0].top) / bounds[0].height, 0, 3.5);
  }
  function resize() {
    width = innerWidth;
    height = innerHeight;
    mobile = width < 600;
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(devicePixelRatio, mobile ? 1.5 : 1.8));
    measure();
    requestFrame();
  }
  addEventListener("resize", resize, { passive: true });
  addEventListener(
    "scroll",
    () => {
      targetScroll = scrollY;
      requestFrame();
    },
    { passive: true },
  );
  addEventListener(
    "pointermove",
    (e) => {
      pointerX = (e.clientX / width) * 2 - 1;
      pointerY = (e.clientY / height) * 2 - 1;
      requestFrame();
    },
    { passive: true },
  );
  function updateButton() {
    motionButton.setAttribute("aria-pressed", String(paused));
    motionButton.querySelector(".motion-label").textContent = paused
      ? motionButton.dataset.resume
      : motionButton.dataset.pause;
    motionButton.querySelector(".motion-icon").textContent = paused ? "▷" : "Ⅱ";
    motionButton.setAttribute(
      "aria-label",
      paused ? motionButton.dataset.resume : motionButton.dataset.pause,
    );
  }
  motionButton.hidden = false;
  helloButton.hidden = false;
  updateButton();
  motionButton.addEventListener("click", () => {
    paused = !paused;
    updateButton();
    requestFrame();
  });
  reduced.addEventListener("change", (e) => {
    paused = e.matches;
    updateButton();
    requestFrame();
  });
  helloButton.addEventListener("click", () => {
    helloAt = t;
    greeting.textContent = ru ? "У-ху! Привет." : "Hoo-hoo! Hello.";
    greeting.classList.add("show");
    setTimeout(() => greeting.classList.remove("show"), 2400);
    requestFrame();
  });
  document.addEventListener("visibilitychange", () => {
    visible = !document.hidden;
    last = performance.now();
    if (visible) requestFrame();
  });
  document.querySelector("#scene").addEventListener("webglcontextlost", (e) => {
    e.preventDefault();
    cancelAnimationFrame(frame);
    fallback();
  });
  function requestFrame() {
    if (!frame && visible) frame = requestAnimationFrame(render);
  }
  function render(now) {
    frame = 0;
    if (!visible || document.body.classList.contains("static-mode")) return;
    const dt = Math.min((now - last) / 1000, 0.06);
    last = now;
    if (!paused) t += dt;
    scroll = paused
      ? targetScroll
      : lerp(scroll, targetScroll, 1 - Math.pow(0.001, dt));
    const p = progress(),
      flight = smooth(1.25, 1.85, p) * (1 - smooth(2.65, 3.1, p)),
      dawn = smooth(2.3, 3.4, p);
    const heroMove = clamp(scroll / (bounds[0].top * 0.8), 0, 1);
    const x = mobile ? 0.5 : 2.45;
    const y = mobile ? -1.8 : 0.05;
    owl.group.position.set(
      x + Math.sin(p * 1.8) * 0.25,
      y +
        flight * (mobile ? 0.55 : 1.5) +
        (paused ? 0 : Math.sin(t * 1.5) * 0.045),
      0.55 + flight * 0.7,
    );
    owl.group.rotation.set(
      flight * 0.1,
      -0.14 + Math.sin(p * 1.4) * 0.15 + (!paused ? pointerX * 0.055 : 0),
      flight * Math.sin(t * 2.8) * 0.045,
    );
    owl.group.scale.setScalar(mobile ? 0.83 : 1.12);
    owl.body.scale.y = 1 + (!paused ? Math.sin(t * 1.7) * 0.012 : 0);
    const hello = Math.max(0, 1 - (t - helloAt) / 2.5);
    owl.head.rotation.y = lerp(
      owl.head.rotation.y,
      paused ? 0 : pointerX * 0.22 + Math.sin(t * 0.45) * 0.06,
      Math.min(dt * 5, 1),
    );
    owl.head.rotation.x = paused
      ? 0
      : pointerY * 0.1 - Math.sin(hello * Math.PI * 3) * 0.1;
    owl.head.rotation.z = paused
      ? 0
      : Math.sin(t * 0.6) * 0.025 + Math.sin(hello * Math.PI * 2) * 0.12;
    const blink = paused
      ? 1
      : Math.pow(Math.max(0, Math.cos(t * 1.16)), 34) > 0.52
        ? 0.08
        : 1;
    owl.eyes.forEach((e) => (e.scale.y = blink));
    owl.wings.forEach((w, i) => {
      const side = i === 0 ? -1 : 1;
      w.rotation.z =
        side *
        (0.12 +
          flight * (1.12 + Math.sin(t * 7.8) * 0.53) +
          (i === 1 ? hello * (0.65 + Math.sin(t * 12) * 0.25) : 0));
      w.rotation.x = -flight * 0.3;
    });
    island.position.set(x, y, 0);
    island.rotation.y = -0.1 + heroMove * 0.08;
    island.position.y -= flight * 1.15;
    companion.group.position.set(x + 1.15, y - 0.54, 0);
    companion.group.scale.setScalar(
      (mobile ? 0.38 : 0.47) * smooth(2.65, 3.15, p),
    );
    companion.head.rotation.z = Math.sin(t * 0.6) * 0.08;
    distant.position.set(x - 1, -0.5, 0);
    distant.rotation.y = p * 0.14;
    moon.position.set(x + (mobile ? 2.3 : 1.2), 3.3 - dawn * 0.5, -5);
    moon.scale.setScalar((mobile ? 0.58 : 1) - dawn * 0.2);
    moon.material.color.setHex(dawn > 0.5 ? 0xffd4a4 : 0xf6dfab);
    ring.position.copy(moon.position);
    stars.rotation.z = paused ? 0 : t * 0.0015;
    stars.material.opacity = 0.85 - dawn * 0.65;
    for (let i = 0; i < 25; i++) {
      const a = i * 2.399 + t * 0.12;
      firePositions[i * 3] = x + Math.sin(a) * (1.4 + (i % 3));
      firePositions[i * 3 + 1] = y - 1 + ((i * 0.39 + t * 0.08) % 4);
      firePositions[i * 3 + 2] = Math.cos(a) * 1.8 + 1;
    }
    fireGeo.attributes.position.needsUpdate = true;
    const camZ = mobile ? 13.6 : 14.4;
    camera.position.set(
      (mobile ? 0 : 0.15) + flight * 0.75,
      (mobile ? 0.35 : 0.55) + flight * 0.4,
      camZ - flight * 0.35,
    );
    camera.lookAt(0, 0.35, 0);
    sky.copy(skyNight).lerp(skyDawn, dawn);
    world.style.background = `radial-gradient(ellipse at 72% 43%,#${sky.getHexString()} 0%,#28273f 45%,#151527 85%)`;
    hemi.color.setRGB(
      lerp(0.79, 1, dawn),
      lerp(0.75, 0.85, dawn),
      lerp(1, 0.83, dawn),
    );
    rim.intensity = 3.8 - dawn * 1.4;
    document
      .querySelector(".scene-controls")
      .classList.toggle("is-muted", scroll > studioTop - height * 0.45);
    renderer.render(scene, camera);
    if (!document.body.classList.contains("ready"))
      document.body.classList.add("ready");
    if (!paused || Math.abs(targetScroll - scroll) > 0.5) requestFrame();
  }
  requestFrame();
}
