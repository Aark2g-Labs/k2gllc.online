{
  const IC = {
    pitch: "/home/pitch.webp",
    paper: "/home/paper.webp",
    laya: "/home/laya.webp",
    kind: "/home/kind.webp",
    cat: "/home/cat.webp",
  };
  const $ = (i) => document.getElementById(i),
    T = window.THREE,
    calm = matchMedia("(prefers-reduced-motion:reduce)").matches;
  const header = document.querySelector("header");
  function syncHeader() {
    const section = $("contact").getBoundingClientRect().top <= 32 ? "contact"
      : $("services").getBoundingClientRect().top <= 32 ? "services" : null;
    if (section) header.dataset.section = section;
    else delete header.dataset.section;
  }
  addEventListener("scroll", syncHeader, { passive: true });
  addEventListener("resize", syncHeader);
  syncHeader();
  const cl = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)),
    mix = (a, b, t) => a + (b - a) * t,
    sm = (t) => {
      t = cl(t);
      return t * t * (3 - 2 * t);
    };
  const back = (t) => {
    t = cl(t);
    const c = 1.4;
    return 1 + (c + 1) * (t - 1) ** 3 + c * (t - 1) ** 2;
  };
  // Aark's mark, redrawn from its logo
  if (T && T.ColorManagement) {
    T.ColorManagement.legacyMode = false;
    T.ColorManagement.enabled = true;
  }
  {
    const c = document.createElement("canvas");
    c.width = c.height = 384;
    const x = c.getContext("2d");
    let g = x.createLinearGradient(0, 0, 384, 384);
    g.addColorStop(0, "#33189a");
    g.addColorStop(1, "#170a45");
    x.fillStyle = g;
    x.fillRect(0, 0, 384, 384);
    x.translate(192, 192);
    x.scale(1.95, 1.95);
    g = x.createLinearGradient(10, 10, 64, 64);
    g.addColorStop(0, "#c9741f");
    g.addColorStop(1, "#f6b23c");
    x.fillStyle = g;
    x.beginPath();
    x.moveTo(0, 0);
    x.lineTo(63, 0);
    x.lineTo(63, 56);
    x.quadraticCurveTo(63, 63, 56, 63);
    x.lineTo(0, 63);
    x.fill();
    g = x.createLinearGradient(-45, -45, 45, 45);
    g.addColorStop(0, "#fbe069");
    g.addColorStop(1, "#f3a93b");
    x.fillStyle = g;
    x.beginPath();
    x.arc(0, 0, 63, 0, 7);
    x.fill();
    x.fillStyle = x.strokeStyle = "#3f1fa8";
    x.lineWidth = 9;
    x.lineJoin = "round";
    x.beginPath();
    x.moveTo(-13, -25);
    x.lineTo(-13, 25);
    x.lineTo(29, 0);
    x.closePath();
    x.fill();
    x.stroke();
    IC.aark = c.toDataURL();
  }
  document
    .querySelectorAll("[data-i]")
    .forEach((e) => (e.style.backgroundImage = `url(${IC[e.dataset.i]})`));

  // The six places, clockwise around the pitch. a = angle, n = which cube face it starts as
  const AP = [
    ["pitch", "PitchConnect", "10:30 am", "#3aa544", "#5b9a4f", null],
    ["cat", "Cute Cat Pomodoro", "8:00 am", "#ff7f42", "#d9d3c6", 180],
    ["paper", "PaperTrail", "1:00 pm", "#ffc700", "#d6cfc0", 120],
    ["kind", "Kindoop", "3:00 pm", "#1d5a40", "#86ab6c", 0],
    ["laya", "Laya", "6:00 pm", "#e8429c", "#93b077", 300],
    ["aark", "Aark", "9:00 pm", "#5a2bd0", "#7fa46c", 240],
  ];
  const D = 19.6,
    xz = (a) =>
      a === null
        ? [0, 0]
        : [
            D * Math.cos((a * Math.PI) / 180),
            D * Math.sin((a * Math.PI) / 180),
          ];
  $("labs").innerHTML = AP.map(
    (a) =>
      `<div class="lab"><span style="background-image:url(${IC[a[0]]})"></span><div><b>${a[1]}</b>${a[2]}</div></div>`,
  ).join("");
  const labs = [...$("labs").children];

  let R;
  try {
    R = new T.WebGLRenderer({ canvas: $("gl"), antialias: true, alpha: true });
  } catch (e) {}
  if (R) {
    document.body.classList.remove("static");
    document
      .querySelectorAll('a[href="#app-list"]')
      .forEach((a) => (a.href = "#apps"));
    R.outputEncoding = T.sRGBEncoding;
    R.shadowMap.enabled = true;
    R.shadowMap.type = T.PCFSoftShadowMap;
    const S = new T.Scene(),
      cam = new T.OrthographicCamera(-1, 1, 1, -1, 1, 400);
    const sun = new T.DirectionalLight("#fff", 1);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    Object.assign(sun.shadow.camera, {
      left: -36,
      right: 36,
      top: 36,
      bottom: -36,
      near: 10,
      far: 170,
    });
    sun.shadow.bias = -0.0006;
    sun.shadow.normalBias = 0.05;
    S.add(sun);
    const sky = new T.HemisphereLight("#dfefff", "#b9a68c", 0.7);
    S.add(sky);
    const flood = new T.PointLight("#fff2cf", 0, 34, 1.5);
    flood.position.set(0, 11, 0);
    S.add(flood);

    // ---- Model kit: every building is merged into one mesh per tile
    const C = (h) => new T.Color(h),
      M4 = new T.Matrix4();
    let glows = [];
    const gt = (() => {
        const c = document.createElement("canvas");
        c.width = c.height = 128;
        const x = c.getContext("2d"),
          q = x.createRadialGradient(64, 64, 0, 64, 64, 64);
        q.addColorStop(0, "rgba(255,196,110,1)");
        q.addColorStop(0.4, "rgba(255,170,80,.35)");
        q.addColorStop(1, "rgba(255,150,60,0)");
        x.fillStyle = q;
        x.fillRect(0, 0, 128, 128);
        return new T.CanvasTexture(c);
      })(),
      gm = new T.MeshBasicMaterial({
        map: gt,
        transparent: true,
        blending: T.AdditiveBlending,
        depthWrite: false,
        opacity: 0,
      });
    const kit = () => {
      const P = [],
        G = [];
      const add = (
        L,
        g,
        c,
        x,
        y,
        z,
        ry = 0,
        sx = 1,
        sy = 1,
        sz = 1,
        rx = 0,
        rz = 0,
      ) => {
        const q = g.index ? g.toNonIndexed() : g.clone();
        q.applyMatrix4(
          M4.compose(
            new T.Vector3(x, y, z),
            new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz)),
            new T.Vector3(sx, sy, sz),
          ),
        );
        L.push([q, C(c)]);
      };
      const box = (c, x, y, z, w, h, d, ry = 0) =>
        add(P, BX, c, x, y + h / 2, z, ry, w, h, d);
      const gab = (c, x, y, z, w, h, d, ry = 0) =>
        add(P, GB, c, x, y, z, ry, w, h, d);
      const cyl = (c, x, y, z, r, h, n = 14, r2 = r) =>
        add(P, new T.CylinderGeometry(r2, r, h, n), c, x, y + h / 2, z);
      const ball = (c, x, y, z, r, sy = 1) =>
        add(P, IS, c, x, y, z, x * 3 + z, r, r * sy, r);
      const win = (x, y, z, w, h, d, ry = 0, c = "#fff") =>
        add(G, BX, c, x, y + h / 2, z, ry, w, h, d);
      const tree = (x, z, s = 1, c = "#5f8f55") => {
        cyl("#7a5b43", x, 0, z, 0.16 * s, 1.3 * s, 8);
        ball(c, x, 2.1 * s, z, 1.05 * s, 1.15);
        ball("#6f9f60", x + 0.5 * s, 1.75 * s, z + 0.45 * s, 0.68 * s);
        ball("#527f4c", x - 0.55 * s, 1.8 * s, z - 0.1 * s, 0.72 * s);
      };
      const peg = (x, z, c, s = "#c99570") => {
        cyl(c, x, 0, z, 0.26, 0.8, 12, 0.17);
        ball(s, x, 1, z, 0.21);
      };
      const lamp = (x, z) => {
        cyl("#4a4a55", x, 0, z, 0.06, 2.3, 8);
        win(x, 2.3, z, 0.34, 0.2, 0.34);
        glows.push([x, z, 3.2]);
      };
      return { P, G, add, box, gab, cyl, ball, win, tree, peg, lamp };
    };
    const BX = new T.BoxGeometry(1, 1, 1),
      IS = new T.IcosahedronGeometry(1, 2),
      GB = (() => {
        const s = new T.Shape([
            new T.Vector2(-0.5, 0),
            new T.Vector2(0.5, 0),
            new T.Vector2(0, 1),
          ]),
          g = new T.ExtrudeGeometry(s, { depth: 1, bevelEnabled: false });
        g.translate(0, 0, -0.5);
        return g;
      })();
    const merge = (L) => {
      let n = 0;
      L.forEach(([g]) => (n += g.attributes.position.count));
      const p = new Float32Array(n * 3),
        o = new Float32Array(n * 3),
        c = new Float32Array(n * 3);
      let i = 0;
      L.forEach(([g, k]) => {
        p.set(g.attributes.position.array, i * 3);
        o.set(g.attributes.normal.array, i * 3);
        for (let j = 0; j < g.attributes.position.count; j++) {
          c[(i + j) * 3] = k.r;
          c[(i + j) * 3 + 1] = k.g;
          c[(i + j) * 3 + 2] = k.b;
        }
        i += g.attributes.position.count;
      });
      const q = new T.BufferGeometry();
      q.setAttribute("position", new T.BufferAttribute(p, 3));
      q.setAttribute("normal", new T.BufferAttribute(o, 3));
      q.setAttribute("color", new T.BufferAttribute(c, 3));
      return q;
    };
    const solid = new T.MeshStandardMaterial({
        vertexColors: true,
        roughness: 0.9,
      }),
      glass = new T.MeshStandardMaterial({
        color: "#86a7b8",
        roughness: 0.35,
        emissive: "#ffbf66",
        emissiveIntensity: 0,
      }),
      tv = new T.MeshStandardMaterial({
        color: "#6d7fa8",
        emissive: "#9a5cff",
        emissiveIntensity: 0,
      });
    const mesh = (L, m, sh = true) => {
      const q = new T.Mesh(merge(L), m);
      q.castShadow = sh;
      q.receiveShadow = true;
      return q;
    };
    const SKN = ["#c99570", "#8a5a3c", "#e6b995", "#a87450"],
      W1 = "#f4efe5",
      W2 = "#e6dfd1",
      DK = "#3c3a48",
      tiles = [];
    const place = (k, a, extra) => {
      const g = new T.Group(),
        [x, z] = xz(a);
      g.position.set(x, 0, z);
      g.add(mesh(k.P, solid));
      if (k.G.length) g.add(mesh(k.G, glass, false));
      if (extra) g.add(extra);
      glows.forEach(([x, z, q]) => {
        const p = new T.Mesh(new T.PlaneGeometry(q * 2, q * 2), gm);
        p.rotation.x = -Math.PI / 2;
        p.position.set(x, 0.13, z);
        g.add(p);
      });
      glows = [];
      S.add(g);
      tiles.push(g);
      return g;
    };

    // 1. The pitch
    const PW = 13,
      PH = 8.4;
    {
      const k = kit();
      for (let i = 0; i < 8; i++)
        k.box(
          i % 2 ? "#4f9d4c" : "#5bab56",
          -PW / 2 + PW / 16 + (i * PW) / 8,
          0,
          0,
          PW / 8,
          0.06,
          PH,
        );
      const ln = (x, z, w, d) => k.box("#fff", x, 0.02, z, w, 0.055, d);
      ln(0, PH / 2, PW, 0.09);
      ln(0, -PH / 2, PW, 0.09);
      ln(PW / 2, 0, 0.09, PH);
      ln(-PW / 2, 0, 0.09, PH);
      ln(0, 0, 0.09, PH);
      for (const s of [-1, 1]) {
        ln(s * (PW / 2 - 1), 1.9, 2, 0.08);
        ln(s * (PW / 2 - 1), -1.9, 2, 0.08);
        ln(s * (PW / 2 - 2), 0, 0.08, 3.8);
        for (const q of [-1, 1])
          k.box("#fff", (s * PW) / 2, 0, q * 1.1, 0.1, 1.15, 0.1);
        k.box("#fff", (s * PW) / 2, 1.1, 0, 0.1, 0.1, 2.3);
        k.box("#dfe6e2", s * (PW / 2 + 0.62), 0, 0, 0.05, 0.95, 2.2);
        for (const q of [-1, 1])
          k.box("#dfe6e2", s * (PW / 2 + 0.3), 0, q * 1.1, 0.6, 0.05, 0.05);
      }
      const ring = new T.RingGeometry(1.26, 1.35, 48);
      ring.rotateX(-Math.PI / 2);
      k.add(k.P, ring, "#fff", 0, 0.085, 0);
      for (const [x, z] of [
        [-7.3, -4.3],
        [7.3, -4.3],
        [-7.3, 4.3],
        [7.3, 4.3],
      ]) {
        k.cyl("#55545f", x, 0, z, 0.1, 5.2, 8);
        k.box("#55545f", x, 5.1, z, 1.1, 0.5, 0.16, x * z > 0 ? -0.9 : 0.9);
        k.win(
          x * 0.985,
          5.16,
          z * 0.97,
          0.95,
          0.36,
          0.2,
          x * z > 0 ? -0.9 : 0.9,
        );
      }
      for (let i = 0; i < 3; i++)
        k.box(
          i % 2 ? "#cfc8ba" : "#e6e0d4",
          0,
          0,
          -5.35 - i * 0.62,
          6.2,
          0.45 + i * 0.45,
          0.62,
        );
      [
        ["#ffc91f", -2, 0],
        ["#e8429c", -0.9, 1],
        ["#5a7fd0", 0.6, 0],
        ["#f4efe5", 1.7, 1],
        ["#ff7f42", 2.5, 2],
      ].forEach(([c, x, i]) => {
        k.cyl(c, x, 0.45 + i * 0.45, -5.35 - i * 0.62, 0.24, 0.55, 12, 0.16);
        k.ball("#c99570", x, 1.15 + i * 0.45, -5.35 - i * 0.62, 0.19);
      });
      k.box("#4a4a55", -1.6, 0, 5.1, 2.6, 0.35, 0.45);
      k.box("#4a4a55", 1.8, 0, 5.1, 2.6, 0.35, 0.45);
      [
        [0, 8.6],
        [-2.1, 7.6],
        [2.3, 7.4],
        [-4.1, -7],
        [4.3, -6.9],
      ].forEach(([x, z], i) => k.tree(x, z, 0.72 + 0.1 * (i % 3)));
      place(k, null);
    }
    // 2. Cat: apartments with a desk window
    {
      const k = kit();
      k.box(W1, -1.4, 0, -1.6, 7, 8.4, 6);
      k.box("#ee8a55", -1.4, 8.4, -1.6, 7.3, 0.3, 6.3);
      k.box(W2, 3.5, 0, -0.8, 3.4, 5.2, 5);
      k.box("#ee8a55", 3.5, 5.2, -0.8, 3.6, 0.25, 5.2);
      for (let f = 0; f < 3; f++)
        for (let i = 0; i < 3; i++) {
          k.win(-3.6 + i * 2.2, 1 + f * 2.55, 1.42, 1.25, 1.5, 0.08);
          k.win(2.12, f === 2 ? 6.1 : -9, -3.4 + i * 1.9, 0.08, 1.5, 1.1);
        }
      for (let f = 0; f < 2; f++)
        for (let i = 0; i < 2; i++) {
          k.win(2.7 + i * 1.6, 1 + f * 2.1, 1.72, 1, 1.25, 0.08);
          k.win(5.22, 1 + f * 2.1, -2 + i * 2.2, 0.08, 1.25, 1.1);
        }
      k.box(DK, -1.4, 0, 1.5, 1.1, 0.9, 0.1);
      k.box("#d8d0c0", -3.7, 8.7, -3.5, 1.5, 1, 1.3);
      for (let i = 0; i < 3; i++)
        k.box("#7b8f5a", -1.6 + i * 1.2, 8.7, -4.1, 1, 0.55, 0.6);
      k.box("#e9b18d", -1.2, 8.7, -0.8, 4.6, 0.05, 3.3);
      k.box("#8a6246", -1.5, 9.75, -1, 2.7, 0.12, 1.15);
      for (const x of [-2.7, -0.3])
        for (const z of [-1.45, -0.55])
          k.box("#8a6246", x, 8.7, z, 0.1, 1.05, 0.1);
      k.box("#c9ccd4", -1.5, 9.87, -1.15, 0.7, 0.05, 0.4);
      k.box("#c9ccd4", -1.5, 9.9, -1.2, 0.12, 0.45, 0.08);
      k.box("#2c2c34", -1.5, 10.18, -1.2, 1.75, 1.1, 0.07);
      k.box("#e9e9ee", -1.5, 9.87, -0.7, 0.95, 0.04, 0.28);
      k.cyl("#c44a1c", -0.5, 9.87, -0.9, 0.12, 0.24, 12);
      k.cyl("#d9653a", -1.5, 8.7, 0.05, 0.36, 0.62, 14);
      [
        [-6.3, 2],
        [6.4, 3.4],
        [-2.5, 5.6],
        [3, 6.3],
      ].forEach(([x, z]) => k.tree(x, z, 0.85));
      k.lamp(0, 5.8);
      k.peg(1.2, 4.5, "#5a7fd0");
      place(k, 180);
    }
    // 3. PaperTrail: the hardware store
    {
      const k = kit();
      k.box(W1, -0.6, 0, -2, 10, 3.9, 5.6);
      k.box("#cfc8ba", -0.6, 3.9, -2, 10.3, 0.35, 5.9);
      k.box("#f2bd1d", -0.6, 2.9, 0.95, 10, 0.75, 0.2);
      for (let i = 0; i < 10; i++)
        k.add(
          k.P,
          BX,
          i % 2 ? "#fff" : "#f2bd1d",
          -5.1 + i,
          2.45,
          1.55,
          0,
          1,
          0.1,
          1.5,
          0.42,
        );
      for (let i = 0; i < 4; i++)
        k.win(-4.3 + i * 2.1, 0.5, 0.84, 1.7, 1.7, 0.08);
      k.box(DK, 3.75, 0, 0.84, 1, 2.1, 0.08);
      for (let i = 0; i < 3; i++)
        k.win(4.42, 1.2, -3.9 + i * 1.7, 0.08, 1.4, 1.1);
      k.box("#b98a5a", -4.4, 0, 2.9, 1.1, 0.7, 0.8);
      k.box("#a67747", -3.2, 0, 3, 0.9, 0.9, 0.8);
      k.box("#c79a68", -4.2, 0.7, 2.9, 0.7, 0.5, 0.6);
      k.box("#d9573f", 1.5, 0, 2.9, 0.6, 1.1, 0.5);
      k.box("#fbfaf6", 3.2, 0.45, 5, 3.4, 1.7, 1.6);
      k.box("#fbfaf6", 5.3, 0.45, 5, 1, 1.1, 1.6);
      k.box("#f2bd1d", 3.2, 1, 5.82, 3.3, 0.4, 0.03);
      for (const x of [2.1, 5])
        for (const z of [4.2, 5.8])
          k.add(
            k.P,
            new T.CylinderGeometry(0.4, 0.4, 0.2, 14),
            DK,
            x,
            0.4,
            z,
            0,
            1,
            1,
            1,
            Math.PI / 2,
          );
      k.box("#8f8b86", 1, 4.25, -3, 1.3, 0.8, 1.2);
      k.tree(-6.6, 1.6, 0.9);
      k.tree(-5.6, 5, 0.8);
      k.lamp(-3.9, 6.6);
      k.peg(-2.6, 4.2, "#1d5a40");
      k.box(DK, 0, 0, 4.6, 2.3, 0.8, 1);
      k.box("#f2bd1d", 0, 0.8, 4.6, 2.3, 0.08, 1);
      glows.push([-2, 2.6, 4.2], [2, 2.2, 3]);
      place(k, 120);
    }
    // 4. Kindoop: the house with the porch
    {
      const k = kit();
      k.box(W1, -0.8, 0, -2, 6.2, 3.4, 5);
      k.gab("#2f6b4d", -0.8, 3.4, -2, 7, 2.6, 5.6);
      k.box("#b9654a", 1, 4, -3.4, 0.7, 2.4, 0.7);
      k.box("#d9cfbd", -0.8, 0, 1.5, 6.4, 0.3, 2.1);
      k.add(k.P, BX, "#3c7a5a", -0.8, 2.75, 1.7, 0, 6.8, 0.14, 2.5, 0.2);
      for (const x of [-3.8, -0.8, 2.2])
        k.box("#fff", x, 0.3, 2.4, 0.16, 2.25, 0.16);
      k.box("#ffc94a", -0.8, 0.3, 0.55, 1, 2, 0.1);
      k.win(-2.9, 1, 0.54, 1.3, 1.3, 0.08);
      k.win(1.3, 1, 0.54, 1.3, 1.3, 0.08);
      for (let i = 0; i < 2; i++)
        k.win(2.34, 1.1, -3.4 + i * 2.2, 0.08, 1.3, 1.2);
      k.win(-0.8, 4.1, 0.82, 0.9, 0.9, 0.08);
      k.box("#c79a68", 1.2, 0.3, 1.9, 1, 0.6, 0.7);
      k.box("#cfc8ba", -0.6, 0.01, 5.3, 1.5, 0.05, 5.6);
      for (const x of [-5, -4, -3, -2, 0.8, 1.8, 2.8, 3.8])
        k.box("#fff", x, 0, 5.4, 0.14, 0.8, 0.1);
      k.box("#fff", -3.5, 0.5, 5.4, 3.1, 0.1, 0.08);
      k.box("#fff", 2.3, 0.5, 5.4, 3.1, 0.1, 0.08);
      k.tree(4.9, -2.4, 1.25);
      k.tree(-5.9, -1, 1);
      k.tree(5.2, 2.6, 0.8);
      k.peg(-2.1, 1.9, "#e0503f");
      k.peg(0.3, 1.7, "#ffc91f", "#8a5a3c");
      k.lamp(3.6, 6);
      glows.push([-0.8, 3, 3.4]);
      place(k, 0);
    }
    // 5. Laya: the garage band
    {
      const k = kit();
      k.box(W2, -2.2, 0, -1.6, 5, 4.2, 5.4);
      k.gab("#c9558f", -2.2, 4.2, -1.6, 5.7, 2.3, 6);
      k.box(W1, 3, 0, -3.9, 5.2, 3.3, 0.3);
      k.box(W1, 5.5, 0, -1.5, 0.3, 3.3, 5);
      k.box(W1, 0.5, 0, -1.5, 0.3, 3.3, 5);
      k.box("#c9558f", 3, 3.3, -1.5, 5.7, 0.3, 5.6);
      k.box("#8b5f7c", 3, 0, -1.5, 4.8, 0.06, 4.8);
      k.win(3, 0.9, -3.72, 4, 1.5, 0.06);
      k.cyl("#e8429c", 3, 0.1, 3.1, 0.5, 0.5, 16);
      k.cyl("#e8429c", 3.75, 0.35, 2.85, 0.32, 0.35, 14);
      k.cyl("#e8429c", 2.3, 0.35, 2.85, 0.32, 0.35, 14);
      k.cyl("#e9c45a", 4.2, 1.15, 3.2, 0.42, 0.04, 16);
      k.cyl("#777", 4.2, 0, 3.2, 0.03, 1.15, 6);
      k.box("#14112b", 4.75, 0.75, 4.9, 1.5, 0.12, 0.5, -0.3);
      k.box("#fff", 4.78, 0.87, 4.98, 1.3, 0.04, 0.28, -0.3);
      k.cyl("#777", 4.75, 0, 4.9, 0.05, 0.75, 6);
      k.box(DK, 4.8, 0, -2.7, 0.9, 1.4, 0.7);
      k.box(DK, 1.1, 0, -2.9, 0.7, 1.1, 0.6);
      k.box("#c9c2b4", 3, 0.01, 4.2, 5.4, 0.06, 6);
      k.box("#7a3f9c", 3, 0.06, 3.9, 4.7, 0.04, 4);
      for (const x of [0.75, 5.35]) {
        k.box(DK, x, 0.05, 2.2, 0.7, 1.3, 0.6);
        k.cyl("#8c879c", x, 0.5, 2.44, 0.2, 0.5, 12);
      }
      k.win(-3.4, 1.1, 1.14, 1.3, 1.4, 0.08);
      k.win(-1.2, 1.1, 1.14, 1.1, 1.4, 0.08);
      k.win(-2.3, 4.5, 1.42, 0.8, 0.8, 0.08);
      k.tree(-5.7, 2.6, 1);
      k.tree(-1.8, 5.2, 0.85);
      k.tree(6.9, 2.3, 0.8);
      k.lamp(0.2, 6.6);
      glows.push([3, 3.9, 4.2]);
      place(k, 300);
    }
    // 6. Aark: the living room
    {
      const k = kit(),
        t = kit();
      k.box(W1, 0, 0, -2, 9, 3.3, 5.4);
      k.box("#6b55a8", 0, 3.3, -1.8, 9.8, 0.35, 6.2);
      k.box(W2, -2, 3.65, -2.6, 4.6, 2.6, 3.8);
      k.box("#6b55a8", -2, 6.25, -2.6, 5.1, 0.3, 4.3);
      k.box("#c9c2b4", 1, 0, 2.2, 7, 0.2, 2.6);
      k.win(-2.9, 0.6, 0.74, 2.2, 2, 0.08);
      k.win(-2, 4.3, -0.66, 3.2, 1.3, 0.08);
      k.win(4.54, 0.8, -2.4, 0.08, 1.7, 2.6);
      k.box("#241a4a", 1.9, 0.42, 0.72, 4.7, 2.55, 0.08);
      k.peg(-0.1, 2.35, "#ff7f42");
      k.peg(0.6, 2.35, "#3aa544", "#8a5a3c");
      k.peg(3.2, 2.35, "#e8429c");
      glows.push([1.9, 2.5, 3.4]);
      k.box(DK, -0.9, 0, 0.74, 0.95, 2.2, 0.08);
      k.box("#a8917a", 0.2, 0.2, 2.3, 1.5, 0.35, 0.6);
      k.box("#a8917a", 3.2, 0.2, 2.3, 0.6, 0.35, 0.6);
      k.tree(-5.8, 1.8, 1.1);
      k.tree(5.9, 1.4, 0.95);
      k.tree(-1.5, 5.8, 0.9);
      k.tree(4, -6.2, 1);
      k.lamp(-3.6, 5.6);
      place(k, 240);
    }
    // 7. A free plot for whatever comes next
    {
      const k = kit();
      [
        [-4, -2, 1.2],
        [-2.3, -4.4, 0.95],
        [3.8, -3.4, 1.1],
        [5.4, 1, 0.85],
        [-5.2, 2.4, 0.9],
      ].forEach((q) => k.tree(...q));
      const pd = new T.CylinderGeometry(1.7, 1.7, 0.1, 36);
      k.add(k.P, pd, "#8fc0cf", -4.2, 0.03, 0.4, 0, 1, 1, 0.72);
      k.box("#c9bda6", 0.6, 0.01, 0.4, 5.8, 0.06, 5.8);
      k.box("#a67747", -2.6, 0, 4.7, 1.6, 0.4, 0.5);
      k.box("#7a5b43", 3.2, 0, 5, 0.12, 1.3, 0.12);
      k.box("#7a5b43", 4.6, 0, 5, 0.12, 1.3, 0.12);
      k.box("#f4efe5", 3.9, 0.8, 5, 2, 0.9, 0.1);
      k.peg(-2.4, 3.8, "#ff7f42");
      k.lamp(0, -4.6);
      place(k, 60);
    }

    // ---- Live props, each one driven by its card
    const TG = Object.fromEntries(
      ["pitch", "cat", "paper", "kind", "laya", "aark", "plot"].map((n, i) => [
        n,
        tiles[i],
      ]),
    );
    const prop = (n, f, x = 0, y = 0, z = 0, ry = 0) => {
      const k = kit();
      f(k);
      const g = new T.Group();
      g.add(mesh(k.P, solid));
      g.position.set(x, y, z);
      g.rotation.y = ry;
      TG[n].add(g);
      return g;
    };
    const canv = (w, h) => {
      const c = document.createElement("canvas");
      c.width = w;
      c.height = h;
      const t = new T.CanvasTexture(c);
      t.encoding = T.sRGBEncoding;
      t.anisotropy = 8;
      return [c.getContext("2d"), t];
    };
    const ears = (k, x, y, z) => {
      for (const [o, c] of [
        [-0.2, "#ff9a5c"],
        [0.2, "#4a3030"],
      ])
        k.add(k.P, new T.ConeGeometry(0.15, 0.3, 4), c, x + o, y, z, 0.7);
    };
    const CATF = (k) => {
        k.cyl("#c44a1c", 0, 0, 0, 1, 0.16, 24);
        k.ball("#ff9a5c", 0, 0.55, -0.05, 0.72, 0.62);
        k.ball("#fff3e4", 0.22, 0.5, 0.22, 0.55, 0.62);
        k.ball("#4a3030", -0.32, 0.66, -0.2, 0.45, 0.6);
        k.ball("#ff9a5c", 0.52, 0.62, 0.42, 0.36, 0.9);
        ears(k, 0.52, 0.98, 0.38);
        k.add(
          k.P,
          new T.TorusGeometry(0.78, 0.13, 8, 20, 3.3),
          "#4a3030",
          0,
          0.3,
          0.02,
          0,
          1,
          1,
          1,
          Math.PI / 2,
          0,
        );
        k.ball("#fff6ea", 0.58, 0.52, 0.72, 0.17, 0.75);
        k.ball("#e8788a", 0.59, 0.6, 0.87, 0.05, 0.8);
      },
      catP = prop("cat", CATF, 0.7, 8.72, 0.2, 0.35);
    const [mx2, macT] = canv(320, 200),
      mac = new T.Mesh(
        new T.PlaneGeometry(1.62, 0.98),
        new T.MeshBasicMaterial({ map: macT, toneMapped: false }),
      );
    mac.position.set(-1.5, 10.73, -1.155);
    TG.cat.add(mac);
    // the receipt curls up out of the register
    const [rx2, rcT] = canv(300, 640);
    {
      const x = rx2;
      x.fillStyle = "#fffdf6";
      x.fillRect(0, 0, 300, 640);
      x.fillStyle = "#14112b";
      x.textAlign = "center";
      x.font = '700 30px "Sofia Sans",sans-serif';
      x.fillText("Corner Hardware", 150, 235);
      x.font = '600 24px "Sofia Sans",sans-serif';
      [
        ["Cordless drill", "89.00"],
        ["LED bulbs", "12.50"],
        ["Paint roller", "8.25"],
        ["Tax", "8.78"],
      ].forEach(([a, b], i) => {
        x.textAlign = "left";
        x.fillText(a, 26, 295 + i * 48);
        x.textAlign = "right";
        x.fillText(b, 274, 295 + i * 48);
      });
      x.fillRect(26, 462, 248, 3);
      x.font = '800 32px "Sofia Sans",sans-serif';
      x.textAlign = "left";
      x.fillText("Total", 26, 508);
      x.textAlign = "right";
      x.fillText("118.53", 274, 508);
      for (let i = 0; i < 34; i++)
        x.fillRect(30 + i * 7.1, 540, i % 3 ? 3 : 5, 66);
    }
    const bend = (u) =>
      u < 0.72
        ? [0.9 + (u / 0.72) * 3.5, -0.18 * Math.sin((u / 0.72) * Math.PI)]
        : [
            4.4 + 0.62 * Math.sin(((u - 0.72) / 0.28) * 2.7),
            -0.62 * (1 - Math.cos(((u - 0.72) / 0.28) * 2.7)),
          ];
    const rcG = new T.PlaneGeometry(1.95, 1, 1, 36),
      rc = new T.Mesh(
        rcG,
        new T.MeshStandardMaterial({
          map: rcT,
          side: T.DoubleSide,
          roughness: 0.95,
          emissive: "#fff",
          emissiveMap: rcT,
          emissiveIntensity: 0.12,
        }),
      );
    rc.castShadow = true;
    rc.position.set(0, 0, 4.6);
    rc.rotation.y = 0.35;
    TG.paper.add(rc);
    let rcU = -1;
    const print = (u) => {
      if (Math.abs(u - rcU) < 0.001) return;
      rcU = u;
      const p = rcG.attributes.position,
        uv = rcG.attributes.uv;
      for (let j = 0; j <= 36; j++) {
        const v = 1 - j / 36,
          [y, z] = bend(v * u);
        for (const q of [0, 1]) {
          p.setXYZ(j * 2 + q, (q - 0.5) * 1.95, y, z);
          uv.setXY(j * 2 + q, q, 1 - u * (1 - v));
        }
      }
      p.needsUpdate = uv.needsUpdate = true;
      rcG.computeVertexNormals();
    };
    const beam = new T.Mesh(
      new T.BoxGeometry(2.2, 0.1, 0.1),
      new T.MeshBasicMaterial({ color: "#ffb000" }),
    );
    beam.visible = false;
    rc.add(beam);
    // three things on the lawn, and the neighbor who comes for them
    const TOY = [
      [
        "Wooden blocks",
        "0.4 miles away",
        (k) => {
          k.box("#ff7f42", -0.28, 0, 0, 0.5, 0.5, 0.5);
          k.box("#4b86e0", 0.28, 0, 0.05, 0.5, 0.5, 0.5);
          k.box("#ffc91f", 0, 0.5, 0, 0.5, 0.5, 0.5, 0.3);
        },
      ],
      [
        "Toy train",
        "0.8 miles away",
        (k) => {
          k.box("#4b86e0", 0, 0.2, 0, 1.2, 0.35, 0.5);
          k.box("#e0503f", -0.35, 0.55, 0, 0.45, 0.45, 0.5);
          k.cyl("#14112b", 0.35, 0.55, 0, 0.1, 0.3, 10);
          for (const x of [-0.38, 0, 0.38])
            for (const z of [-0.27, 0.27])
              k.add(
                k.P,
                new T.CylinderGeometry(0.16, 0.16, 0.08, 12),
                "#14112b",
                x,
                0.16,
                z,
                0,
                1,
                1,
                1,
                Math.PI / 2,
              );
        },
      ],
      [
        "Rain boots",
        "1.3 miles away",
        (k) => {
          for (const x of [-0.22, 0.22]) {
            k.cyl("#ffc91f", x, 0, 0, 0.15, 0.62, 12);
            k.box("#ffc91f", x, 0, 0.14, 0.28, 0.2, 0.42);
          }
        },
      ],
    ];
    const HX2 = [-3.6, -2.05, 1.15],
      toys = TOY.map((q, i) => prop("kind", q[2], HX2[i], 0, 4.05, 0.3));
    const nb = prop(
      "kind",
      (k) => {
        k.cyl("#5a2bd0", 0, 0, 0, 0.34, 1, 14, 0.22);
        k.ball("#8a5a3c", 0, 1.25, 0, 0.27);
        k.ball("#2c2430", 0, 1.35, -0.04, 0.265, 0.8);
      },
      -0.6,
      0,
      9,
    );
    let trip = null;
    // the band
    const loader = new T.TextureLoader();
    const BND = [
      ["loop", 3, 2.1],
      ["riff", 1.1, 4],
      ["dot", 4.9, 4],
      ["shred", 3, 5.5],
    ].map(([name, x, z]) => {
      const poses = ["", "-cheer"].map((suffix) => {
        const texture = loader.load(
          "/home/band/" + name + suffix + ".webp",
          () => need(),
        );
        texture.encoding = T.sRGBEncoding;
        return texture;
      });
      const g = new T.Sprite(
        new T.SpriteMaterial({
          map: poses[0],
          transparent: true,
          depthWrite: false,
          toneMapped: false,
        }),
      );
      g.center.set(0.5, 0.12);
      g.scale.setScalar(2.4);
      g.position.set(x, 0.06, z);
      TG.laya.add(g);
      const r = new T.Mesh(
        new T.RingGeometry(0.46, 0.58, 28),
        new T.MeshBasicMaterial({ color: "#ff6fbb", transparent: true }),
      );
      r.rotation.x = -Math.PI / 2;
      r.position.set(x, 0.1, z);
      TG.laya.add(r);
      return { g, r, poses, name };
    });
    const [vx, tvT] = canv(512, 268),
      tvM = new T.Mesh(
        new T.PlaneGeometry(4.45, 2.32),
        new T.MeshBasicMaterial({ map: tvT, toneMapped: false }),
      );
    tvM.position.set(1.9, 1.7, 0.775);
    TG.aark.add(tvM);
    // scaffold on the free plot: a cube, like the logo
    const frameP = prop(
      "plot",
      (k) => {
        const a = 5,
          h = a / 2,
          c = "#5b6ff5";
        for (const x of [-h, h])
          for (const z of [-h, h]) k.box(c, x, 0, z, 0.26, a, 0.26);
        for (const y of [0, a - 0.13])
          for (const q of [-h, h]) {
            k.box(c, 0, y, q, a, 0.26, 0.26);
            k.box(c, q, y, 0, 0.26, 0.26, a);
          }
        k.box("#ffc91f", -3.4, 0, -3.4, 0.34, 8.6, 0.34);
        k.box("#ffc91f", -0.6, 8.3, -3.4, 7.4, 0.3, 0.3);
        k.box("#14112b", 2, 5.6, -3.4, 0.05, 2.7, 0.05);
        k.box("#e8429c", 2, 4.9, -3.4, 1, 0.7, 1);
        k.peg(-3.2, 1.2, "#ffc91f");
        k.peg(3.5, 2.2, "#ffc91f", "#8a5a3c");
      },
      0.6,
      0.07,
      0.4,
    );

    // Street slab, cars
    const hexG = (r, h) => {
      const g = new T.CylinderGeometry(r, r, h, 6);
      return g;
    };
    const slab = new T.Mesh(
      hexG(33.5, 1.4),
      new T.MeshStandardMaterial({ color: "#bdb7ad", roughness: 1 }),
    );
    slab.rotation.y = Math.PI / 6;
    slab.position.y = -1.02;
    slab.receiveShadow = true;
    S.add(slab);
    const lot = new T.Mesh(
      hexG(10, 1),
      new T.MeshStandardMaterial({ color: "#86ab6c", roughness: 1 }),
    );
    lot.position.set(...[xz(60)[0], -0.5, xz(60)[1]]);
    lot.receiveShadow = true;
    S.add(lot);
    const cars = ["#e0503f", "#f4efe5", "#3f6fb5"].map((c) => {
      const k = kit();
      k.box(c, 0, 0.14, 0, 1.9, 0.42, 0.95);
      k.box("#3c3a48", -0.1, 0.56, 0, 1.05, 0.34, 0.84);
      const m = mesh(k.P, solid);
      S.add(m);
      return m;
    });
    const RD = Array.from({ length: 6 }, (_, i) => {
      const a = (Math.PI / 3) * i + Math.PI / 6;
      return new T.Vector3(11.3 * Math.cos(a), -0.3, 11.3 * Math.sin(a));
    });

    // ---- The cube: six plates that become the six tiles
    const SQ = [
        [5, 5],
        [0, 5],
        [-5, 5],
        [-5, -5],
        [0, -5],
        [5, -5],
      ],
      HX = SQ.map((_, i) => {
        const a = (Math.PI / 3) * i + Math.PI / 6;
        return [10 * Math.cos(a), 10 * Math.sin(a)];
      });
    const V = (x, y, z) => new T.Vector3(x, y, z),
      FACE = [
        [V(1, 0, 0), V(0, 0, 1)],
        [V(-1, 0, 0), V(0, 0, -1)],
        [V(1, 0, 0), V(0, 1, 0)],
        [V(1, 0, 0), V(0, -1, 0)],
        [V(0, 0, 1), V(-1, 0, 0)],
        [V(0, 0, -1), V(1, 0, 0)],
      ];
    // Each side of the cube is a small relief of its app: x runs right, z runs down, y comes out of the wall
    const rr = (w, d, r, h, b = 0.1) => {
      const s = new T.Shape(),
        x = w / 2 - b,
        y = d / 2 - b,
        q = Math.PI / 2;
      s.moveTo(-x + r, -y);
      s.lineTo(x - r, -y);
      s.absarc(x - r, -y + r, r, -q, 0);
      s.lineTo(x, y - r);
      s.absarc(x - r, y - r, r, 0, q);
      s.lineTo(-x + r, y);
      s.absarc(-x + r, y - r, r, q, 2 * q);
      s.lineTo(-x, -y + r);
      s.absarc(-x + r, -y + r, r, 2 * q, 3 * q);
      const g = new T.ExtrudeGeometry(s, {
        depth: h - 2 * b,
        bevelThickness: b,
        bevelSize: b,
        bevelSegments: 3,
        curveSegments: 10,
      });
      g.rotateX(-q);
      g.translate(0, b, 0);
      return g;
    };
    const CR = "#fbf6ec",
      ICN = 3.7,
      IP = [
        [0, 0],
        [0, 0.35],
        [0, -1.5],
        [0, 0.55],
        [0, 0],
        [0, -0.35],
      ],
      man = (k, x, z, c, s) => {
        k.cyl(c, x, 0.55, z, 0.36, 0.95, 16, 0.22);
        k.ball(s, x, 1.78, z, 0.29);
      };
    const RELIEF = [
      (k) => {
        for (let i = 0; i < 8; i++)
          k.box(
            i % 2 ? "#3fae4a" : "#55bd5c",
            0,
            0.46,
            -3.57 + i * 1.02,
            7.8,
            0.1,
            1.02,
          );
        const ln = (x, z, w, d) => k.box("#fff", x, 0.5, z, w, 0.11, d);
        for (const s of [-1, 1]) {
          ln(0, s * 4.08, 7.9, 0.12);
          ln(s * 3.9, 0, 0.12, 8.2);
          ln(0, s * 2.95, 4, 0.1);
          for (const q of [-1, 1]) {
            ln(q * 2, s * 3.5, 0.1, 1.15);
            k.box("#fff", q * 1.05, 0.5, s * 4.08, 0.14, 0.9, 0.14);
          }
          k.box("#fff", 0, 1.3, s * 4.08, 2.24, 0.14, 0.14);
        }
        ln(0, 0, 7.8, 0.1);
        k.add(
          k.P,
          new T.CylinderGeometry(2.7, 2.7, 0.1, 56),
          "#fff",
          0,
          0.56,
          0,
        );
        k.add(
          k.P,
          new T.CylinderGeometry(2.58, 2.58, 0.1, 56),
          "#48b452",
          0,
          0.58,
          0,
        );
        man(k, -3, -1.9, "#ffc91f", "#8a5a3c");
        man(k, 3.1, -1.2, CR, "#c99570");
        man(k, -3.1, 1.7, CR, "#e6b995");
        man(k, 2.9, 2.1, "#ffc91f", "#a87450");
        k.ball("#fff", 1.9, 0.86, 3.35, 0.27);
      },
      (k) => {
        k.add(k.P, new T.CylinderGeometry(4.05, 4.05, 0.24, 64), CR, 0, 0.6, 0);
        for (let i = 0; i < 24; i++) {
          const a = (i / 24) * Math.PI * 2;
          k.box(
            i < 10 ? "#c44a1c" : "#f3c9ae",
            Math.sin(a) * 3.55,
            0.7,
            -Math.cos(a) * 3.55,
            0.2,
            0.16,
            i % 6 ? 0.5 : 0.75,
            -a,
          );
        }
        for (const [x, c] of [
          [-1.15, "#ff9a5c"],
          [1.15, "#4a3030"],
        ])
          k.add(
            k.P,
            new T.ConeGeometry(0.78, 1.25, 4),
            c,
            x,
            1,
            -2.1,
            0,
            1,
            1,
            0.6,
            -Math.PI / 2,
          );
      },
      (k) => {
        k.add(k.P, rr(5.7, 7.7, 0.2, 0.26, 0.05), CR, 0, 0.48, -0.1);
        for (let i = 0; i < 7; i++)
          k.box(CR, -2.4 + i * 0.8, 0.5, 3.74, 0.565, 0.22, 0.565, Math.PI / 4);
        [
          [2.5, 1.1],
          [1.9, 0.9],
          [2.9, 0.9],
        ].forEach(([a, b], i) => {
          k.box("#4a4763", -2.35 + a / 2, 0.72, 1.05 + i * 0.55, a, 0.07, 0.2);
          k.box("#4a4763", 2.35 - b / 2, 0.72, 1.05 + i * 0.55, b, 0.07, 0.2);
        });
        for (let i = 0; i < 17; i++)
          k.box(
            "#14112b",
            -2.3 + i * 0.287,
            0.72,
            3.05,
            i % 3 ? 0.09 : 0.17,
            0.07,
            0.85,
          );
      },
      (k) => {
        k.add(k.P, rr(5, 5.6, 0.3, 0.3, 0.06), CR, 0, 0.46, 0.5);
        k.add(k.P, GB, "#ff7f42", 0, 0.75, -2, 0, 6.4, 2, 0.5, -Math.PI / 2);
        [
          ["#ffc91f", -3.1],
          ["#4b86e0", -2],
          ["#e8429c", 3],
        ].forEach(([c, x], i) =>
          k.box(c, x, 0.48, 3.7, 0.95, 0.95, 0.95, i * 0.2),
        );
      },
      (k) => {
        [2.2, 4.2, 6.4, 5.2, 7.6, 5.8, 6.8, 3.8, 2.6].forEach((l, i) =>
          k.add(
            k.P,
            rr(0.62, l, 0.28, 0.4, 0.06),
            i % 2 ? "#ffc4e1" : CR,
            -3.6 + i * 0.9,
            0.48,
            0,
          ),
        );
      },
      (k) => {
        k.add(k.P, rr(8, 5.4, 0.4, 0.5), "#241a4a", 0, 0.48, -0.35);
        k.box("#241a4a", 0, 0.48, 2.7, 0.5, 0.3, 1);
        k.box("#241a4a", 0, 0.48, 3.2, 3, 0.3, 0.35);
        k.box("#ffc91f", -1.2, 0.95, 1.95, 4.6, 0.1, 0.16);
      },
    ];
    const shG = (() => {
      const c = document.createElement("canvas");
      c.width = c.height = 128;
      const x = c.getContext("2d"),
        q = x.createRadialGradient(64, 64, 0, 64, 64, 64);
      q.addColorStop(0, "rgba(70,28,44,.55)");
      q.addColorStop(0.5, "rgba(70,28,44,.28)");
      q.addColorStop(1, "rgba(70,28,44,0)");
      x.fillStyle = q;
      x.fillRect(0, 0, 128, 128);
      const m = new T.Mesh(
        new T.PlaneGeometry(18, 18),
        new T.MeshBasicMaterial({
          map: new T.CanvasTexture(c),
          transparent: true,
          depthWrite: false,
        }),
      );
      m.rotation.x = -Math.PI / 2;
      m.position.y = -0.9;
      S.add(m);
      return m;
    })();
    const fill = new T.DirectionalLight("#fff1e4", 0);
    fill.position.set(60, 22, 24);
    S.add(fill);

    // ---- Mascots
    const FACES = [
      "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI1MTIiIGhlaWdodD0iNTEyIiB2aWV3Qm94PSItMjMxIC0yMzEgNDYyIDQ2MiI+PGc+PGcgdHJhbnNmb3JtPSJyb3RhdGUoMTEuNikgc2NhbGUoMC43NDE5KSB0cmFuc2xhdGUoLTM1MCAtMzUwKSI+PGNpcmNsZSBjeD0iMzUwIiBjeT0iMzUwIiByPSIyOTYiIGZpbGw9IiNmZmYiIG9wYWNpdHk9IjEuMDAiPjwvY2lyY2xlPjxwYXRoIGZpbGwtcnVsZT0iZXZlbm9kZCIgZD0iTTM1MCA0MEEzMTAgMzEwIDAgMSAxIDM1MCA2NjBBMzEwIDMxMCAwIDEgMSAzNTAgNDBaTTI0NSAxNTJDMjYyIDE1NSAyNjggMTgwIDI3NiAyMTVDMjg2IDI1NSAyOTIgMjc1IDI3OCAyOThDMjY4IDMxMiAyNDAgMzMwIDIwNSAzNTFDMTY1IDM3NiAxMjUgMzk4IDExOCA0MzJDMTA4IDQ4MiAxMzIgNTQ4IDE5MCA1OTJDMjgwIDY1NSA0NTAgNjI4IDUyNyA1NThDNjAyIDQ4MCA2MjcgMzcwIDYwNiAyNTBDNjUyIDUwMCA1MTAgNjM0IDM1MCA2MzRDMTgwIDYzNCA2NCA1MDAgNjYgMzUwQzcwIDIzMCAxNzAgMTU1IDI0NSAxNTJaTTg2IDE5MEwxMTYgMTgzQzE2NSAxNDIgMjE1IDEyMiAyNjUgMTE0QzMwMCAxMTIgMzM1IDEyNSAzNTIgMTY1QzM3MCAyMDAgMzgwIDIzOCA0MTUgMjYyQzQ3MCAyOTUgNTI1IDMzMiA1NTUgMzM1QzU4MCAzMzYgNTk3IDMyMCA1OTIgMjg1QzU3MCAxODAgNDcwIDkyIDM1MCA4OEMyNzAgODUgMTgwIDEwOCAxMDcgMTcyTDk5IDE2OFpNMzg1IDM1NUM0NDAgMzU3IDUwMCAzODUgNTQwIDQxMEM1NjIgNDI4IDU2MCA0NjAgNTQ1IDQ5MEM1MTAgNTU1IDQ0MCA1OTggMzQ1IDU5OEMyNzAgNTk4IDIwNSA1NTAgMjA0IDUwMEMyMDUgNDYwIDIzNSA0NDAgMjYyIDQxOEMzMTAgMzgwIDMzNSAzNTcgMzg1IDM1NVoiIGZpbGw9IiMwMkI3NTQiPjwvcGF0aD48L2c+PGcgdHJhbnNmb3JtPSJzY2FsZSgxKSI+PGcgdHJhbnNmb3JtPSJ0cmFuc2xhdGUoLTExMy4wIC03Mi4wKSBzY2FsZSgxLjAwMCAxLjAwMCkiPjxlbGxpcHNlIHJ4PSI2NiIgcnk9Ijc1IiBmaWxsPSIjZmZmIj48L2VsbGlwc2U+PGcgdHJhbnNmb3JtPSJ0cmFuc2xhdGUoMC4wIDAuMCkiPjxlbGxpcHNlIHJ4PSI1NiIgcnk9IjY1IiBmaWxsPSIjMEIyQTFBIj48L2VsbGlwc2U+PHBhdGggZD0iTS0zOSAxOEMtMzIgNTIgMzIgNTIgMzkgMThDMjQgMzMgLTI0IDMzIC0zOSAxOFoiIGZpbGw9IiMyM0E4NjIiPjwvcGF0aD48Y2lyY2xlIGN4PSIxOCIgY3k9Ii0yNSIgcj0iMjEuNSIgZmlsbD0iI2ZmZiI+PC9jaXJjbGU+PGNpcmNsZSBjeD0iLTIwIiBjeT0iMTUiIHI9IjEwLjUiIGZpbGw9IiNmZmYiPjwvY2lyY2xlPjxjaXJjbGUgY3g9IjIxIiBjeT0iMjEiIHI9IjUuNSIgZmlsbD0iI2ZmZiI+PC9jaXJjbGU+PC9nPjwvZz48ZyB0cmFuc2Zvcm09InRyYW5zbGF0ZSgxMTMuMCAtNzIuMCkgc2NhbGUoMS4wMDAgMS4wMDApIj48ZWxsaXBzZSByeD0iNjYiIHJ5PSI3NSIgZmlsbD0iI2ZmZiI+PC9lbGxpcHNlPjxnIHRyYW5zZm9ybT0idHJhbnNsYXRlKDAuMCAwLjApIj48ZWxsaXBzZSByeD0iNTYiIHJ5PSI2NSIgZmlsbD0iIzBCMkExQSI+PC9lbGxpcHNlPjxwYXRoIGQ9Ik0tMzkgMThDLTMyIDUyIDMyIDUyIDM5IDE4QzI0IDMzIC0yNCAzMyAtMzkgMThaIiBmaWxsPSIjMjNBODYyIj48L3BhdGg+PGNpcmNsZSBjeD0iMTgiIGN5PSItMjUiIHI9IjIxLjUiIGZpbGw9IiNmZmYiPjwvY2lyY2xlPjxjaXJjbGUgY3g9Ii0yMCIgY3k9IjE1IiByPSIxMC41IiBmaWxsPSIjZmZmIj48L2NpcmNsZT48Y2lyY2xlIGN4PSIyMSIgY3k9IjIxIiByPSI1LjUiIGZpbGw9IiNmZmYiPjwvY2lyY2xlPjwvZz48L2c+PGcgb3BhY2l0eT0iMS4wMCI+PGVsbGlwc2UgY3g9Ii05NiIgY3k9Ijk2IiByeD0iMzMuNiIgcnk9IjIxLjYiIGZpbGw9IiNGRjlEQjMiPjwvZWxsaXBzZT48cGF0aCBkPSJNLTEwNiAxMDFsNSAtMTBNLTkyIDEwMWw1IC0xMCIgc3Ryb2tlPSIjRkY2RjkxIiBzdHJva2Utd2lkdGg9IjQuNSIgc3Ryb2tlLWxpbmVjYXA9InJvdW5kIj48L3BhdGg+PGVsbGlwc2UgY3g9Ijk2IiBjeT0iOTYiIHJ4PSIzMy42IiByeT0iMjEuNiIgZmlsbD0iI0ZGOURCMyI+PC9lbGxpcHNlPjxwYXRoIGQ9Ik04NiAxMDFsNSAtMTBNMTAwIDEwMWw1IC0xMCIgc3Ryb2tlPSIjRkY2RjkxIiBzdHJva2Utd2lkdGg9IjQuNSIgc3Ryb2tlLWxpbmVjYXA9InJvdW5kIj48L3BhdGg+PHBhdGggZD0iTS0yOS45IDkyUTAgMTAwIDI5LjkgOTJRMjkuOSAxMzQuNiAwIDEzNC42US0yOS45IDEzNC42IC0yOS45IDkyWiIgZmlsbD0iIzBCMkExQSIgc3Ryb2tlPSIjMEIyQTFBIiBzdHJva2Utd2lkdGg9IjkiIHN0cm9rZS1saW5lam9pbj0icm91bmQiPjwvcGF0aD48ZWxsaXBzZSBjeD0iMCIgY3k9IjEyNS40IiByeD0iMTYuNSIgcnk9IjguOCIgZmlsbD0iI0ZGN0I4RiI+PC9lbGxpcHNlPjwvZz48L2c+PC9nPjwvc3ZnPg==",
      "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI1MTIiIGhlaWdodD0iNTEyIiB2aWV3Qm94PSItMjMxIC0yMzEgNDYyIDQ2MiI+PGc+PGcgdHJhbnNmb3JtPSJyb3RhdGUoMTEuNikgc2NhbGUoMC43NDE5KSB0cmFuc2xhdGUoLTM1MCAtMzUwKSI+PGNpcmNsZSBjeD0iMzUwIiBjeT0iMzUwIiByPSIyOTYiIGZpbGw9IiNmZmYiIG9wYWNpdHk9IjEuMDAiPjwvY2lyY2xlPjxwYXRoIGZpbGwtcnVsZT0iZXZlbm9kZCIgZD0iTTM1MCA0MEEzMTAgMzEwIDAgMSAxIDM1MCA2NjBBMzEwIDMxMCAwIDEgMSAzNTAgNDBaTTI0NSAxNTJDMjYyIDE1NSAyNjggMTgwIDI3NiAyMTVDMjg2IDI1NSAyOTIgMjc1IDI3OCAyOThDMjY4IDMxMiAyNDAgMzMwIDIwNSAzNTFDMTY1IDM3NiAxMjUgMzk4IDExOCA0MzJDMTA4IDQ4MiAxMzIgNTQ4IDE5MCA1OTJDMjgwIDY1NSA0NTAgNjI4IDUyNyA1NThDNjAyIDQ4MCA2MjcgMzcwIDYwNiAyNTBDNjUyIDUwMCA1MTAgNjM0IDM1MCA2MzRDMTgwIDYzNCA2NCA1MDAgNjYgMzUwQzcwIDIzMCAxNzAgMTU1IDI0NSAxNTJaTTg2IDE5MEwxMTYgMTgzQzE2NSAxNDIgMjE1IDEyMiAyNjUgMTE0QzMwMCAxMTIgMzM1IDEyNSAzNTIgMTY1QzM3MCAyMDAgMzgwIDIzOCA0MTUgMjYyQzQ3MCAyOTUgNTI1IDMzMiA1NTUgMzM1QzU4MCAzMzYgNTk3IDMyMCA1OTIgMjg1QzU3MCAxODAgNDcwIDkyIDM1MCA4OEMyNzAgODUgMTgwIDEwOCAxMDcgMTcyTDk5IDE2OFpNMzg1IDM1NUM0NDAgMzU3IDUwMCAzODUgNTQwIDQxMEM1NjIgNDI4IDU2MCA0NjAgNTQ1IDQ5MEM1MTAgNTU1IDQ0MCA1OTggMzQ1IDU5OEMyNzAgNTk4IDIwNSA1NTAgMjA0IDUwMEMyMDUgNDYwIDIzNSA0NDAgMjYyIDQxOEMzMTAgMzgwIDMzNSAzNTcgMzg1IDM1NVoiIGZpbGw9IiMwMkI3NTQiPjwvcGF0aD48L2c+PGcgdHJhbnNmb3JtPSJzY2FsZSgxKSI+PHBhdGggZD0iTS0xNTUgLTUyUS0xMTMgLTEwOCAtNzEgLTUyIiBzdHJva2U9IiNmZmYiIHN0cm9rZS13aWR0aD0iMzgiIGZpbGw9Im5vbmUiIHN0cm9rZS1saW5lY2FwPSJyb3VuZCIgb3BhY2l0eT0iMS4wMCI+PC9wYXRoPjxwYXRoIGQ9Ik0tMTU1IC01MlEtMTEzIC0xMDggLTcxIC01MiIgc3Ryb2tlPSIjMEIyQTFBIiBzdHJva2Utd2lkdGg9IjE4IiBmaWxsPSJub25lIiBzdHJva2UtbGluZWNhcD0icm91bmQiIG9wYWNpdHk9IjEuMDAiPjwvcGF0aD48cGF0aCBkPSJNNzEgLTUyUTExMyAtMTA4IDE1NSAtNTIiIHN0cm9rZT0iI2ZmZiIgc3Ryb2tlLXdpZHRoPSIzOCIgZmlsbD0ibm9uZSIgc3Ryb2tlLWxpbmVjYXA9InJvdW5kIiBvcGFjaXR5PSIxLjAwIj48L3BhdGg+PHBhdGggZD0iTTcxIC01MlExMTMgLTEwOCAxNTUgLTUyIiBzdHJva2U9IiMwQjJBMUEiIHN0cm9rZS13aWR0aD0iMTgiIGZpbGw9Im5vbmUiIHN0cm9rZS1saW5lY2FwPSJyb3VuZCIgb3BhY2l0eT0iMS4wMCI+PC9wYXRoPjxnIG9wYWNpdHk9IjEuMDAiPjxlbGxpcHNlIGN4PSItOTYiIGN5PSI5NiIgcng9IjMzLjYiIHJ5PSIyMS42IiBmaWxsPSIjRkY5REIzIj48L2VsbGlwc2U+PHBhdGggZD0iTS0xMDYgMTAxbDUgLTEwTS05MiAxMDFsNSAtMTAiIHN0cm9rZT0iI0ZGNkY5MSIgc3Ryb2tlLXdpZHRoPSI0LjUiIHN0cm9rZS1saW5lY2FwPSJyb3VuZCI+PC9wYXRoPjxlbGxpcHNlIGN4PSI5NiIgY3k9Ijk2IiByeD0iMzMuNiIgcnk9IjIxLjYiIGZpbGw9IiNGRjlEQjMiPjwvZWxsaXBzZT48cGF0aCBkPSJNODYgMTAxbDUgLTEwTTEwMCAxMDFsNSAtMTAiIHN0cm9rZT0iI0ZGNkY5MSIgc3Ryb2tlLXdpZHRoPSI0LjUiIHN0cm9rZS1saW5lY2FwPSJyb3VuZCI+PC9wYXRoPjxwYXRoIGQ9Ik0tMjcuOSA5MlEwIDEwMCAyNy45IDkyUTI3LjkgMTIxLjcgMCAxMjEuN1EtMjcuOSAxMjEuNyAtMjcuOSA5MloiIGZpbGw9IiMwQjJBMUEiIHN0cm9rZT0iIzBCMkExQSIgc3Ryb2tlLXdpZHRoPSI5IiBzdHJva2UtbGluZWpvaW49InJvdW5kIj48L3BhdGg+PGVsbGlwc2UgY3g9IjAiIGN5PSIxMTQuMyIgcng9IjE1LjMiIHJ5PSI1LjciIGZpbGw9IiNGRjdCOEYiPjwvZWxsaXBzZT48L2c+PC9nPjwvZz48L3N2Zz4=",
    ].map((u) => {
      const [x, t] = canv(512, 512);
      x.fillStyle = "#02b754";
      x.fillRect(0, 0, 512, 512);
      const im = new Image();
      im.onload = () => {
        x.drawImage(im, 0, 0, 512, 512);
        t.needsUpdate = true;
        need();
      };
      im.src = u;
      return t;
    });
    const grp = (f, x = 0, y = 0, z = 0) => {
      const k = kit();
      f(k);
      const g = mesh(k.P, solid);
      g.position.set(x, y, z);
      return g;
    };
    // PitchConnect's Captain: the logo as a ball, lime cap on backwards
    const headG = (() => {
      const g = new T.SphereGeometry(1, 48, 32),
        p = g.attributes.position,
        u = g.attributes.uv;
      for (let i = 0; i < p.count; i++) {
        let x = p.getX(i),
          y = p.getY(i);
        const q =
          p.getZ(i) < 0 ? 0.985 / Math.max(0.001, Math.hypot(x, y)) : 0.985;
        u.setXY(i, 0.5 + x * q * 0.5, 0.5 + y * q * 0.5);
      }
      return g;
    })();
    const captain = (tile, x, z, sc, ry) => {
      const g = new T.Group(),
        b = new T.Group(),
        mt = new T.MeshStandardMaterial({
          map: FACES[0],
          roughness: 0.7,
          emissive: "#fff",
          emissiveMap: FACES[0],
          emissiveIntensity: 0.16,
        }),
        h = new T.Mesh(headG, mt);
      h.castShadow = true;
      b.add(h);
      const cap = new T.Mesh(
        new T.SphereGeometry(1.05, 36, 14, 0, Math.PI * 2, 0, Math.PI * 0.3),
        new T.MeshStandardMaterial({
          color: "#b7ef48",
          roughness: 0.8,
          side: T.DoubleSide,
        }),
      );
      cap.castShadow = true;
      cap.rotation.x = -0.2;
      b.add(cap);
      b.add(
        grp((k) => {
          k.ball("#02973a", 0, 1.03, -0.2, 0.1);
          k.add(
            k.P,
            IS,
            "#16a34a",
            0.82,
            0.66,
            -0.5,
            0.5,
            0.5,
            0.07,
            0.34,
            0,
            -0.15,
          );
        }),
      );
      const leg = (s) => {
          const q = new T.Group();
          q.position.set(s * 0.38, -0.82, 0);
          q.add(
            grp((k) => {
              k.cyl("#02b754", 0, -0.5, 0, 0.13, 0.5, 12);
              k.cyl("#fff", 0, -0.5, 0, 0.17, 0.14, 12);
              k.add(
                k.P,
                IS,
                "#b7ef48",
                s * 0.05,
                -0.53,
                0.12,
                0,
                0.25,
                0.16,
                0.36,
              );
            }),
          );
          b.add(q);
          return q;
        },
        arm = (s) => {
          const q = new T.Group();
          q.position.set(s * 0.93, -0.18, 0.1);
          q.add(
            grp((k) => {
              k.cyl("#02b754", 0, 0, 0, 0.1, 0.62, 10);
              k.ball("#fff", 0, 0.74, 0, 0.19, 1.1);
            }),
          );
          b.add(q);
          return q;
        };
      const o = {
        g,
        b,
        mt,
        l: [leg(-1), leg(1)],
        a: [arm(-1), arm(1)],
        y: 1.5,
        hop: 0,
      };
      b.position.y = o.y;
      g.add(b);
      g.position.set(x, 0.07, z);
      g.rotation.y = ry;
      g.scale.setScalar(sc);
      TG[tile].add(g);
      return o;
    };
    const moveCap = (o, q, mood) => {
      const j =
        mood > 1
          ? Math.abs(Math.sin(q * 6.5)) * 0.75
          : mood
            ? Math.abs(Math.sin(q * 5)) * 0.28
            : Math.sin(q * 2) * 0.03;
      o.b.position.y = o.y + j;
      o.b.rotation.z = mood
        ? Math.sin(q * 6.5) * 0.1
        : Math.sin(q * 1.3) * 0.05;
      o.a[0].rotation.z =
        mood > 1 ? 0.55 + Math.sin(q * 13) * 0.2 : 2.4 + Math.sin(q * 2) * 0.1;
      o.a[1].rotation.z =
        mood > 1
          ? -0.55 - Math.sin(q * 13) * 0.2
          : -0.6 - Math.sin(q * 6) * 0.3;
      o.l[0].rotation.x = j * 0.5;
      o.l[1].rotation.x = -j * 0.5;
      const f = FACES[mood > 1 ? 1 : 0];
      if (o.mt.map !== f) o.mt.map = o.mt.emissiveMap = f;
    };
    const capA = captain("pitch", 5.2, 6.3, 1.25, 0.62),
      capB = captain("plot", -0.3, 4.75, 0.8, 0.72);
    // PaperTrail's Super Saver: a receipt in the yellow pocket, with a cape and no hands or feet
    const [sx, svT] = canv(420, 540),
      [px, pT] = canv(200, 240);
    {
      const x = sx,
        el = (c, a, b, w, h) => {
          x.fillStyle = c;
          x.beginPath();
          x.ellipse(a, b, w, h, 0, 0, 7);
          x.fill();
        };
      x.fillStyle = "#fbfbfd";
      x.beginPath();
      x.moveTo(36, 0);
      x.lineTo(310, 0);
      x.lineTo(420, 86);
      x.lineTo(420, 540);
      x.lineTo(0, 540);
      x.lineTo(0, 36);
      x.quadraticCurveTo(0, 0, 36, 0);
      x.fill();
      x.fillStyle = "#d9dbe4";
      x.beginPath();
      x.moveTo(310, 0);
      x.lineTo(420, 86);
      x.lineTo(338, 92);
      x.quadraticCurveTo(306, 92, 306, 60);
      x.fill();
      el("#f7b9b2", 74, 212, 30, 18);
      el("#f7b9b2", 332, 212, 30, 18);
      for (const a of [126, 272]) {
        el("#33210f", a, 158, 33, 40);
        el("#7a4a1c", a, 178, 20, 14);
        el("#fff", a + 9, 142, 12, 14);
        el("#fff", a - 11, 166, 6, 7);
      }
      x.fillStyle = "#33210f";
      x.beginPath();
      x.moveTo(172, 196);
      x.quadraticCurveTo(200, 206, 228, 196);
      x.quadraticCurveTo(226, 234, 200, 234);
      x.quadraticCurveTo(174, 234, 172, 196);
      x.fill();
      el("#f0817a", 200, 225, 13, 8);
      x.fillStyle = "#d9573f";
      x.fillRect(0, 262, 420, 40);
      x.fillStyle = "#ee8b72";
      x.fillRect(0, 270, 420, 6);
      el("#e3a11f", 208, 282, 38, 38);
      el("#ffd257", 208, 280, 31, 31);
      x.strokeStyle = "#4a2d0a";
      x.lineWidth = 9;
      x.lineCap = x.lineJoin = "round";
      x.beginPath();
      x.moveTo(194, 281);
      x.lineTo(205, 292);
      x.lineTo(224, 269);
      x.stroke();
      x.strokeStyle = "#8f9bb3";
      x.lineWidth = 14;
      for (const [a, y] of [
        [190, 352],
        [150, 386],
        [118, 420],
      ]) {
        x.beginPath();
        x.moveTo(64, y);
        x.lineTo(a, y);
        x.stroke();
      }
      x.fillStyle = "#8f9bb3";
      x.font = '700 104px "Sofia Sans",sans-serif';
      x.textAlign = "center";
      x.fillText("$", 318, 420);
      const y = px;
      y.fillStyle = "#fff";
      y.beginPath();
      y.moveTo(20, 10);
      y.lineTo(110, 10);
      y.bezierCurveTo(205, 10, 205, 155, 110, 155);
      y.lineTo(78, 155);
      y.lineTo(20, 222);
      y.fill("evenodd");
      y.globalCompositeOperation = "destination-out";
      y.beginPath();
      y.moveTo(76, 58);
      y.lineTo(108, 58);
      y.bezierCurveTo(146, 58, 146, 108, 108, 108);
      y.lineTo(76, 108);
      y.fill();
      y.globalCompositeOperation = "source-over";
      y.fillStyle = "#e0981f";
      y.beginPath();
      y.moveTo(20, 222);
      y.quadraticCurveTo(70, 212, 78, 155);
      y.lineTo(78, 222);
      y.fill();
    }
    const saver = (tile, x, y, z, sc, ry) => {
      const g = new T.Group(),
        b = new T.Group();
      b.add(
        grp((k) => {
          k.add(
            k.P,
            rr(2.5, 2.2, 0.42, 0.3, 0.08),
            "#e6a327",
            0,
            0.12,
            -0.42,
            0,
            1,
            1,
            1,
            Math.PI / 2,
          );
          k.add(
            k.P,
            rr(2.42, 1.5, 0.36, 0.62, 0.06),
            "#eeb233",
            0,
            -0.22,
            -0.2,
            0,
            1,
            1,
            1,
            Math.PI / 2,
          );
          k.add(
            k.P,
            rr(2.5, 1.62, 0.42, 0.3, 0.1),
            "#ffc93f",
            0,
            -0.19,
            0.32,
            0,
            1,
            1,
            1,
            Math.PI / 2,
          );
        }),
      );
      const pg = new T.PlaneGeometry(1.86, 2.4, 10, 1);
      {
        const p = pg.attributes.position;
        for (let i = 0; i < p.count; i++) p.setZ(i, -0.12 * p.getX(i) ** 2);
      }
      const pa = new T.Mesh(
        pg,
        new T.MeshStandardMaterial({
          map: svT,
          emissive: "#fff",
          emissiveMap: svT,
          emissiveIntensity: 0.2,
          alphaTest: 0.5,
          side: T.DoubleSide,
          roughness: 0.9,
        }),
      );
      pa.position.set(-0.02, 1.12, 0.2);
      pa.rotation.z = 0.05;
      pa.castShadow = true;
      b.add(pa);
      const P = new T.Mesh(
        new T.PlaneGeometry(0.82, 0.98),
        new T.MeshStandardMaterial({
          map: pT,
          transparent: true,
          emissive: "#fff",
          emissiveMap: pT,
          emissiveIntensity: 0.25,
        }),
      );
      P.position.set(0.05, -0.28, 0.66);
      b.add(P);
      const cg = new T.PlaneGeometry(1, 1, 10, 8),
        cp = new T.Mesh(
          cg,
          new T.MeshStandardMaterial({
            color: "#d9573f",
            side: T.DoubleSide,
            roughness: 0.85,
          }),
        );
      cp.castShadow = true;
      b.add(cp);
      g.add(b);
      g.position.set(x, y, z);
      g.rotation.y = ry;
      g.scale.setScalar(sc);
      TG[tile].add(g);
      return { g, b, pa, cg, x, y, z };
    };
    const moveSaver = (o, q, inn, busy) => {
      const p = o.cg.attributes.position;
      for (let j = 0; j <= 8; j++)
        for (let i = 0; i <= 10; i++) {
          const v = j / 8,
            u = i / 10 - 0.5,
            w = Math.sin(q * 3.4 + v * 4 + u * 3);
          p.setXYZ(
            j * 11 + i,
            u * mix(1.8, 4, v ** 0.8),
            1.02 - v * 2.35 + Math.abs(u) * 0.15 * v,
            -0.62 - 0.5 * v + w * 0.16 * v - 0.1 * Math.cos(u * 6),
          );
        }
      p.needsUpdate = true;
      o.cg.computeVertexNormals();
      const e = 1 - inn;
      o.g.position.set(
        o.x - 9 * e,
        o.y + 5 * e + Math.sin(q * 1.9) * 0.16,
        o.z - 3 * e,
      );
      o.b.rotation.z = Math.sin(q * 1.5) * 0.05 + e * 0.5;
      o.b.rotation.x = busy ? 0.22 : 0.04;
      o.pa.scale.y = busy ? 1 + 0.03 * Math.sin(q * 18) : 1;
    };
    const savA = saver("paper", 3.3, 4.5, 5.2, 0.78, 0.52),
      savB = saver("plot", -4.2, 3.3, 4.3, 0.66, 0.75);
    // the Pomodoro cat: naps with its eyes shut, wakes when time is up
    const catB = prop("plot", CATF, -2.6, 0.44, 4.7, 0.8);
    catB.scale.setScalar(0.72);
    const lids = (g) => {
      const q = new T.Group();
      for (const a of [-0.13, 0.15]) {
        const e = new T.Mesh(
          new T.TorusGeometry(0.065, 0.018, 6, 12, Math.PI),
          new T.MeshBasicMaterial({ color: "#2c1420" }),
        );
        e.rotation.z = Math.PI;
        e.position.set(0.52 + a, 0.69, 0.775);
        q.add(e);
      }
      g.add(q);
      return q;
    };
    const lidA = lids(catP);
    lids(catB);
    const eyesA = grp((k) => {
      for (const a of [-0.13, 0.15]) {
        k.ball("#2c1420", 0.52 + a, 0.68, 0.765, 0.062, 1.15);
        k.ball("#fff", 0.54 + a, 0.71, 0.815, 0.02);
      }
    });
    catP.add(eyesA);
    eyesA.visible = false;
    let wake = 0;
    const [zx, zT] = canv(64, 64);
    zx.fillStyle = "#4a1526";
    zx.font = '800 62px "Sofia Sans Extra Condensed",sans-serif';
    zx.textAlign = "center";
    zx.fillText("z", 32, 46);
    const zs = [0, 1, 2].map(() => {
      const q = new T.Sprite(
        new T.SpriteMaterial({ map: zT, transparent: true, depthWrite: false }),
      );
      TG.cat.add(q);
      return q;
    });
    // what they say
    const SAY = [
      [2, "cat", [1.3, 10.35, 0.7]],
      [3, "pitch", [5.2, 3.95, 6.3]],
      [4, "paper", [3.3, 6.55, 5.2]],
      [9, "plot", [-0.3, 2.7, 4.75]],
    ];
    const replies = [
      ["Prrrr…", "Five more minutes?", "Okay, one stretch!"],
      ["High five!", "Nice footwork!", "Pass it here!"],
      ["Cape mode activated!", "No paper cuts!", "Up, up and filed!"],
      ["Let’s build!", "I’ll bring the tools!", "Love that idea!"],
    ];
    const taps = SAY.map(() => 0);
    let reacting = -1,
      resetReaction;
    function react(j) {
      reacting = j;
      taps[j]++;
      clearTimeout(resetReaction);
      resetReaction = setTimeout(() => {
        reacting = -1;
        need();
      }, 1900);
      need();
    }
    const says = SAY.map((_, j) => {
      const e = document.createElement("button");
      e.className = "say";
      e.title = [
        "Pet the cat",
        "High-five the captain",
        "Watch the hero fly",
        "Cheer on the crew",
      ][j];
      e.onclick = () => react(j);
      $("labs").after(e);
      return e;
    });
    let goals = 0,
      cheer = 0,
      saved = false;
    const lines = [
      () =>
        wake > 0
          ? "Time's up. Stretch!"
          : run
            ? "Shh, focusing"
            : "Press start. I’ll nap here.",
      () =>
        cheer > 0 ? "Goal!" : joined ? "Game on!" : "Two spots left. You in?",
      () =>
        scanT >= 0
          ? "Reading it now…"
          : saved
            ? "Saved. I’ve got the dates."
            : "Got a receipt for me?",
      () => "What are we building?",
    ];
    const mascots = (q, dt) => {
      cheer = Math.max(0, cheer - dt);
      wake = Math.max(0, wake - dt);
      const n = score;
      if (n > goals) cheer = 2.6;
      goals = n;
      if (scanT >= 0) saved = true;
      if (calm) q = 0.4;
      if (near(3, 1.2) || near(1) || near(8))
        moveCap(capA, q, cheer > 0 || reacting === 1 ? 2 : joined ? 1 : 0);
      if (near(9)) {
        moveCap(capB, q, reacting === 3 ? 2 : 1);
        moveSaver(savB, q, 1, false);
        catB.scale.y = 0.72 * (1 + 0.035 * Math.sin(q * 2));
      }
      if (near(4, 1.2) || near(1) || near(8))
        moveSaver(savA, q, cur < 2 ? 1 : sm((cur - 3.5) / 0.45), scanT >= 0);
      if (!calm && reacting === 2) {
        savA.g.position.y += Math.abs(Math.sin(q * 5)) * 0.72;
        savA.b.rotation.z += Math.sin(q * 7) * 0.28;
      }
      const up2 = wake > 0 || reacting === 0;
      lidA.visible = !up2;
      eyesA.visible = up2;
      if (near(2)) {
        catP.position.y =
          8.72 + (up2 && !calm ? Math.abs(Math.sin(q * 7)) * 0.35 : 0);
      }
      zs.forEach((z, i) => {
        const u = (q * 0.32 + i / 3) % 1;
        z.visible = near(2) && !up2;
        z.position.set(
          1.35 + u * 0.7 + Math.sin(u * 6) * 0.1,
          9.75 + u * 1.25,
          0.85,
        );
        z.scale.setScalar(0.28 + u * 0.34);
        z.material.opacity = Math.sin(u * Math.PI);
      });
    };
    const talkTo = () =>
      SAY.forEach(([i, t, p], j) => {
        const e = says[j],
          o = +pans[i].style.opacity || 0;
        if (o < 0.5 || (i === 3 && joined && reacting !== 1)) {
          e.style.opacity = 0;
          e.style.visibility = "hidden";
          return;
        }
        const s =
          reacting === j
            ? replies[j][(taps[j] - 1) % replies[j].length]
            : lines[j]();
        if (e.textContent !== s) e.textContent = s;
        const c = TG[t].position;
        pv.set(c.x + p[0], c.y + p[1], c.z + p[2]).project(cam);
        const [l, tp, rt, bt] = free(i),
          w = e.offsetWidth,
          h = e.offsetHeight,
          x = cl(
            ((pv.x + 1) / 2) * W - w / 2,
            Math.max(8, l),
            Math.min(W - w - 8, rt - w),
          ),
          y = cl(((1 - pv.y) / 2) * H - h - 10, Math.max(66, tp), bt - h);
        e.style.transform = `translate(${x}px,${y}px)`;
        e.style.visibility = "visible";
        e.style.opacity = sm((o - 0.5) * 2);
      });

    const CY = 6.2,
      plates = AP.map((a, i) => {
        const [X, Y] = FACE[i],
          q = new T.Quaternion().setFromRotationMatrix(
            new T.Matrix4().makeBasis(X, Y, new T.Vector3().crossVectors(X, Y)),
          );
        const g = new T.BufferGeometry();
        g.setAttribute(
          "position",
          new T.BufferAttribute(new Float32Array(12 * 3), 3),
        );
        const ix = [];
        for (let j = 1; j < 5; j++) ix.push(0, j + 1, j);
        for (let j = 0; j < 6; j++) {
          const n = (j + 1) % 6;
          ix.push(j, n, j + 6, n, n + 6, j + 6);
        }
        g.setIndex(ix);
        const m = new T.Mesh(
          g,
          new T.MeshStandardMaterial({
            color: a[3],
            roughness: 0.85,
            flatShading: true,
            side: T.DoubleSide,
          }),
        );
        m.receiveShadow = true;
        m.castShadow = true;
        m.frustumCulled = false;
        const d = new T.Group(),
          k = kit(),
          [ix0, iz0] = IP[i];
        k.add(k.P, rr(9.2, 9.2, 0.9, 0.5, 0.14), a[3], 0, 0, 0);
        RELIEF[i](k);
        k.add(
          k.P,
          rr(ICN + 0.3, ICN + 0.3, ICN * 0.24 + 0.05, 0.8),
          "#fff",
          ix0,
          0.55,
          iz0,
        );
        d.add(mesh(k.P, solid));
        const ic = new T.Mesh(
          new T.PlaneGeometry(ICN, ICN),
          new T.MeshBasicMaterial({ transparent: true, toneMapped: false }),
        );
        ic.rotation.x = -Math.PI / 2;
        ic.position.set(ix0, 1.37, iz0);
        d.add(ic);
        d.position.y = 0.03;
        m.add(d);
        const im = new Image();
        im.onload = () => {
          const c = document.createElement("canvas");
          c.width = c.height = 384;
          const x = c.getContext("2d");
          x.beginPath();
          x.moveTo(92, 0);
          x.arcTo(384, 0, 384, 384, 92);
          x.arcTo(384, 384, 0, 384, 92);
          x.arcTo(0, 384, 0, 0, 92);
          x.arcTo(0, 0, 384, 0, 92);
          x.clip();
          x.drawImage(im, 0, 0, 384, 384);
          const t = new T.CanvasTexture(c);
          t.encoding = T.sRGBEncoding;
          t.anisotropy = 8;
          ic.material.map = t;
          ic.material.needsUpdate = true;
          need();
        };
        im.src = IC[a[0]];
        S.add(m);
        return {
          m,
          d,
          q,
          n: Y,
          c0: C("#f4efe5"),
          c1: C(a[4]),
          to: xz(a[5]),
          last: -1,
        };
      });
    const shape = (p, t) => {
      if (p.last === t) return;
      p.last = t;
      const A = p.m.geometry.attributes.position;
      for (let j = 0; j < 6; j++) {
        const x = mix(SQ[j][0], HX[j][0], t),
          z = mix(SQ[j][1], HX[j][1], t);
        A.setXYZ(j, x, 0, z);
        A.setXYZ(j + 6, x, mix(-0.05, -1, t), z);
      }
      A.needsUpdate = true;
    };
    const ID = new T.Quaternion();
    // a solid, unlit core, so a side that lifts shows a calm surface instead of the backs of the other sides
    const core = new T.Mesh(
      new T.BoxGeometry(9.8, 9.8, 9.8),
      new T.MeshBasicMaterial({ color: "#d9c6b4" }),
    );
    S.add(core);

    // ---- Cards
    const up = (c) => c.getAttribute("aria-pressed") === "true";
    // timer
    let total = 1500,
      left = 1500,
      end = 0,
      run = false,
      drawn = "";
    const mmss = () => {
      const s = Math.ceil(left);
      return (
        String((s / 60) | 0).padStart(2, "0") +
        ":" +
        String(s % 60).padStart(2, "0")
      );
    };
    const face = () => {
      const t = mmss();
      if (t === drawn) return;
      drawn = t;
      $("tt").textContent = t;
      const x = mx2;
      x.fillStyle = "#fff3e4";
      x.fillRect(0, 0, 320, 200);
      x.fillStyle = "#ffc9a8";
      x.fillRect(0, 0, 320, 24);
      x.fillStyle = "#4a1526";
      x.textAlign = "right";
      x.font = '700 17px "Sofia Sans",sans-serif';
      x.fillText(t, 308, 18);
      x.textAlign = "center";
      x.font = '800 92px "Sofia Sans Extra Condensed",sans-serif';
      x.fillText(t, 160, 128);
      x.fillStyle = "#ffd9c0";
      x.fillRect(50, 152, 220, 14);
      x.fillStyle = "#e5562b";
      x.fillRect(50, 152, (220 * left) / total, 14);
      macT.needsUpdate = true;
      if (calm && run) need();
    };
    const tog = () => {
      $("tgo").textContent = run ? "Pause" : "Start";
    };
    $("tgo").onclick = () => {
      run = !run;
      if (run) {
        if (left <= 0) left = total;
        end = Date.now() + left * 1000;
      }
      tog();
      need();
    };
    $("trs").onclick = () => {
      run = false;
      left = total;
      tog();
      face();
      need();
    };
    $("tln").onclick = (e) => {
      const b = e.target.closest("button");
      if (!b) return;
      for (const x of $("tln").children)
        x.setAttribute("aria-pressed", x === b);
      run = false;
      total = left = Number(b.dataset.seconds) || b.dataset.m * 60;
      tog();
      face();
      need();
    };
    setInterval(() => {
      if (run) {
        left = Math.max(0, (end - Date.now()) / 1000);
        if (!left) {
          run = false;
          tog();
          wake = 8;
          need();
        }
        face();
      }
    }, 250);
    face();
    document.fonts.ready.then(() => {
      drawn = "";
      face();
    });
    // receipt
    let scanT = -1;
    const pli = [...$("pl").children];
    $("remind").onclick = () => {
      const active = !up($("remind"));
      $("remind").setAttribute("aria-pressed", active);
      $("remind").textContent = active
        ? "✓ Demo reminder set · Day 27"
        : "Set return reminder";
    };
    $("scan").onclick = () => {
      $("remind").hidden = true;
      scanT = 0;
      $("scan").disabled = true;
      $("ph").textContent = "Reading the receipt";
      pli.forEach((l, i) => {
        l.classList.add("w");
        setTimeout(() => l.classList.remove("w"), 700 + i * 380);
      });
      setTimeout(() => {
        scanT = -1;
        $("scan").disabled = false;
        $("scan").textContent = "Scan it again";
        $("ph").textContent = "3 items · $118.53";
        $("remind").hidden = false;
        vz = -1;
        beam.visible = false;
        need();
      }, 2000);
      need();
    };
    // porch
    const kt = TOY.map(() => "Ask for it");
    const kui = () => {
      $("kl").innerHTML = TOY.map(
        (q, i) =>
          `<li><span>${q[0]}<small>${q[1]}</small></span><button class="btn" style="background:#1d5a40" data-k="${i}"${trip || kt[i] !== "Ask for it" ? " disabled" : ""}>${kt[i]}</button></li>`,
      ).join("");
    };
    kui();
    $("kl").onclick = (e) => {
      const b = e.target.closest("button");
      if (!b || trip) return;
      const i = +b.dataset.k;
      if (calm) {
        kt[i] = "Passed on";
        toys[i].visible = false;
        if (kt.every((x) => x === "Passed on"))
          setTimeout(() => {
            kt.fill("Ask for it");
            toys.forEach((t) => (t.visible = true));
            kui();
            need();
          }, 2500);
        kui();
        return need();
      }
      kt[i] = "On the way";
      trip = { i, t: 0 };
      kui();
      need();
    };
    // band
    const bd = [...$("band").children];
    let ac,
      out,
      beat = 0,
      loop = 0,
      nt = 0;
    const tone = (f, t, d, v, w, to) => {
      const o = ac.createOscillator(),
        g = ac.createGain();
      o.type = w;
      o.frequency.setValueAtTime(f, t);
      if (to) o.frequency.exponentialRampToValueAtTime(to, t + d);
      g.gain.setValueAtTime(v, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + d);
      o.connect(g).connect(out);
      o.start(t);
      o.stop(t + d);
    };
    const hiss = (t, d, v) => {
      const n = ac.createBufferSource(),
        b = ac.createBuffer(1, ac.sampleRate * d, ac.sampleRate),
        x = b.getChannelData(0),
        g = ac.createGain(),
        h = ac.createBiquadFilter();
      for (let i = 0; i < x.length; i++)
        x[i] = (Math.random() * 2 - 1) * (1 - i / x.length);
      h.type = "highpass";
      h.frequency.value = 3500;
      n.buffer = b;
      g.gain.value = v;
      n.connect(h).connect(g).connect(out);
      n.start(t);
    };
    const hz = (m) => 440 * 2 ** ((m - 69) / 12),
      BA = [45, 0, 0, 45, 0, 0, 48, 0, 41, 0, 0, 41, 0, 43, 0, 43],
      CH = [
        [57, 60, 64],
        [53, 57, 60],
      ],
      LE = [76, 0, 74, 72, 0, 69, 0, 72, 0, 74, 0, 69, 67, 0, 69, 0];
    const step = (k, t) => {
      const on = bd.map(up);
      if (on[0]) {
        if (k % 8 === 0 || k === 10) tone(150, t, 0.22, 0.9, "sine", 45);
        if (k % 8 === 4) hiss(t, 0.16, 0.5);
        if (k % 2 === 0) hiss(t, 0.04, 0.18);
      }
      if (on[1] && BA[k]) tone(hz(BA[k]), t, 0.28, 0.38, "triangle");
      if (on[2] && (k % 8 === 2 || k % 8 === 5))
        CH[k >> 3].forEach((m) => tone(hz(m), t, 0.3, 0.09, "sawtooth"));
      if (on[3] && LE[k]) tone(hz(LE[k]), t, 0.24, 0.11, "square");
    };

    let jamOn = false;
    const setPlayer = (b, on) => {
      b.setAttribute("aria-pressed", on);
      b.querySelector("img").src =
        "/home/band/" +
        BND[bd.indexOf(b)].name +
        (on ? "-cheer" : "") +
        ".webp";
    };
    const quiet = () => {
      clearInterval(loop);
      loop = 0;
      jamOn = false;
      bd.forEach((b) => setPlayer(b, false));
      need();
      $("jam").textContent = "Tap a player to bring them in.";
    };
    $("band").onclick = (e) => {
      const b = e.target.closest("button");
      if (!b) return;
      setPlayer(b, !up(b));
      const n = bd.filter(up).length;
      if (!n) return quiet();
      jamOn = true;
      $("jam").textContent =
        n === 4
          ? "Full band. Drop one out and bring it back."
          : `${n} of 4 playing. Add another.`;
      need();
      if (!ac) {
        try {
          ac = new AudioContext();
          out = ac.createGain();
          out.gain.value = 0.5;
          out.connect(ac.destination);
        } catch {
          return;
        }
      }
      ac.resume();
      if (!loop) {
        beat = 0;
        nt = ac.currentTime + 0.06;
        loop = setInterval(() => {
          if (document.hidden || Math.abs(cur - 6) > 0.45) return quiet();
          while (nt < ac.currentTime + 0.15) {
            step(beat % 16, nt);
            beat++;
            nt += 0.15;
          }
        }, 60);
      }
    };
    // tv
    let pos = 10,
      ply = !calm,
      ep = 4,
      tvC = 0,
      quad = false,
      au = 0;
    const TVS = [
      ["#3b1a8f", "#ff9d5c", "#8a3f9a", "#43207f", "#220f52"],
      ["#1f6f8f", "#bdf0e2", "#3f9f9a", "#1f6b73", "#0e3f4c"],
      ["#3567c9", "#ffd59a", "#4b86e0", "#2a55a8", "#152f6b"],
      ["#8a2f5c", "#ffc08a", "#c9558f", "#7a2a5c", "#3c1238"],
    ];
    const view1 = (q, X, Y, w, h) => {
      const x = vx,
        z = TVS[q],
        o = pos * (1 + q * 0.35);
      x.save();
      x.beginPath();
      x.rect(X, Y, w, h);
      x.clip();
      x.translate(X, Y);
      x.scale(w / 512, h / 268);
      const g = x.createLinearGradient(0, 0, 0, 268);
      g.addColorStop(0, z[0]);
      g.addColorStop(1, z[1]);
      x.fillStyle = g;
      x.fillRect(0, 0, 512, 268);
      x.fillStyle = "#ffe9b0";
      x.beginPath();
      x.arc([350, 170, 300, 210][q], 118 + ((o * 0.5) % 60), 38, 0, 7);
      x.fill();
      const hill = (c, y, a, s, k) => {
        x.fillStyle = c;
        x.beginPath();
        x.moveTo(0, 268);
        for (let i = 0; i <= 512; i += 8)
          x.lineTo(
            i,
            y -
              a * Math.abs(Math.sin((i + q * 90 + o * k) / s)) -
              a * 0.3 * Math.sin((i + o * k) / (s * 0.37)),
          );
        x.lineTo(512, 268);
        x.fill();
      };
      hill(z[2], 170, 80, 120, 3);
      hill(z[3], 212, 42, 90, 6);
      hill(z[4], 246, 22, 70, 11);
      x.restore();
    };
    $("seek").oninput = () => {
      pos = Number($("seek").value);
      show();
      need();
    };
    const show = () => {
      $("seek").hidden = quad;
      $("seek").value = Math.round(pos);
      const x = vx;
      if (quad) {
        x.fillStyle = "#120a2e";
        x.fillRect(0, 0, 512, 268);
        for (let q = 0; q < 4; q++) {
          const X = q % 2 ? 259 : 5,
            Y = q > 1 ? 137 : 5;
          view1(q, X, Y, 248, 126);
          x.font = '700 20px "Sofia Sans",sans-serif';
          x.textAlign = "left";
          const t =
            q === au
              ? "Channel " + (q + 1) + "  selected"
              : "Channel " + (q + 1);
          x.fillStyle = q === au ? "#ffd21f" : "#120a2ecc";
          x.fillRect(X + 8, Y + 92, x.measureText(t).width + 16, 26);
          x.fillStyle = q === au ? "#14112b" : "#fff";
          x.fillText(t, X + 16, Y + 112);
          if (q === au) {
            x.strokeStyle = "#ffd21f";
            x.lineWidth = 6;
            x.strokeRect(X, Y, 248, 126);
          }
        }
      } else {
        view1(au, 0, 0, 512, 268);
        x.fillStyle = "#fff5";
        x.fillRect(0, 260, 512, 8);
        x.fillStyle = "#ffd21f";
        x.fillRect(0, 260, 5.12 * pos, 8);
      }
      tvT.needsUpdate = true;
      $("one").setAttribute("aria-pressed", !quad);
      $("four").setAttribute("aria-pressed", quad);
      $("aud").disabled = !quad;
      $("play").textContent = ply ? "Pause" : "Play";
      $("ep").textContent = quad ? `Channel ${au + 1} selected` : "Movie night";
    };
    $("one").onclick = () => {
      quad = false;
      show();
      need();
    };
    $("four").onclick = () => {
      quad = true;
      show();
      need();
    };
    $("aud").onclick = () => {
      au = (au + 1) % 4;
      show();
      need();
    };
    $("play").onclick = () => {
      ply = !ply;
      show();
      need();
    };
    show();
    document.fonts.ready.then(show);
    const near = (i, w = 0.75) => Math.abs(cur - i) < w;
    const scenes = (now, dt) => {
      const q = now / 1000;
      mascots(q, dt);
      if (near(2))
        catP.scale.set(
          1,
          1 + (calm ? 0 : 0.035 * Math.sin(q * (run ? 1.5 : 2.1))),
          1,
        );
      print(calm ? 1 : mix(0.34, 1, sm((cur - 3.55) / 0.4)));
      if (scanT >= 0) {
        scanT += dt;
        const [y, z] = bend(0.72 * (1 - cl(scanT / 1.7)));
        beam.visible = true;
        beam.position.set(0, y, z + 0.08);
      }
      nb.visible = !!trip;
      if (trip) {
        const k = trip;
        k.t += dt;
        const T0 = 1.7,
          T1 = 2.3,
          T2 = 4.2,
          to = [HX2[k.i], 4.9],
          hm = [-0.6, 9.4],
          p = k.t < T0 ? k.t / T0 : k.t < T1 ? 1 : 1 - (k.t - T1) / (T2 - T1);
        const gx = p < 0.55 ? hm[0] : mix(hm[0], to[0], (p - 0.55) / 0.45),
          gz = p < 0.55 ? mix(hm[1], to[1], p / 0.55) : to[1];
        nb.position.set(
          gx,
          Math.abs(Math.sin(k.t * 9)) * 0.14 * (p < 1 ? 1 : 0),
          gz,
        );
        const t = toys[k.i];
        if (k.t > T0) {
          const u = sm((k.t - T0) / (T1 - T0));
          t.position.set(
            mix(HX2[k.i], gx, u),
            mix(0, 1.62 + nb.position.y, u),
            mix(4.05, gz, u),
          );
        }
        if (k.t >= T2) {
          t.visible = false;
          kt[k.i] = "Passed on";
          trip = null;
          if (kt.every((x) => x === "Passed on"))
            setTimeout(() => {
              kt.fill("Ask for it");
              toys.forEach((o, i) => {
                o.visible = true;
                o.position.set(HX2[i], 0, 4.05);
              });
              kui();
              need();
            }, 3000);
          kui();
        }
      }
      if (near(6)) {
        BND.forEach((o, i) => {
          const on = up(bd[i]),
            h =
              on && !calm
                ? Math.abs(Math.sin((q * Math.PI) / 0.6 + (i % 2) * 1.57)) *
                  0.22
                : 0;
          o.g.position.y = 0.06 + h;
          o.g.material.map = o.poses[Number(on)];
          o.g.material.rotation = calm
            ? 0
            : on
              ? Math.sin((q * Math.PI) / 0.6) * 0.09
              : Math.sin(q * 2 + i) * 0.035;
          o.r.visible = on;
          o.r.scale.setScalar(1 + h * 1.6);
        });
      }
      if (near(7) || near(8)) {
        if (ply && (!calm || near(7))) {
          pos += dt * 3.2;
          if (pos >= 100) {
            pos = 0;
            ep++;
          }
          tvC += dt;
          if (tvC > 0.07) {
            tvC = 0;
            show();
          }
        }
      }
      const fs = sm((cur - 8.35) / 0.5);
      frameP.visible = fs > 0.01;
      frameP.scale.set(1, Math.max(0.001, fs), 1);
    };

    // ---- The pickup game
    const HOME = [
        [-5.6, 0],
        [-3.3, -2.4],
        [-3.1, 2.3],
        [-1.3, -0.9],
        [1.6, 1.9],
        [5.6, 0],
        [3.3, 2.5],
        [3.2, -2.4],
        [1.3, 0.8],
        [-1.7, -2.9],
      ],
      NM = ["AL", "SM", "KT", "JO", "YOU", "RB", "DN", "EV", "MA", "LU"],
      team = (i) => (i < 5 ? 0 : 1),
      gone = new Set([4, 9]);
    const SK = ["#c99570", "#8a5a3c", "#e6b995", "#a87450"];
    const fig = NM.map((_, i) => {
      const k = kit();
      k.cyl(team(i) ? "#fbfaf6" : "#ffc91f", 0, 0.28, 0, 0.3, 0.72, 14, 0.2);
      k.cyl(team(i) ? "#3f6fb5" : "#14112b", 0, 0, 0, 0.24, 0.32, 14, 0.28);
      k.ball(SK[i % 4], 0, 1.22, 0, 0.25);
      k.ball("#2c2430", 0, 1.32, -0.04, 0.245, 0.8);
      const m = mesh(k.P, solid);
      S.add(m);
      return { m, x: HOME[i][0], z: HOME[i][1], v: 0 };
    });
    const mark = [4, 9].map((i) => {
      const r = new T.Mesh(
        new T.RingGeometry(0.42, 0.56, 32),
        new T.MeshBasicMaterial({ color: "#ffe27a", transparent: true }),
      );
      r.rotation.x = -Math.PI / 2;
      r.position.set(HOME[i][0], 0.1, HOME[i][1]);
      S.add(r);
      return r;
    });
    const you = new T.Mesh(
      new T.RingGeometry(0.44, 0.55, 32),
      new T.MeshBasicMaterial({ color: "#fff" }),
    );
    you.rotation.x = -Math.PI / 2;
    S.add(you);
    const ballM = new T.Mesh(
      new T.SphereGeometry(0.2, 16, 12),
      new T.MeshStandardMaterial({ color: "#fff", roughness: 0.5 }),
    );
    ballM.castShadow = true;
    S.add(ballM);
    const b = {
      x: 0,
      z: 0,
      y: 0,
      f: [0, 0],
      t: [0, 0],
      k: 1,
      w: 0.5,
      at: 3,
    };
    let score = 0;
    // A five-shot challenge. The keeper's position at kick time decides each save.
    let joined = false,
      attempts = 0,
      aim = 0,
      guarded = 0,
      phase = 0,
      flight = null,
      result = "";

    const lanes = [...$("aim").children];
    function updateGoal() {
      lanes.forEach((button, i) => {
        button.classList.toggle("guarded", guarded === i - 1);
        button.setAttribute("aria-pressed", aim === i - 1);
        button.setAttribute(
          "aria-label",
          button.textContent + (guarded === i - 1 ? ", guarded" : ""),
        );
      });
    }
    function ui() {
      $("slots").hidden = joined;
      $("slots").style.display = joined ? "none" : "flex";
      $("slots").innerHTML = NM.map((n, i) =>
        gone.has(i)
          ? '<i class="o">+</i>'
          : `<i class="${team(i) ? "" : "y"}">${n}</i>`,
      ).join("");
      $("match").hidden = !joined;
      $("join").textContent = joined ? "Leave" : "Take a spot";
      $("st").textContent = joined
        ? `${result} ${score} ${score === 1 ? "goal" : "goals"} · ${attempts}/5 shots`
        : "8 of 10 in";
      $("shoot").textContent = attempts === 5 ? "Play again" : "Shoot";
      $("pass").disabled = !!flight || attempts === 5;
      $("shoot").disabled = !!flight;
      updateGoal();
    }
    function kickoff() {
      attempts = score = phase = guarded = aim = 0;
      flight = null;
      result = "Kickoff!";
      b.at = joined ? 4 : 3;
      b.k = 1;
      b.w = 0.4;
      b.y = 0;
      cheer = 0;
      goals = 0;
      fig.forEach((f, i) => {
        [f.x, f.z] = HOME[i];
      });
      b.x = fig[b.at].x + 0.35;
      b.z = fig[b.at].z;
      b.t = [b.x, b.z];
      ui();
      need();
    }
    $("join").onclick = () => {
      joined = !joined;
      for (const i of [4, 9]) joined ? gone.delete(i) : gone.add(i);
      kickoff();
    };
    lanes.forEach(
      (btn) =>
        (btn.onclick = () => {
          aim = Number(btn.dataset.lane);
          updateGoal();
          need();
        }),
    );
    function playTo(player) {
      if (!joined || flight || attempts === 5 || player === b.at) return;
      const shooting = player === null;
      const blocked = aim === guarded;
      const [x, z] = shooting
        ? [blocked ? 5.6 : 6.8, aim * 0.8]
        : [fig[player].x + 0.35, fig[player].z];
      flight = {
        fromX: b.x,
        fromZ: b.z,
        x,
        z,
        player,
        blocked,
        t: 0,
        duration: Math.max(0.32, Math.hypot(x - b.x, z - b.z) / 10),
      };
      result = shooting ? "Shot!" : "Pass!";
      ui();
      need();
    }
    $("pass").onclick = () => playTo((b.at % 4) + 1);
    $("shoot").onclick = () => (attempts === 5 ? kickoff() : playTo(null));
    function playMatch(dt) {
      if (!near(3, 0.5)) return;
      if (!flight && attempts < 5 && !calm) {
        phase += dt * 2;
        const next = Math.round(Math.sin(phase));
        if (next !== guarded) {
          guarded = next;
          updateGoal();
        }
      }
      fig[5].z = calm ? guarded * 0.8 : Math.sin(phase) * 0.8;
      if (!flight) return;
      const f = flight;
      f.t = calm ? 1 : Math.min(1, f.t + dt / f.duration);
      b.x = mix(f.fromX, f.x, f.t);
      b.z = mix(f.fromZ, f.z, f.t);
      b.y = Math.sin(f.t * Math.PI) * 0.55;
      if (f.t < 1) return;
      if (f.player === null) {
        attempts++;
        if (!f.blocked) score++;
        result = f.blocked ? "Saved!" : "Goal!";
        b.at = 4;
      } else {
        b.at = f.player;
        result = "Nice pass!";
      }
      if (calm) guarded = ((guarded + 2) % 3) - 1;
      else if (f.player !== null) {
        phase = fig[b.at].z > 0 ? Math.PI / 2 : -Math.PI / 2;
        guarded = Math.round(Math.sin(phase));
      }
      b.x = fig[b.at].x + 0.35;
      b.z = fig[b.at].z;
      b.y = 0;
      flight = null;
      ui();
      need();
    }
    ui();
    // Keep the pickup group warming up before the visitor joins.
    function warmup(dt) {
      b.k = Math.min(1, b.k + dt);
      b.x = mix(b.f[0], b.t[0], b.k);
      b.z = mix(b.f[1], b.t[1], b.k);
      b.y = 0.4 * Math.sin(Math.PI * b.k);
      if (b.k === 1 && (b.w -= dt) <= 0) {
        const players = fig.filter((_, i) => !gone.has(i));
        const next = players[Math.floor(Math.random() * players.length)];
        b.f = [b.x, b.z];
        b.t = [next.x + 0.35, next.z];
        b.k = 0;
        b.w = 0.4;
      }
    }
    const game = (dt) => {
      if (joined) playMatch(dt);
      else warmup(dt);
      fig.forEach((f, i) => {
        f.m.visible = !gone.has(i) && grown > 0.9;
        if (gone.has(i)) return;
        const gk = i === 0 || i === 5,
          h = HOME[i],
          tx = joined ? h[0] : h[0] + (b.x - h[0]) * (gk ? 0.03 : 0.24),
          tz = joined ? f.z : h[1] + (b.z - h[1]) * (gk ? 0.22 : 0.24),
          dx = tx - f.x,
          dz = tz - f.z,
          l = Math.hypot(dx, dz),
          v = Math.min(3.4, l * 2.4);
        if (l > 0.02) {
          f.x += (dx / l) * v * dt;
          f.z += (dz / l) * v * dt;
          f.a = Math.atan2(dx, dz);
        }
        f.v += v * dt * 4.6;
        f.m.position.set(
          f.x,
          Math.abs(Math.sin(f.v)) * 0.16 * Math.min(1, v),
          f.z,
        );
        f.m.rotation.set(0, f.a || 0, Math.sin(f.v) * 0.1 * Math.min(1, v));
      });
      ballM.position.set(b.x, 0.22 + b.y, b.z);
      ballM.rotation.x += dt * 4;
      you.visible = joined && grown > 0.9;
      you.position.set(fig[b.at].x, 0.11, fig[b.at].z);
    };

    // ---- Light through the day: [minute, sky top, sky bottom, sun colour, sun, ambient]
    const DAY = [
      [360, "#f0b9a4", "#fbe3cf", "#ffc79a", 0.75, 0.5],
      [435, "#c9dcec", "#fce9d4", "#ffdcb4", 0.95, 0.58],
      [480, "#bfe0ee", "#f6efe0", "#ffe7c4", 1, 0.62],
      [630, "#a9d8ef", "#eaf4f2", "#fff6e6", 1.1, 0.7],
      [900, "#a3d3ec", "#f0f1e6", "#fff1d8", 1.08, 0.68],
      [1080, "#f2b183", "#fbdcb4", "#ffb56b", 1, 0.52],
      [1170, "#7b5a93", "#eb9a7d", "#ff8f5a", 0.55, 0.42],
      [1230, "#2b2560", "#6b4a86", "#8f95e8", 0.2, 0.24],
      [1320, "#14112f", "#2c2459", "#7f8cf0", 0.17, 0.18],
      [1600, "#14112f", "#3a2c63", "#7f8cf0", 0.14, 0.18],
      [1730, "#8a7bb0", "#f0b59a", "#ffb38a", 0.45, 0.42],
      [1830, "#f3c7a8", "#fdeedd", "#ffd2a0", 0.85, 0.58],
    ];
    const c1 = C("#000"),
      c2 = C("#000");
    const lerpC = (a, b, t) => c1.set(a).lerp(c2.set(b), t);
    let dark = null;
    const light = (m) => {
      let i = 0;
      while (i < DAY.length - 2 && m > DAY[i + 1][0]) i++;
      const a = DAY[i],
        z = DAY[i + 1],
        t = cl((m - a[0]) / (z[0] - a[0])),
        st = $("stage").style;
      const top = "#" + lerpC(a[1], z[1], t).getHexString(),
        bot = "#" + lerpC(a[2], z[2], t).getHexString();
      st.setProperty("--s1", top);
      st.setProperty("--s2", bot);
      sun.color.copy(lerpC(a[3], z[3], t));
      sun.intensity = mix(a[4], z[4], t);
      sky.intensity = mix(a[5], z[5], t);
      sky.color.copy(lerpC(a[1], z[1], t)).lerp(c2.set("#fff"), 0.45);
      const nite = sm((m - 1100) / 120) * (1 - sm((m - 1620) / 120)),
        dm = m > 1600 ? m - 1440 : m,
        th = dm < 1200 ? ((Math.max(dm, 360) - 330) / 870) * Math.PI : 0.9;
      sun.position.set(
        -Math.cos(th) * 60,
        14 + Math.sin(th) * 62,
        26 + Math.sin(th) * 12,
      );
      glass.emissiveIntensity = nite * 1.25;
      gm.opacity = nite * 0.62;
      tv.emissiveIntensity = nite * 1.25;
      flood.intensity = nite * 1.5;
      const d = m > 1135 && m < 1712;
      if (d !== dark) {
        dark = d;
        st.setProperty("--f", d ? "#fff" : "#14112b");
      }
      const M = (Math.round(m / 5) * 5) % 1440,
        h = Math.floor(M / 60),
        q = M % 60;
      $("clock").textContent =
        `${((h + 11) % 12) + 1}:${String(q).padStart(2, "0")} ${h < 12 ? "am" : "pm"}`;
    };

    // ---- Camera and scroll
    let W,
      H,
      wide,
      grown = 0,
      cur = null,
      tx = 0,
      ty = 0,
      mx = 0,
      my = 0,
      prev = 0,
      raf = 0,
      warp = 0;
    const pans = [...document.querySelectorAll(".pan")];
    const size = () => {
      W = $("stage").clientWidth;
      H = $("stage").clientHeight;
      wide = W >= 900;
      R.setPixelRatio(
        Math.min(devicePixelRatio || 1, lvl ? (lvl > 1 ? 1 : 1.25) : 2),
      );
      R.setSize(W, H, false);
      pin();
    };
    let vz = -1;
    const layoutObserver = new ResizeObserver(() => {
      vz = -1;
      need();
    });
    pans.forEach((p) => {
      layoutObserver.observe(p.firstElementChild);
      layoutObserver.observe(p.lastElementChild);
    });
    const mask = (i) => {
      if (vz === i) return;
      vz = i;
      if (wide) return;
      const p = pans[i],
        t = p.querySelector(".top");
      $("veil").style.setProperty("--v1", p.offsetTop + t.offsetHeight + "px");
      $("veil").style.setProperty(
        "--v2",
        p.offsetTop + p.lastElementChild.offsetTop + "px",
      );
    };
    // view: what to frame (world width, height), target, turn, tilt; region: the free part of the screen
    const VW = [
      [17.5, 20.5, 0, CY, 0, 45, 35.3],
      [63, 47, 0, 0, 0, 45, 35.3],
      [9.5, 9, -20.6, 10, -0.5, 28, 30],
      [21, 20, 0, 0.6, 0, 36, 42],
      [10.5, 9.6, -9.5, 2.7, 20.8, 30, 28],
      [14, 13, 19, 1.7, 2, 22, 34],
      [8.6, 8.2, 12.8, 1.1, -13.2, -14, 31],
      [10.5, 9.5, -7.8, 2, -15.6, 33, 24],
      [63, 47, 0, 0, 0, 38, 33],
      [17, 16.5, 8.9, 3.2, 18.5, 42, 32],
    ];
    const KX = [0, 0.25],
      KY = [0, 0];
    {
      let a = 0.25;
      for (let i = 1; i < 10; i++) {
        a += 0.9;
        KX.push(a);
        KY.push(i);
        a += i === 3 ? 0.9 : i === 9 ? 0.35 : 0.45;
        KX.push(a);
        KY.push(i);
      }
    }
    const at = (v) => {
      for (let i = 1; i < KX.length; i++)
        if (v <= KX[i])
          return mix(KY[i - 1], KY[i], (v - KX[i - 1]) / (KX[i] - KX[i - 1]));
      return 9;
    };
    const seat = [
      ["cutecat", 2],
      ["pitchconnect", 3],
      ["papertrail", 4],
      ["kindoop", 5],
      ["laya", 6],
      ["aark", 7],
    ];
    const pin = () => {
      for (const [n, i] of seat)
        $(n).style.top = (KX[KY.indexOf(i)] + 0.06) * H + "px";
      $("apps").style.top = (KX[KY.indexOf(1)] + 0.06) * H + "px";
      $("products").style.top = $("apps").style.top;
      $("track").style.height = (KX[KX.length - 1] + 1) * H + "px";
    };
    $("tl").innerHTML = seat
      .map(([n, i]) => {
        const a = AP[[1, 0, 2, 3, 4, 5][i - 2]];
        return `<a href="#${n}" aria-label="${a[1]}, ${a[2]}" title="${a[1]}, ${a[2]}"><i class="ic" style="background-image:url(${IC[a[0]]})"></i></a>`;
      })
      .join("");
    const tls = [...$("tl").children];
    const free = (i) => {
      const p = pans[i];
      if (wide)
        return [
          p.offsetLeft + p.offsetWidth + 10,
          70,
          W - (i > 1 && i < 8 ? Math.max(16, W * 0.04) + 70 : 16),
          H - 24,
        ];
      const t = p.querySelector(".top"),
        b = p.lastElementChild;
      return [
        10,
        p.offsetTop + t.offsetTop + t.offsetHeight + 4,
        W - 10,
        b === t ? H - 20 : p.offsetTop + b.offsetTop - 6,
      ];
    };
    const view = (i) => {
      const v = VW[i],
        [l, t, r, b] = free(i),
        u = Math.max(v[0] / (r - l), v[1] / (b - t));
      return [u, (l + r) / 2 - W / 2, (t + b) / 2 - H / 2, ...v.slice(2)];
    };
    const TM = [390, 435, 480, 630, 780, 900, 1080, 1260, 1305, 1830],
      pv = new T.Vector3();
    // the cube turns a quarter at a time, or follows a sideways drag
    const QT = Math.PI / 2,
      YA = new T.Vector3(0, 1, 0),
      sq = new T.Quaternion(),
      pn = new T.Vector3();
    let spA = 0,
      spG = 0,
      nx = 0,
      drag = null;
    // physics: the cube has momentum and friction, and springs settle it on a corner view
    let spV = 0,
      spin = false,
      lean = 0,
      leanV = 0,
      hop = 0,
      hopV = 0;
    const LX = new T.Vector3(),
      lq = new T.Quaternion();
    const spring = (x, v, to, k, c, dt) => {
      const n = Math.max(1, Math.ceil(dt / 0.008)),
        h = dt / n;
      for (let i = 0; i < n; i++) {
        v += ((to - x) * k - v * c) * h;
        x += v * h;
      }
      return [x, v];
    };
    const settle = () => {
      spin = false;
      spG = Math.round((calm ? spG : spA + spV * 0.25) / QT) * QT;
    };
    // each side of the cube opens its app's scene
    let ptr = null,
      hov = null;
    const HINT = $("hint").textContent,
      GOTO = [
        "pitchconnect",
        "cutecat",
        "papertrail",
        "kindoop",
        "laya",
        "aark",
      ],
      ray = new T.Raycaster(),
      HIT = new T.Box3(
        new T.Vector3(-5.9, -5.9, -5.9),
        new T.Vector3(5.9, 5.9, 5.9),
      );
    const pick = (x, y) => {
      const q = $("gl").getBoundingClientRect();
      ray.setFromCamera(
        {
          x: ((x - q.left) / q.width) * 2 - 1,
          y: 1 - ((y - q.top) / q.height) * 2,
        },
        cam,
      );
      // test against a still cube, not the moving sides, so a side that lifts can't slip out from under the pointer
      const iq = sq.clone().invert(),
        l = ray.ray;
      l.origin.y -= CY;
      l.origin.applyQuaternion(iq);
      l.direction.applyQuaternion(iq);
      const h = l.intersectBox(HIT, new T.Vector3());
      return h
        ? plates.reduce((a, p) => (p.n.dot(h) > a.n.dot(h) ? p : a))
        : null;
    };
    const need = () => {
      raf = raf || requestAnimationFrame(frame);
    };
    let fr = [],
      lvl = 0;
    const slow = (now) => {
      if (calm || lvl > 1) return;
      if (prev && now - prev < 250) fr.push(now - prev);
      if (fr.length > 50) {
        const m = fr.sort((a, b) => a - b)[25];
        fr = [];
        if (m > 26) {
          lvl++;
          if (lvl === 1) R.setPixelRatio(Math.min(devicePixelRatio || 1, 1.25));
          else {
            R.setPixelRatio(1);
            sun.shadow.mapSize.set(1024, 1024);
            if (sun.shadow.map) {
              sun.shadow.map.dispose();
              sun.shadow.map = null;
            }
          }
          R.setSize(W, H, false);
        }
      }
    };
    // travel: a jump flies straight to its scene instead of racing through every scene in between
    let fly = null,
      K = null,
      curV = 0;
    const STOP = { track: 0, apps: 1, ...Object.fromEntries(seat) },
      ease = (t) => {
        t = cl(t);
        return t * t * t * (t * (t * 6 - 15) + 10);
      },
      vf = (c) =>
        c > 8
          ? sm((c - 8.35) / 0.35)
          : cl(Math.min((c - 1.45) / 0.3, (7.6 - c) / 0.3));
    // move the camera from A to B, rising on the way when the two places are far apart
    const glide = (A, B, t) => {
      const a = Math.log(A[0]),
        b = Math.log(B[0]),
        d = Math.hypot(B[3] - A[3], B[4] - A[4], B[5] - A[5]),
        top = Math.log(
          Math.max(1e-6, Math.min(view(1)[0], (d * 1.5) / Math.min(W, H))),
        );
      return A.map((v, j) =>
        j
          ? mix(v, B[j], t)
          : Math.exp(
              mix(a, b, t) +
                Math.max(0, top - (a + b) / 2) * Math.sin(Math.PI * t) ** 2,
            ),
      );
    };
    const travel = (id) => {
      const to = STOP[id],
        r = $("track").getBoundingClientRect();
      if (calm || to === undefined || !K || r.top > 1 || r.bottom < H - 2)
        return false;
      const y = to
        ? $(id).getBoundingClientRect().top + scrollY
        : r.top + scrollY;
      if (fly || Math.abs(cur - to) > 0.05) {
        const B = view(to),
          d = Math.hypot(B[3] - K[3], B[5] - K[5]);
        fly = {
          k: K,
          un: grown,
          m: warp,
          o: pans.map((p) => +p.style.opacity || 0),
          v: +$("veil").style.opacity || 0,
          a: cur,
          b: to,
          t: 0,
          d: grown < 0.5 || !to ? 2.3 : 1.35 + Math.min(0.65, d / 50),
        };
      }
      scrollTo({ top: y, behavior: "instant" });
      need();
      return true;
    };
    document.addEventListener("click", (e) => {
      const a = e.target.closest('a[href^="#"]');
      if (
        a &&
        !e.metaKey &&
        !e.ctrlKey &&
        !e.shiftKey &&
        travel(a.getAttribute("href").slice(1))
      )
        e.preventDefault();
    });
    function frame(now) {
      raf = 0;
      const dt = Math.min(0.06, (now - prev) / 1000 || 0.016);
      prev = now;
      const r = $("track").getBoundingClientRect(),
        goal = at(-r.top / H);
      if (r.bottom < 0) {
        if (jamOn) quiet();
        return;
      }
      slow(now);
      let fp = 0;
      if (fly) {
        fly.t += dt;
        fp = fly.t / fly.d;
        const s = Math.sign(fly.b - fly.a) * 0.7;
        curV = 0;
        if (fp >= 1) {
          cur = fly.b;
          fly = null;
        } else
          cur =
            fp < 0.5
              ? fly.a + s * sm(fp * 2)
              : fly.b - s * (1 - sm(fp * 2 - 1));
      } else if (calm) cur = Math.round(goal);
      else if (cur === null) cur = goal;
      else {
        [cur, curV] = spring(cur, curV, goal, 60, 15.5, dt);
        cur = cl(cur, 0, 9);
        if (Math.abs(goal - cur) < 0.0008 && Math.abs(curV) < 0.01) {
          cur = goal;
          curV = 0;
        }
      }
      const fe = ease(fp);
      tx += (mx - tx) * Math.min(1, dt * 5);
      ty += (my - ty) * Math.min(1, dt * 5);
      const i = Math.min(8, Math.floor(cur)),
        f = cur - i,
        t = i ? ease((f - 0.06) / 0.88) : sm((f - 0.03) / 0.62),
        k = fly
          ? glide(fly.k, view(fly.b), fe)
          : glide(view(i), view(i + 1), t);
      K = k;
      const az =
          ((k[6] +
            tx * 7 +
            (cur < 0.5 && !calm
              ? Math.sin(now / 2600) * 5 * (1 - cur * 2)
              : 0)) *
            Math.PI) /
          180,
        el = ((k[7] - ty * 4) * Math.PI) / 180,
        hw = (W / 2) * k[0],
        hh = (H / 2) * k[0],
        ox = k[1] * k[0],
        oy = k[2] * k[0];
      cam.left = -hw - ox;
      cam.right = hw - ox;
      cam.top = hh + oy;
      cam.bottom = -hh + oy;
      cam.updateProjectionMatrix();
      cam.position.set(
        k[3] + 150 * Math.cos(el) * Math.sin(az),
        k[4] + 150 * Math.sin(el),
        k[5] + 150 * Math.cos(el) * Math.cos(az),
      );
      cam.lookAt(k[3], k[4], k[5]);
      const un = fly
        ? mix(fly.un, fly.b ? 1 : 0, sm(fp))
        : cl((cur - 0.1) / 0.8);
      grown = un;
      if (!nx) nx = now + 4500;
      if (!calm && !drag && !spin && cur < 0.06 && now > nx) {
        spG -= QT;
        nx = now + 4500;
      }
      if (calm) spA = spG;
      else {
        if (spin) {
          spV *= Math.exp(-dt * 1.3);
          spA += spV * dt;
          nx = now + 4500;
          if (Math.abs(spV) < 1.8 || cur > 0.06) settle();
        } else
          [spA, spV] = drag
            ? spring(spA, spV, spG, 420, 38, dt)
            : spring(spA, spV, spG, 38, 8.5, dt);
        [lean, leanV] = spring(
          lean,
          leanV,
          drag ? 0.28 * Math.tanh(drag.dy * 0.006) : 0,
          drag ? 260 : 70,
          drag ? 28 : 7,
          dt,
        );
        [hop, hopV] = spring(hop, hopV, drag ? -0.35 : 0, 120, 9, dt);
      }
      const rest = 1 - sm(cur / 0.3),
        bob = calm ? 0 : (Math.sin(now / 1500) * 0.22 + hop) * rest;
      sq.setFromAxisAngle(
        YA,
        (spA - 2 * Math.PI * Math.round((spin ? spA : spG) / (2 * Math.PI))) *
          rest,
      ).premultiply(
        lq.setFromAxisAngle(
          LX.set(Math.cos(az), 0, -Math.sin(az)),
          lean * rest,
        ),
      );
      shG.scale.setScalar(1 + hop * 0.14);
      shG.material.opacity = 1 - sm(un / 0.15);
      shG.visible = un < 0.15;
      fill.intensity = 0.5 * (1 - sm(un / 0.4));
      const hq =
        cur < 0.06 && ptr && !drag && !spin && Math.abs(spA - spG) < 0.25
          ? pick(ptr.x, ptr.y)
          : null;
      if (hq) nx = Math.max(nx, now + 2000);
      if (hq !== hov) {
        hov = hq;
        const a = hq && AP[plates.indexOf(hq)];
        $("hint").textContent = a ? `Visit ${a[1]} at ${a[2]}` : HINT;
      }
      if (cur < 1)
        $("gl").style.cursor =
          cur < 0.1 ? (drag ? "grabbing" : hov ? "pointer" : "grab") : "";
      // a wall that turns out of sight trades places with the underside, so every app comes round
      if (cur < 0.06) {
        let bt = plates.find((p) => p.n.y < -0.5);
        plates.forEach((p) => {
          if (Math.abs(p.n.y) > 0.5) return;
          pn.copy(p.n).applyQuaternion(sq);
          const d =
            (pn.x * Math.sin(az) + pn.z * Math.cos(az)) * Math.cos(el) +
            pn.y * Math.sin(el);
          if (d > 0.05) p.seen = true;
          else if (d < -0.05 && p.seen) {
            p.seen = bt.seen = false;
            [p.q, bt.q] = [bt.q, p.q];
            [p.n, bt.n] = [bt.n, p.n];
            bt = p;
          }
        });
      }
      plates.forEach((p, j) => {
        const a = sm((un - 0.1 - j * 0.02) / 0.5),
          s = sm((un - 0.34 - j * 0.02) / 0.3),
          tr = sm((un - 0.16 - j * 0.02) / 0.36);
        shape(p, s);
        p.m.quaternion.copy(p.q).premultiply(sq).slerp(ID, tr);
        pn.copy(p.n).applyQuaternion(sq);
        const lt = p === hov ? 1 : 0;
        if (calm) p.l = lt;
        else {
          [p.l, p.lv] = spring(p.l || 0, p.lv || 0, lt, 170, 15, dt);
          if (p.l < 0) {
            p.l = 0;
            p.lv *= -0.35;
          }
        }
        const out = 5 + sm(un / 0.22) * 6 + p.l * 0.5;
        p.m.position.set(
          mix(pn.x * out, p.to[0], a),
          mix(CY + bob + pn.y * out, 0, a) + Math.sin(Math.PI * a) * 2,
          mix(pn.z * out, p.to[1], a),
        );
        p.m.material.color.copy(p.c0).lerp(p.c1, sm((un - 0.45) / 0.35));
        p.d.scale.setScalar(Math.max(0.001, 1 - sm((un - 0.28) / 0.26)));
        p.d.visible = un < 0.54;
      });
      tiles.forEach((g, j) => {
        const s = back((un - 0.52 - j * 0.04) / 0.24);
        g.visible = s > 0.01;
        g.scale.set(1, Math.max(0.001, s), 1);
      });
      core.visible = un <= 0;
      core.position.set(0, CY + bob, 0);
      core.quaternion.copy(sq);
      const sl = sm((un - 0.25) / 0.4);
      slab.visible = lot.visible = sl > 0.01;
      slab.scale.setScalar(Math.max(0.001, sl));
      lot.scale.set(Math.max(0.001, sl), 1, Math.max(0.001, sl));
      cars.forEach((c, j) => {
        c.visible = un > 0.9;
        const u = ((calm ? 0 : (now / 1000) * 0.16) + j * 2.1) % 6,
          e = Math.floor(u),
          P = RD[e],
          Q = RD[(e + 1) % 6];
        c.position.lerpVectors(P, Q, u - e);
        c.rotation.y = -Math.atan2(Q.z - P.z, Q.x - P.x);
      });
      mark.forEach((m, j) => {
        m.visible = un > 0.9 && gone.has([4, 9][j]);
        m.scale.setScalar(1 + 0.14 * Math.sin(now / 260));
      });
      ballM.visible = un > 0.9;
      game(calm ? 0.016 : dt);
      const last = sm(1 - (Math.abs(cur - 8) - 0.08) / 0.2);
      let min = mix(TM[i], TM[i + 1], t);
      if (Math.abs(cur - 8) < 0.1) min = +$("time").value;
      if (fly) min = mix(fly.m, TM[fly.b], fe);
      scenes(now, dt);
      warp += (min - warp) * (warp && !calm ? Math.min(1, dt * 9) : 1);
      light(warp);
      pans.forEach((p, j) => {
        const o = fly
          ? Math.max(
              fly.o[j] * (1 - sm(fp / 0.25)),
              j === fly.b ? sm((fp - 0.72) / 0.28) : 0,
            )
          : cl(1 - (Math.abs(j - cur) - 0.13) / 0.1);
        p.style.opacity = o;
        p.style.visibility = o ? "visible" : "hidden";
        p.classList.toggle("on", o > 0.6);
      });
      const nr = fly ? (fp < 0.5 ? Math.round(fly.a) : fly.b) : Math.round(cur);
      if (nr > 1 && nr !== 8) mask(nr);
      $("veil").style.opacity = fly ? mix(fly.v, vf(fly.b), fe) : vf(cur);
      $("tl").style.opacity = cur > 1.7 && cur < 7.5 ? 1 : 0;
      $("tl").style.visibility = cur > 1.7 && cur < 7.5 ? "visible" : "hidden";
      tls.forEach((l, j) =>
        j === nr - 2
          ? l.setAttribute("aria-current", "true")
          : l.removeAttribute("aria-current"),
      );
      $("hint").style.opacity = cur < 0.08 ? 1 : 0;
      R.render(S, cam);
      talkTo();
      labs.forEach((e, j) => {
        e.style.opacity = last;
        e.style.visibility = last ? "visible" : "hidden";
        if (!last) return;
        pv.set(
          AP[j][5] === null ? 0 : xz(AP[j][5])[0],
          [6, 10.5, 6, 7.5, 8, 8][j],
          AP[j][5] === null ? 0 : xz(AP[j][5])[1],
        ).project(cam);
        const w = e.offsetWidth,
          x = cl(((pv.x + 1) / 2) * W - w / 2, 8, W - w - 8),
          y = ((1 - pv.y) / 2) * H - 50;
        e.style.transform = `translate(${x}px,${y}px)`;
      });
      if (!calm || (ply && near(7))) need();
    }
    addEventListener("scroll", need, { passive: true });
    addEventListener("resize", () => {
      size();
      vz = -1;
      need();
    });
    $("time").oninput = need;
    if (!calm && matchMedia("(hover:hover)").matches)
      addEventListener("pointermove", (e) => {
        mx = e.clientX / innerWidth - 0.5;
        my = e.clientY / innerHeight - 0.5;
      });
    $("stage").addEventListener("pointerdown", (e) => {
      if (
        e.button ||
        cur === null ||
        cur > 0.1 ||
        (e.target !== $("gl") && e.target !== $("p0"))
      )
        return;
      drag = {
        x: e.clientX,
        y: e.clientY,
        dy: 0,
        m: spin ? 99 : 0,
        id: e.pointerId,
      };
      spin = false;
      spG = spA;
      if (e.pointerType === "mouse") e.preventDefault();
      need();
    });
    addEventListener("pointermove", (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      spG += ((e.clientX - drag.x) * (cam.right - cam.left)) / W / 5.5;
      drag.dy = e.clientY - drag.y;
      drag.m += Math.abs(e.clientX - drag.x);
      drag.x = e.clientX;
      need();
    });
    for (const n of ["pointerup", "pointercancel"])
      addEventListener(n, (e) => {
        if (!drag || e.pointerId !== drag.id) return;
        const tap =
          n === "pointerup" &&
          drag.m < 8 &&
          Math.abs(e.clientY - drag.y) < 8 &&
          pick(e.clientX, e.clientY);
        drag = null;
        if (tap) {
          const id = GOTO[plates.indexOf(tap)];
          if (!travel(id)) $(id).scrollIntoView();
        }
        spV = cl(spV, -12, 12);
        if (!calm && !tap && Math.abs(spV) > 1.8) {
          spin = true;
          hopV += Math.abs(spV) * 0.25;
        } else settle();
        nx = performance.now() + 5000;
        need();
      });
    $("stage").addEventListener("pointermove", (e) => {
      ptr =
        e.pointerType === "mouse" &&
        (e.target === $("gl") || e.target === $("p0"))
          ? { x: e.clientX, y: e.clientY }
          : null;
      if (cur < 0.1) need();
    });
    $("stage").addEventListener("pointerleave", () => {
      ptr = null;
      need();
    });
    const targets = new Map([
      [2, [catP, mac]],
      [3, [capA.g, ...fig.slice(1, 5).map((f) => f.m), ballM, ...mark]],
      [4, [savA.g, rc]],
      [5, toys],
      [7, [tvM]],
      [6, BND.map((o) => o.g)],
      [9, [capB.g, savB.g, catB]],
    ]);
    function characterAt(e) {
      const scene = Math.round(cur),
        group = targets.get(scene);
      if (!group || Math.abs(cur - scene) > 0.2) return null;
      const rect = $("gl").getBoundingClientRect();
      ray.setFromCamera(
        {
          x: (2 * (e.clientX - rect.left)) / W - 1,
          y: 1 - (2 * (e.clientY - rect.top)) / H,
        },
        cam,
      );
      const hits = ray.intersectObjects(group, true);
      if (!hits.length) return null;
      const hit = hits.find((h) => h.object.visible && h.object.parent.visible);
      if (!hit) return null;
      const obj = hit.object;
      if (scene === 2 && obj === mac) return $("tgo");
      if (scene === 3) {
        if (mark.includes(obj)) return $("join");
        if (obj === ballM) return joined ? $("shoot") : $("join");
        const player = fig.findIndex((f) => f.m === obj);
        if (player > 0)
          return joined
            ? {
                click: () =>
                  player === b.at ? $("shoot").click() : playTo(player),
              }
            : $("join");
      }
      if (scene === 4 && obj === rc) return $("scan");
      if (scene === 5) {
        const i = toys.findIndex((t) => t.visible && t.children.includes(obj));
        return i < 0 ? null : $("kl").querySelector('[data-k="' + i + '"]');
      }
      if (scene === 6) return bd[group.indexOf(obj)];
      if (scene === 7)
        return quad
          ? {
              click: () => {
                au = (hit.uv.x > 0.5 ? 1 : 0) + (hit.uv.y < 0.5 ? 2 : 0);
                show();
                need();
              },
            }
          : $("play");
      return says[scene === 9 ? 3 : scene - 2];
    }
    $("gl").addEventListener("pointermove", (e) => {
      if (cur > 1) $("gl").style.cursor = characterAt(e) ? "pointer" : "";
    });
    // tap an open ring on the grass to join
    $("gl").onclick = (e) => {
      const target = characterAt(e);
      if (target) return target.click();
      if (Math.abs(cur - 3) > 0.2) return;
      if (joined) {
        // Cast onto the vertical goal mouth so the shot follows the tap.
        const goalPoint = ray.ray.intersectPlane(
          new T.Plane(new T.Vector3(1, 0, 0), -PW / 2),
          new T.Vector3(),
        );
        if (
          goalPoint &&
          Math.abs(goalPoint.z) < 1.4 &&
          goalPoint.y > -0.3 &&
          goalPoint.y < 1.6
        ) {
          aim = cl(Math.round(goalPoint.z / 0.8), -1, 1);
          updateGoal();
          playTo(null);
        }
        return;
      }
      const q = $("gl").getBoundingClientRect();
      for (const i of [4, 9]) {
        pv.set(HOME[i][0], 0.1, HOME[i][1]).project(cam);
        if (
          Math.hypot(
            ((pv.x + 1) / 2) * W - (e.clientX - q.left),
            ((1 - pv.y) / 2) * H - (e.clientY - q.top),
          ) < 34
        )
          return $("join").click();
      }
    };
    size();
    need();
    document.fonts.ready.then(() => {
      size();
      need();
    });
  }
  if (R && !calm)
    document.addEventListener("visibilitychange", () => {
      if (!document.hidden) dispatchEvent(new Event("scroll"));
    });
  $("copy").onclick = async () => {
    try {
      await navigator.clipboard.writeText("contact@k2gllc.online");
      $("copy").textContent = "Copied";
    } catch {
      $("copy").textContent = "Select the address to copy";
    }
    setTimeout(() => ($("copy").textContent = "Copy address"), 2000);
  };
}
