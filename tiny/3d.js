/* Tiny house i V. Alling - 3D-model.
   Kraever lib/three.min.js og lib/OrbitControls.js. */
(function () {
  'use strict';

  // ---------- Datagrundlag ----------
  // Lokalt koordinatsystem (meter): a langs skellet fra nordhjoernet mod sydvest,
  // b langs skellet fra nordhjoernet mod sydoest (mod vej).
  // Grundens skel.
  var PLOT = [[0, 0], [0.79, 22.51], [54.41, 24.39], [53.71, 1.89]];
  // Husets placering: N (NE/NW), E (NE/SE), S (SW/SE), W (SW/NW).
  var HOUSE = [[6.14, 5.42], [5.39, 10.19], [16.19, 12.25], [16.93, 7.47]];
  // Terrasse mod nordvest.
  var TERRACE = [[8.19, 2.92], [14.63, 4.14], [14.19, 6.98], [7.74, 5.76]];
  // Byggefelt.
  var BYGGEFELT = [[5.62, 5.69], [5.48, 10.83], [15.81, 12.52], [16.48, 6.96]];
  // Terraenhoejder. Placering = tekstens placering, ca. +/- 1 m.
  var SPOTS = [[8.58, 23.81, 12.16], [22.12, 21.91, 12.17], [21.14, 2.15, 11.51], [12.02, 1.76, 11.57], [21.71, 26.23, 12.1], [15.06, 13.86, 12.11], [43.33, 22.47, 12.09], [4.87, 1.39, 11.51], [52.91, 22.95, 12.4], [10.86, 21.24, 12.17], [33.85, 22.11, 12.05], [4.77, 11.93, 12.19], [54.2, 27.27, 11.95], [15.05, 7.79, 12.05], [4.16, 5.22, 12.1], [1.08, 12.63, 11.88], [-1.04, 0.76, 11.18], [9.58, 13.52, 12.12], [19.37, 14.75, 12.13], [25.46, 15.15, 12.05], [34.02, 13.3, 11.83], [44.55, 14.07, 11.77], [50.47, 13.75, 11.93], [46.49, 3.1, 11.63], [42.4, 2.9, 11.65], [31.17, 3.02, 11.42], [0.5, 25.74, 12.14], [9.9, 28.51, 12.17], [0.01, 28.49, 12.22], [43.34, 27.07, 12.01], [9.25, 9.0, 12.08], [2.26, 20.74, 12.3], [33.36, 26.64, 12.04], [54.33, 30.02, 11.88], [20.92, 29.28, 12.11], [43.23, 29.74, 11.98], [33.8, 29.46, 12.01], [1.13, 1.43, 11.5], [33.94, 2.54, 11.5]];
  // Vejkanter (b-vaerdier).
  var ROAD_B0 = 24.9, ROAD_B1 = 30.6;

  var KOTE = { floor: 12.650, eaves: 15.150, ridge: 17.579, terrace: 12.60 };
  var DATUM = 12.0;

  // Husets ydermaal (meter).
  var HOUSE_L = 10.860;
  var HOUSE_W = 4.798;
  var WT = 0.399; // ydervaeg
  var IT = 0.100; // indervaeg

  // Nord i (a, b): nordpilene paa begge tegninger peger lige op.
  var UA = [-0.7526, 0.6585];
  var VB = [0.6317, 0.7752];
  var N_A = -UA[1], N_B = -VB[1];
  var E_A = UA[0], E_B = VB[0];

  // (a, b) -> three.js (x = oest, y = op, z = syd)
  function toWorld(a, b, y) {
    var east = E_A * a + E_B * b;
    var north = N_A * a + N_B * b;
    return new THREE.Vector3(east, y || 0, -north);
  }
  function dirWorld(east, north) { return new THREE.Vector3(east, 0, -north); }

  // ---------- Terraen ----------
  function terrainKote(a, b) {
    var sw = 0, sz = 0;
    for (var i = 0; i < SPOTS.length; i++) {
      var dx = a - SPOTS[i][0], dy = b - SPOTS[i][1];
      var d2 = dx * dx + dy * dy;
      if (d2 < 0.01) return SPOTS[i][2];
      var w = 1 / (d2 * d2);
      sw += w; sz += w * SPOTS[i][2];
    }
    return sz / sw;
  }

  var exag = 1;
  function h(a, b) { return (terrainKote(a, b) - DATUM) * exag; }
  function yKote(k) { return (k - DATUM) * exag; }

  // ---------- Scene ----------
  var canvas = document.getElementById('scene');
  var renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputEncoding = THREE.sRGBEncoding;

  var scene = new THREE.Scene();
  scene.background = new THREE.Color(0xf3f2ee);
  scene.fog = new THREE.Fog(0xf3f2ee, 160, 320);

  var camera = new THREE.PerspectiveCamera(42, 1, 0.1, 1000);
  var controls = new THREE.OrbitControls(camera, canvas);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.maxPolarAngle = Math.PI / 2 - 0.02;
  controls.minDistance = 0.5;
  controls.maxDistance = 220;
  controls.screenSpacePanning = false;

  var hemi = new THREE.HemisphereLight(0xffffff, 0xcfcfcf, 0.78);
  scene.add(hemi);
  var sun = new THREE.DirectionalLight(0xffffff, 0.82);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.left = -80; sun.shadow.camera.right = 80;
  sun.shadow.camera.top = 120; sun.shadow.camera.bottom = -120;
  sun.shadow.camera.near = 1; sun.shadow.camera.far = 400;
  sun.shadow.bias = -0.0006;
  scene.add(sun);
  scene.add(sun.target);

  var root = new THREE.Group();
  scene.add(root);

  var centre = toWorld(27, 12, 0);

  // ---------- Hjaelpere ----------
  var EDGE = 0x4a4f4d;
  function mat(color, opts) {
    var m = new THREE.MeshLambertMaterial({ color: color });
    if (opts) for (var k in opts) m[k] = opts[k];
    return m;
  }
  function addEdges(mesh, color, threshold, opacity) {
    var lopts = { color: color === undefined ? EDGE : color };
    if (opacity !== undefined && opacity < 1) { lopts.transparent = true; lopts.opacity = opacity; }
    var e = new THREE.LineSegments(new THREE.EdgesGeometry(mesh.geometry, threshold === undefined ? 20 : threshold),
      new THREE.LineBasicMaterial(lopts));
    mesh.add(e);
    return e;
  }

  function makeLabel(text, opts) {
    opts = opts || {};
    var fs = opts.fontSize || 44;
    var pad = 14;
    var c = document.createElement('canvas');
    var ctx = c.getContext('2d');
    ctx.font = '600 ' + fs + 'px -apple-system, Helvetica, Arial, sans-serif';
    var w = Math.ceil(ctx.measureText(text).width) + pad * 2;
    var hgt = fs + pad * 1.4;
    c.width = w; c.height = hgt;
    ctx = c.getContext('2d');
    ctx.font = '600 ' + fs + 'px -apple-system, Helvetica, Arial, sans-serif';
    ctx.fillStyle = opts.bg || 'rgba(255,255,255,0.88)';
    ctx.strokeStyle = opts.border || 'rgba(60,66,63,0.55)';
    ctx.lineWidth = 3;
    var r = 14;
    ctx.beginPath();
    ctx.moveTo(r, 1.5); ctx.lineTo(w - r, 1.5); ctx.quadraticCurveTo(w - 1.5, 1.5, w - 1.5, r);
    ctx.lineTo(w - 1.5, hgt - r); ctx.quadraticCurveTo(w - 1.5, hgt - 1.5, w - r, hgt - 1.5);
    ctx.lineTo(r, hgt - 1.5); ctx.quadraticCurveTo(1.5, hgt - 1.5, 1.5, hgt - r);
    ctx.lineTo(1.5, r); ctx.quadraticCurveTo(1.5, 1.5, r, 1.5);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = opts.color || '#1f2422';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, pad, hgt / 2 + 2);
    var tex = new THREE.CanvasTexture(c);
    tex.encoding = THREE.sRGBEncoding;
    var sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false, transparent: true }));
    var s = opts.scale || 0.016;
    sp.scale.set(w * s, hgt * s, 1);
    sp.renderOrder = 10;
    sp.userData.baseScale = s;
    return sp;
  }

  // ---------- Opbygning ----------
  var built = new THREE.Group();
  root.add(built);
  var state = { spots: false, byggefelt: true, person: true, tagAf: false, transp: false, trees: true };
  var activeView = 'oversigt';

  function disposeGroup(g) {
    while (g.children.length) {
      var c = g.children.pop();
      disposeGroup(c);
      if (c.geometry) c.geometry.dispose();
      if (c.material) {
        if (c.material.map) c.material.map.dispose();
        c.material.dispose();
      }
    }
  }

  function polygonLine(pts, yFn, color, dashed, lift) {
    var v = [];
    for (var i = 0; i <= pts.length; i++) {
      var p = pts[i % pts.length];
      var w = toWorld(p[0], p[1], 0);
      w.y = yFn(p[0], p[1]) + (lift || 0.05);
      v.push(w);
    }
    var g = new THREE.BufferGeometry().setFromPoints(v);
    var m = dashed ? new THREE.LineDashedMaterial({ color: color, dashSize: 0.6, gapSize: 0.35 })
                   : new THREE.LineBasicMaterial({ color: color });
    var line = new THREE.Line(g, m);
    if (dashed) line.computeLineDistances();
    return line;
  }

  function flatPolygon(pts, y, color) {
    var shape = new THREE.Shape();
    pts.forEach(function (p, i) {
      var w = toWorld(p[0], p[1], 0);
      if (i === 0) shape.moveTo(w.x, -w.z); else shape.lineTo(w.x, -w.z);
    });
    var g = new THREE.ShapeGeometry(shape);
    g.rotateX(-Math.PI / 2);
    var m = new THREE.Mesh(g, mat(color, { side: THREE.DoubleSide }));
    m.position.y = y;
    return m;
  }

  function buildTerrain() {
    var a0 = -14, a1 = 70, b0 = -14, b1 = 42, step = 0.75;
    var na = Math.round((a1 - a0) / step), nb = Math.round((b1 - b0) / step);
    var pos = [], idx = [];
    for (var i = 0; i <= na; i++) {
      for (var j = 0; j <= nb; j++) {
        var a = a0 + i * step, b = b0 + j * step;
        var w = toWorld(a, b, 0);
        pos.push(w.x, h(a, b), w.z);
      }
    }
    for (var i2 = 0; i2 < na; i2++) {
      for (var j2 = 0; j2 < nb; j2++) {
        var p00 = i2 * (nb + 1) + j2, p10 = (i2 + 1) * (nb + 1) + j2;
        var p01 = p00 + 1, p11 = p10 + 1;
        idx.push(p00, p11, p01, p00, p10, p11);
      }
    }
    var g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    var mesh = new THREE.Mesh(g, mat(0xd5d3cc));
    mesh.receiveShadow = true;
    built.add(mesh);

    var gridPts = [];
    function inside(a, b) { return pointInPoly(a, b, PLOT); }
    for (var ga = 0; ga <= 54; ga += 1) {
      var seg = [];
      for (var gb = -1; gb <= 26; gb += 0.5) {
        if (inside(ga, gb)) {
          var w1 = toWorld(ga, gb, 0); w1.y = h(ga, gb) + 0.03; seg.push(w1);
        } else if (seg.length) { pushSegs(gridPts, seg); seg = []; }
      }
      if (seg.length) pushSegs(gridPts, seg);
    }
    for (var gb2 = 0; gb2 <= 25; gb2 += 1) {
      var seg2 = [];
      for (var ga2 = -1; ga2 <= 56; ga2 += 0.5) {
        if (inside(ga2, gb2)) {
          var w2 = toWorld(ga2, gb2, 0); w2.y = h(ga2, gb2) + 0.03; seg2.push(w2);
        } else if (seg2.length) { pushSegs(gridPts, seg2); seg2 = []; }
      }
      if (seg2.length) pushSegs(gridPts, seg2);
    }
    var gg = new THREE.BufferGeometry().setFromPoints(gridPts);
    built.add(new THREE.LineSegments(gg, new THREE.LineBasicMaterial({ color: 0xb9bbb6, transparent: true, opacity: 0.8 })));

    var out = [];
    for (var oa = -10; oa <= 65; oa += 5) {
      var s1 = [];
      for (var ob = -10; ob <= 40; ob += 1) { var wo = toWorld(oa, ob, 0); wo.y = h(oa, ob) + 0.02; s1.push(wo); }
      pushSegs(out, s1);
    }
    for (var ob2 = -10; ob2 <= 40; ob2 += 5) {
      var s2 = [];
      for (var oa2 = -10; oa2 <= 65; oa2 += 1) { var wo2 = toWorld(oa2, ob2, 0); wo2.y = h(oa2, ob2) + 0.02; s2.push(wo2); }
      pushSegs(out, s2);
    }
    built.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(out),
      new THREE.LineBasicMaterial({ color: 0xd0d1cc, transparent: true, opacity: 0.7 })));
  }
  function pushSegs(arr, pts) { for (var i = 1; i < pts.length; i++) { arr.push(pts[i - 1], pts[i]); } }

  function pointInPoly(a, b, poly) {
    var inside = false;
    for (var i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      var xi = poly[i][0], yi = poly[i][1], xj = poly[j][0], yj = poly[j][1];
      if (((yi > b) !== (yj > b)) && (a < (xj - xi) * (b - yi) / (yj - yi) + xi)) inside = !inside;
    }
    return inside;
  }

  function buildRoad() {
    var a0 = -12, a1 = 68;
    var pos = [], idx = [];
    var na = 40;
    for (var i = 0; i <= na; i++) {
      var a = a0 + (a1 - a0) * i / na;
      for (var k = 0; k < 2; k++) {
        var b = k ? ROAD_B1 : ROAD_B0;
        var w = toWorld(a, b, 0);
        pos.push(w.x, h(a, b) + 0.04, w.z);
      }
    }
    for (var i2 = 0; i2 < na; i2++) {
      var p = i2 * 2;
      idx.push(p, p + 1, p + 3, p, p + 3, p + 2);
    }
    var g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(idx); g.computeVertexNormals();
    var m = new THREE.Mesh(g, mat(0xd2d2cf, { side: THREE.DoubleSide }));
    m.receiveShadow = true;
    built.add(m);
    built.add(polygonLine([[a0, ROAD_B0], [a1, ROAD_B0]], h, 0x8a8d89, false, 0.06));
    built.add(polygonLine([[a0, ROAD_B1], [a1, ROAD_B1]], h, 0x8a8d89, false, 0.06));
    if (activeView !== 'inde') {
      var lab = makeLabel('Vej');
      var lw = toWorld(34, (ROAD_B0 + ROAD_B1) / 2, 0); lw.y = h(34, (ROAD_B0 + ROAD_B1) / 2) + 1.2;
      lab.position.copy(lw);
      built.add(lab);
    }
  }

  function buildPlot() {
    built.add(polygonLine(PLOT, h, 0x1d2320, false, 0.08));
    PLOT.forEach(function (p) {
      var post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.7, 8), mat(0x555a57));
      var w = toWorld(p[0], p[1], 0); w.y = h(p[0], p[1]) + 0.35;
      post.position.copy(w);
      built.add(post);
    });
    if (state.byggefelt) built.add(polygonLine(BYGGEFELT, h, 0x2d5573, true, 0.07));

    if (state.spots) {
      SPOTS.forEach(function (s) {
        var y = h(s[0], s[1]);
        var dot = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 6), mat(0x8a3b2e));
        var w = toWorld(s[0], s[1], 0); w.y = y + 0.1;
        dot.position.copy(w);
        built.add(dot);
        var lab = makeLabel(s[2].toFixed(2), { scale: 0.006 });
        lab.position.copy(w); lab.position.y += 0.7;
        built.add(lab);
      });
    }
  }

  // ---------- Husets lokale akser i verden ----------
  // s: 0 (SV gavl, ) -> HOUSE_L (NO gavl, )
  // t: 0 (NV facade, , mod terrasse) -> HOUSE_W (SO facade, , mod vej)
  var hc = [(HOUSE[0][0] + HOUSE[2][0]) / 2, (HOUSE[0][1] + HOUSE[2][1]) / 2];
  var pSWw = toWorld(HOUSE[3][0], HOUSE[3][1], 0);
  var pNEw = toWorld(HOUSE[0][0], HOUSE[0][1], 0);
  var sDir = pNEw.clone().sub(pSWw).normalize(); // mod NO (+s)
  var tDir = new THREE.Vector3(-sDir.z, 0, sDir.x); // 90 deg med uret = mod SO (+t)
  var houseCenterW = toWorld(hc[0], hc[1], 0);
  var houseOriginW = houseCenterW.clone()
    .addScaledVector(sDir, -HOUSE_L / 2)
    .addScaledVector(tDir, -HOUSE_W / 2);
  var houseRotY = Math.atan2(-sDir.z, sDir.x);

  function houseWorld(s, t, y) {
    return new THREE.Vector3(
      houseOriginW.x + sDir.x * s + tDir.x * t,
      y || 0,
      houseOriginW.z + sDir.z * s + tDir.z * t
    );
  }

  // ---------- Husopbygning (v4) ----------
  function buildHouse() {
    var L = HOUSE_L, W = HOUSE_W;
    var terr = [];
    HOUSE.forEach(function (p) { terr.push(terrainKote(p[0], p[1])); });
    var groundMin = Math.min.apply(null, terr);
    var base = yKote(Math.min(groundMin - 0.1, KOTE.floor - 0.354));
    var yFloor = yKote(KOTE.floor);
    var H_EAVES = KOTE.eaves - KOTE.floor; // 2.500 m
    var H_RIDGE = KOTE.ridge - KOTE.floor; // 4.929 m
    var yEaves = yFloor + H_EAVES * exag;
    var yRidge = yFloor + H_RIDGE * exag;
    function wy(m) { return yFloor + m * exag; }

    var hg = new THREE.Group();
    hg.name = 'house';
    hg.position.set(houseOriginW.x, 0, houseOriginW.z);
    hg.rotation.y = houseRotY;
    built.add(hg);

    var wallOpacity = state.transp ? 0.24 : 1.0;
    var outerMatOpts = state.transp
      ? { transparent: true, opacity: wallOpacity, depthWrite: false }
      : {};
    var edgeOp = state.transp ? 0.45 : 1.0;

    function addBox(s0, s1, t0, t1, y0, y1, color, opts) {
      if (s1 - s0 <= 0.001 || t1 - t0 <= 0.001 || y1 - y0 <= 0.001) return null;
      opts = opts || {};
      var g = new THREE.BoxGeometry(s1 - s0, y1 - y0, t1 - t0);
      var m = new THREE.Mesh(g, mat(color, opts.matOpts));
      m.position.set((s0 + s1) / 2, (y0 + y1) / 2, (t0 + t1) / 2);
      m.castShadow = opts.castShadow !== undefined ? opts.castShadow : !state.transp;
      m.receiveShadow = opts.receiveShadow !== undefined ? opts.receiveShadow : true;
      if (opts.edges !== false) addEdges(m, opts.edgeColor || 0x454a48, 20, opts.edgeOpacity !== undefined ? opts.edgeOpacity : 1);
      hg.add(m);
      return m;
    }

    function addOuterWallSeg(s0, s1, t0, t1, h0, h1) {
      return addBox(s0, s1, t0, t1, wy(h0), wy(h1), 0xf6f6f3, {
        matOpts: outerMatOpts,
        castShadow: !state.transp,
        edgeOpacity: edgeOp
      });
    }

    function addOpeningFillBase(axis, u0, u1, h0, h1, pos0, pos1, kind) {
      var frameCol = 0x4d5350;
      var glassCol = 0x9ec0cf;
      var doorCol = 0xc9c6be;
      var panelCol = 0xd2d4ce;
      var fw = 0.048; // karmbredde
      var fd = 0.11;  // karmdybde
      var mid = (pos0 + pos1) / 2;
      var d0 = mid - fd / 2, d1 = mid + fd / 2;
      var g0 = mid - 0.012, g1 = mid + 0.012;

      function put(a0, a1, b0, b1, v0, v1, col, mOpts, showEdges) {
        if (axis === 's') {
          addBox(a0, a1, b0, b1, wy(v0), wy(v1), col, {
            matOpts: mOpts, castShadow: false, receiveShadow: false,
            edges: showEdges !== false, edgeColor: 0x3b403e
          });
        } else {
          addBox(b0, b1, a0, a1, wy(v0), wy(v1), col, {
            matOpts: mOpts, castShadow: false, receiveShadow: false,
            edges: showEdges !== false, edgeColor: 0x3b403e
          });
        }
      }

      if (kind === 'open') {
        // Indvendig doer-karm (aaben)
        var jw = 0.035;
        put(u0, u0 + jw, pos0 - 0.005, pos1 + 0.005, h0, h1, 0xbab7ae, {}, true);
        put(u1 - jw, u1, pos0 - 0.005, pos1 + 0.005, h0, h1, 0xbab7ae, {}, true);
        put(u0 + jw, u1 - jw, pos0 - 0.005, pos1 + 0.005, h1 - jw, h1, 0xbab7ae, {}, true);
        return;
      }

      // Ydre karm (4 sider)
      put(u0, u0 + fw, d0, d1, h0, h1, frameCol, {}, false);
      put(u1 - fw, u1, d0, d1, h0, h1, frameCol, {}, false);
      put(u0 + fw, u1 - fw, d0, d1, h1 - fw, h1, frameCol, {}, false);
      if (kind !== 'door_solid' && kind !== 'door_glass') {
        put(u0 + fw, u1 - fw, d0, d1, h0, h0 + fw, frameCol, {}, false);
      }

      var glassOpts = { transparent: true, opacity: 0.36, depthWrite: false, side: THREE.DoubleSide };
      if (kind === 'window' || kind === 'fixed') {
        put(u0 + fw, u1 - fw, g0, g1, h0 + fw, h1 - fw, glassCol, glassOpts, false);
      } else if (kind === 'window_panel') {
        var splitH = 1.121;
        put(u0 + fw, u1 - fw, d0 + 0.02, d1 - 0.02, h0 + fw, splitH - 0.02, panelCol, {}, true);
        put(u0 + fw, u1 - fw, d0, d1, splitH - 0.02, splitH + 0.025, frameCol, {}, false);
        put(u0 + fw, u1 - fw, g0, g1, splitH + 0.025, h1 - fw, glassCol, glassOpts, false);
      } else if (kind === 'door_solid') {
        put(u0 + fw, u1 - fw, mid - 0.028, mid + 0.028, h0 + 0.01, h1 - fw, doorCol, {}, true);
      } else if (kind === 'door_glass') {
        // Terrassedoer med ramme og glasfelt
        var st = 0.085;
        put(u0 + fw, u0 + fw + st, mid - 0.025, mid + 0.025, h0 + 0.01, h1 - fw, doorCol, {}, false);
        put(u1 - fw - st, u1 - fw, mid - 0.025, mid + 0.025, h0 + 0.01, h1 - fw, doorCol, {}, false);
        put(u0 + fw + st, u1 - fw - st, mid - 0.025, mid + 0.025, h0 + 0.01, h0 + 0.16, doorCol, {}, false);
        put(u0 + fw + st, u1 - fw - st, mid - 0.025, mid + 0.025, h1 - fw - st, h1 - fw, doorCol, {}, false);
        put(u0 + fw + st, u1 - fw - st, g0, g1, h0 + 0.16, h1 - fw - st, glassCol, glassOpts, false);
      }
    }

    function addOpeningFill(axis, u0, u1, h0, h1, pos0, pos1, kind) {
      var first = hg.children.length;
      addOpeningFillBase(axis, u0, u1, h0, h1, pos0, pos1, kind);
      if ((kind === 'door_solid' || kind === 'door_glass') && axis === 's' && pos0 === 0) {
        // De tre foerste dele er dørkarmen, som bliver staaende.
        hg.children.slice(first + 3).forEach(function (o) { o.userData.tourRole = 'door'; });
      }
    }

    // Byg en vaeg i segmenter omkring aabninger
    function buildSegmentedWall(axis, uStart, uEnd, hStart, hEnd, pos0, pos1, openings, isInner) {
      var ops = openings.slice().sort(function (a, b) { return a.u0 - b.u0; });
      function seg(a0, a1, v0, v1) {
        if (a1 - a0 <= 0.001 || v1 - v0 <= 0.001) return;
        if (isInner) {
          if (axis === 's') addBox(a0, a1, pos0, pos1, wy(v0), wy(v1), 0xeeede7, { edgeColor: 0x5c615f });
          else addBox(pos0, pos1, a0, a1, wy(v0), wy(v1), 0xeeede7, { edgeColor: 0x5c615f });
        } else {
          if (axis === 's') addOuterWallSeg(a0, a1, pos0, pos1, v0, v1);
          else addOuterWallSeg(pos0, pos1, a0, a1, v0, v1);
        }
      }
      var cur = uStart;
      for (var i = 0; i < ops.length; i++) {
        var op = ops[i];
        if (op.u0 > cur) seg(cur, op.u0, hStart, hEnd);
        if (op.h0 > hStart) seg(op.u0, op.u1, hStart, op.h0);
        if (op.h1 < hEnd) seg(op.u0, op.u1, op.h1, hEnd);
        addOpeningFill(axis, op.u0, op.u1, op.h0, op.h1, pos0, pos1, op.kind);
        cur = Math.max(cur, op.u1);
      }
      if (uEnd > cur) seg(cur, uEnd, hStart, hEnd);
    }

    // 1. Fundament og gulvdaek (354 mm opbygning, top ved +12,65)
    addBox(0, L, 0, W, base, yFloor - 0.01, 0xd8d7d1, { edgeColor: 0x555a57 });
    // Indvendigt gulv
    addBox(WT - 0.05, L - WT + 0.05, WT - 0.05, W - WT + 0.05, yFloor - 0.01, yFloor, 0xeae7df, { edges: false });

    // 2. Ydervaegge (399 mm)
    // Hjoernesoejle i NV/SV-hjoernet (s 0..0.200, t 0..0.200) saa hjoernevinduet/doeren ikke overlapper
    addOuterWallSeg(0, 0.200, 0, 0.200, 0, H_EAVES);

    // SO facade (, t = W - WT .. W, s = 0 .. L): 3 vinduer, brystning 1,200, overkant 1,800
    buildSegmentedWall('s', 0, L, 0, H_EAVES, W - WT, W, [
      { u0: 2.141, u1: 2.741, h0: 1.200, h1: 1.800, kind: 'window' },
      { u0: 3.791, u1: 4.391, h0: 1.200, h1: 1.800, kind: 'window' },
      { u0: 5.661, u1: 7.461, h0: 1.200, h1: 1.800, kind: 'window' }
    ], false);

    // Lameller mellem vinduerne paa SO-facaden (, dekorativ beklædning)
    if (!state.transp) {
      var lamSpans = [[2.76, 3.77], [4.41, 5.64]];
      lamSpans.forEach(function (sp) {
        for (var ls = sp[0]; ls < sp[1]; ls += 0.14) {
          addBox(ls, Math.min(ls + 0.035, sp[1]), W - 0.005, W + 0.025, wy(1.200), wy(1.800), 0xdad9d3, { edges: false, castShadow: false });
        }
      });
    }

    // NV facade (, t = 0 .. WT, s = 0.200 .. L): faste partier, vindue m. fyldning, entredoer, terrassedoer
    buildSegmentedWall('s', 0.200, L, 0, H_EAVES, 0, WT, [
      { u0: 0.262, u1: 2.141, h0: 0.060, h1: 2.100, kind: 'fixed' },
      { u0: 2.141, u1: 2.741, h0: 0.060, h1: 2.100, kind: 'window_panel' },
      { u0: 3.785, u1: 4.695, h0: 0.000, h1: 2.100, kind: 'door_solid' },
      { u0: 5.661, u1: 7.161, h0: 0.060, h1: 2.100, kind: 'fixed' },
      { u0: 7.161, u1: 8.071, h0: 0.000, h1: 2.100, kind: 'door_glass' }
    ], false);

    // SV gavl under tagfod (, s = 0 .. WT, t = 0.200 .. W - WT)
    buildSegmentedWall('t', 0.200, W - WT, 0, H_EAVES, 0, WT, [
      { u0: 0.200, u1: 1.000, h0: 0.000, h1: 2.100, kind: 'door_glass' }
    ], false);

    // NO gavl under tagfod (, s = L - WT .. L, t = WT .. W - WT)
    buildSegmentedWall('t', WT, W - WT, 0, H_EAVES, L - WT, L, [
      { u0: 3.329, u1: 3.779, h0: 0.060, h1: 2.100, kind: 'window' }
    ], false);

    // 3. Indervaegge (100 mm)
    // Bad er afgraenset af: SV-vaeg s 3.371..3.471 (t 1.699..W-WT), NO-vaeg s 5.561..5.661 (t 1.699..W-WT),
    // samt NV-vaeg mod entre t 1.699..1.799 (s 3.371..5.661) med doeraabning s 3.786..4.696.
    var innerTop = state.tagAf ? H_EAVES : H_EAVES;
    // Bad vestvaeg
    addBox(3.371, 3.471, 1.799, W - WT, yFloor, wy(innerTop), 0xeeede7, { edgeColor: 0x5c615f });
    // Bad oestvaeg
    addBox(5.561, 5.661, 1.799, W - WT, yFloor, wy(innerTop), 0xeeede7, { edgeColor: 0x5c615f });
    // Bad nordvaeg mod entre med 910 mm doer
    buildSegmentedWall('s', 3.371, 5.661, 0, innerTop, 1.699, 1.799, [
      { u0: 3.786, u1: 4.696, h0: 0.000, h1: 2.100, kind: 'open' }
    ], true);

    // Overdel af badvaegge op til tagfladen naar taget er paa (jf.  og )
    if (!state.tagAf) {
      function addInnerGableSlice(s0, s1, tMin, tMax) {
        var shape = new THREE.Shape();
        function roofH(tv) {
          return H_EAVES + (H_RIDGE - H_EAVES - 0.25) * (1 - Math.abs(tv - W / 2) / (W / 2));
        }
        shape.moveTo(tMin, wy(H_EAVES));
        shape.lineTo(tMax, wy(H_EAVES));
        shape.lineTo(tMax, wy(Math.max(H_EAVES, roofH(tMax))));
        if (tMin < W / 2 && tMax > W / 2) shape.lineTo(W / 2, wy(roofH(W / 2)));
        shape.lineTo(tMin, wy(Math.max(H_EAVES, roofH(tMin))));
        shape.closePath();
        var eg = new THREE.ExtrudeGeometry(shape, { depth: s1 - s0, bevelEnabled: false });
        // ExtrudeGeometry ligger i XY med dybde langs +Z. Roter saa X -> +t (Z), Y -> +y, Z -> +s (X).
        eg.rotateY(Math.PI / 2);
        // Efter rotateY(+PI/2): lokal X (t) -> -Z, lokal Z (depth) -> +X. Vend X via skala eller koordinater:
        var eg2 = new THREE.ExtrudeGeometry(shape, { depth: s1 - s0, bevelEnabled: false });
        eg2.rotateY(-Math.PI / 2);
        // Efter rotateY(-PI/2): X (t) -> +Z, Y -> +Y, Z (depth) -> -X.
        var m = new THREE.Mesh(eg2, mat(0xeeede7));
        m.position.set(s1, 0, 0);
        hg.add(m);
      }
      var upperStart = hg.children.length;
      addInnerGableSlice(3.371, 3.471, 1.699, W - WT);
      addInnerGableSlice(5.561, 5.661, 1.699, W - WT);
      // Nordvaeg af teknikrum (t 1.699..1.799) op til tagfladen
      var hAtNord = H_EAVES + (H_RIDGE - H_EAVES - 0.25) * (1 - Math.abs(1.749 - W / 2) / (W / 2));
      addBox(3.371, 5.661, 1.699, 1.799, wy(H_EAVES), wy(hAtNord), 0xeeede7, { edgeColor: 0x5c615f });
      hg.children.slice(upperStart).forEach(function (o) { o.userData.tourRole = 'upper'; });
    }

    // 4. Trappe til hems (s 2.771..3.371, t 1.768..3.268, 10 trin op fra NV mod SO)
    var steps = 10;
    var stT0 = 1.768, stT1 = 3.268;
    var stepD = (stT1 - stT0) / steps;
    var stepH = 2.480 / steps;
    for (var si = 0; si < steps; si++) {
      var stTop = (si + 1) * stepH;
      var tA = stT0 + si * stepD;
      var tB = stT0 + (si + 1) * stepD;
      addBox(2.811, 3.371, tA, tB, wy(Math.max(0, stTop - 0.06)), wy(stTop), 0xdad5c9, { edgeColor: 0x6b675e });
    }
    // Skraa ydre vange med lodrette lameller op til hemsens underside
    (function () {
      var pts = [[stT0, 0], [stT0 + 0.24, 0], [stT1, 2.48], [stT1 - 0.36, 2.48], [stT0, 0.30]];
      var shape = new THREE.Shape();
      pts.forEach(function (p, i) { if (i === 0) shape.moveTo(p[0], wy(p[1])); else shape.lineTo(p[0], wy(p[1])); });
      shape.closePath();
      var sg = new THREE.ExtrudeGeometry(shape, { depth: 0.040, bevelEnabled: false });
      sg.rotateY(-Math.PI / 2); // X (t) -> +Z, dybde -> -s
      var sm = new THREE.Mesh(sg, mat(0x777b78));
      sm.position.set(2.811, 0, 0);
      sm.castShadow = !state.transp; sm.receiveShadow = true;
      hg.add(sm);
      for (var k = 0; k < 11; k++) {
        var tc = stT0 + 0.045 + k * (1.5 - 0.090) / 10;
        // Vangens overkant
        var upper;
        if (tc <= stT1 - 0.36) upper = 0.30 + (tc - stT0) / (1.5 - 0.36) * (2.48 - 0.30);
        else upper = 2.48;
        if (upper < 2.29) {
          addBox(2.771, 2.831, tc - 0.022, tc + 0.022, wy(Math.max(0, upper - 0.04)), wy(2.300), 0xd5cfc1, { edgeColor: 0x8a867c, castShadow: false });
        }
      }
    })();

    // 5. Hems over soveomraade (s 0.399..2.771, underside 2.30, overside 2.48, : "hems 4,4 m2")
    var slabOpts = state.tagAf ? { transparent: true, opacity: 0.62, depthWrite: false } : {};
    addBox(WT, 2.771, WT, W - WT, wy(2.300), wy(2.480), 0xe3dfd6, {
      matOpts: slabOpts, edgeColor: 0x6c6960, castShadow: !state.tagAf
    });
    // Vaern langs hemsens forkant. Aabning ved trappens top mod sydoest (t 2.668..3.268).
    function hemsRail(t0, t1, top) {
      addBox(2.731, 2.771, t0, t1, wy(2.480), wy(top), 0xe3dfd6, {
        matOpts: slabOpts, edgeColor: 0x6c6960, castShadow: false
      });
    }
    hemsRail(0.95, 2.668, 3.100);
    hemsRail(3.268, 3.85, 3.100);

    // 6. Teknikdaek over bad (s 3.471..5.561, t 1.799..W-WT, top 2.48, /: "teknik")
    addBox(3.471, 5.561, 1.799, W - WT, wy(2.300), wy(2.480), 0xdad7cf, {
      matOpts: slabOpts, edgeColor: 0x6c6960, castShadow: !state.tagAf
    });

    // 7. Koekken langs SO-vaeg: bord 620 mm dyb, tre hoejskabe mod NO-gavlen ( og )
    var kitchenEnd = L - WT;
    var tallStart = kitchenEnd - 3 * 0.600;
    var cabBack = W - WT;
    addBox(5.661, tallStart, cabBack - 0.620, cabBack, yFloor, wy(0.860), 0xe3e2dc, { edgeColor: 0x7b7f7d, castShadow: false });
    addBox(5.661, tallStart, cabBack - 0.620, cabBack, wy(0.860), wy(0.900), 0xd0cfca, { edgeColor: 0x7b7f7d, castShadow: false });
    for (var ci = 0; ci < 3; ci++) {
      var c0 = tallStart + ci * 0.600, c1 = c0 + 0.600;
      var cabFront = cabBack - 0.600;
      var frontFace = cabFront;
      // Korpus med fronter, samlet dybde 600 mm
      addBox(c0 + 0.015, c1 - 0.015, cabFront + 0.070, cabBack, yFloor, wy(0.080), 0x777b78, { edges: false, castShadow: false });
      addBox(c0 + 0.004, c1 - 0.004, cabFront + 0.020, cabBack, wy(0.080), wy(2.150), 0xe8e7e1, { edgeColor: 0x6d716e });
      function cabPanel(h0, h1, color, inset) {
        var n = inset || 0.008;
        addBox(c0 + n, c1 - n, frontFace, frontFace + 0.020, wy(h0), wy(h1), color, { edgeColor: 0x858884, castShadow: false });
      }
      function handle(hs, hh) {
        addBox(hs - 0.012, hs + 0.012, frontFace - 0.025, frontFace, wy(hh - 0.060), wy(hh + 0.060), 0x555a57, { edges: false, castShadow: false });
      }
      if (ci === 0) {
        // Oven i hoejskabet lige ved koekkenbordet
        cabPanel(0.085, 0.840, 0xeeede8);
        handle((c0 + c1) / 2, 0.770);
        cabPanel(0.850, 1.450, 0x4b4f4d);
        addBox(c0 + 0.070, c1 - 0.070, frontFace - 0.006, frontFace, wy(0.910), wy(1.290), 0x303533, { edges: false, castShadow: false });
        cabPanel(1.330, 1.450, 0xc4c5c0, 0.012);
        addBox(c0 + 0.110, c1 - 0.110, frontFace - 0.028, frontFace, wy(1.295), wy(1.320), 0xb5b6b1, { edges: false, castShadow: false });
        cabPanel(1.460, 2.145, 0xeeede8);
      } else {
        // To fulde skabsfronter
        cabPanel(0.085, 2.145, 0xeeede8);
        handle(ci === 2 ? c0 + 0.090 : c1 - 0.090, 1.050);
      }
    }

    // 8. Gavltrekanter og sadeltag (45 grader) - skjules naar "Tag af" er aktiv
    var roofStart = hg.children.length;
    if (!state.tagAf) {
      function addGableTriangle(sPos, hasWindow) {
        var shape = new THREE.Shape();
        shape.moveTo(0, wy(H_EAVES));
        shape.lineTo(W, wy(H_EAVES));
        shape.lineTo(W / 2, wy(H_RIDGE));
        shape.closePath();
        if (hasWindow) {
          // : 800 x 800 mm vindue i SV-gavlen, h 2,800..3,600 (2,100 + 700), centreret t 1,999..2,799
          var hole = new THREE.Path();
          hole.moveTo(1.999, wy(2.800));
          hole.lineTo(2.799, wy(2.800));
          hole.lineTo(2.799, wy(3.600));
          hole.lineTo(1.999, wy(3.600));
          hole.closePath();
          shape.holes.push(hole);
        }
        var eg = new THREE.ExtrudeGeometry(shape, { depth: WT, bevelEnabled: false });
        eg.rotateY(-Math.PI / 2); // X (t) -> +Z, Y -> +Y, Z (depth) -> -X
        var gm = new THREE.Mesh(eg, mat(0xf6f6f3, outerMatOpts));
        gm.position.set(sPos + WT, 0, 0);
        gm.castShadow = !state.transp;
        gm.receiveShadow = true;
        addEdges(gm, 0x454a48, 20, edgeOp);
        hg.add(gm);
        if (hasWindow) {
          addOpeningFill('t', 1.999, 2.799, 2.800, 3.600, sPos, sPos + WT, 'window');
        }
      }
      addGableTriangle(0, true);
      addGableTriangle(L - WT, false);

      // Sadeltag (to skraa tagflader med udhaeng og tykkelse)
      var ov = 0.16;
      var tMid = W / 2;
      var yEdge = yEaves - ov * exag;
      var yTopR = yRidge + 0.04 * exag;
      var thick = 0.18 * exag;
      function buildRoofSlope(isNW) {
        var tOut = isNW ? -ov : W + ov;
        var v = [];
        function P(sv, tv, yv) { return new THREE.Vector3(sv, yv, tv); }
        function tri(p, q, r) { v.push(p.x, p.y, p.z, q.x, q.y, q.z, r.x, r.y, r.z); }
        function quad(p, q, r, u) { tri(p, q, r); tri(p, r, u); }
        var A0 = P(-ov, tOut, yEdge), A1 = P(L + ov, tOut, yEdge);
        var R0 = P(-ov, tMid, yTopR), R1 = P(L + ov, tMid, yTopR);
        var A0b = P(-ov, tOut, yEdge - thick), A1b = P(L + ov, tOut, yEdge - thick);
        var R0b = P(-ov, tMid, yTopR - thick), R1b = P(L + ov, tMid, yTopR - thick);
        if (isNW) {
          quad(A0, A1, R1, R0);
          quad(R0b, R1b, A1b, A0b);
          quad(A0, A0b, A1b, A1);
          quad(A0, R0, R0b, A0b);
          quad(R1, A1, A1b, R1b);
        } else {
          quad(A1, A0, R0, R1);
          quad(R1b, R0b, A0b, A1b);
          quad(A1, A1b, A0b, A0);
          quad(R0, A0, A0b, R0b);
          quad(A1, R1, R1b, A1b);
        }
        var rg = new THREE.BufferGeometry();
        rg.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
        rg.computeVertexNormals();
        var rm = new THREE.Mesh(rg, mat(0xededeb, { side: THREE.DoubleSide }));
        rm.castShadow = true; rm.receiveShadow = true;
        addEdges(rm, 0x3c413f, 18);
        hg.add(rm);
      }
      buildRoofSlope(true);
      buildRoofSlope(false);
    }
    hg.children.slice(roofStart).forEach(function (o) {
      if (o.isMesh && o.geometry.type === 'BufferGeometry') o.userData.tourRole = 'roof';
    });

    // 9. Terrasse mod nordvest
    var terrMesh = flatPolygon(TERRACE, yKote(KOTE.terrace), 0xe9e6df);
    terrMesh.receiveShadow = true; terrMesh.castShadow = true;
    built.add(terrMesh);
    built.add(polygonLine(TERRACE, function () { return yKote(KOTE.terrace); }, 0x3c413f, false, 0.01));
    for (var i = 0; i < TERRACE.length; i++) {
      var p = TERRACE[i], q = TERRACE[(i + 1) % TERRACE.length];
      var a1 = toWorld(p[0], p[1], 0), a2 = toWorld(q[0], q[1], 0);
      var yTop = yKote(KOTE.terrace);
      var yB1 = h(p[0], p[1]) - 0.05, yB2 = h(q[0], q[1]) - 0.05;
      var sg = new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(a1.x, yB1, a1.z), new THREE.Vector3(a2.x, yB2, a2.z), new THREE.Vector3(a2.x, yTop, a2.z),
        new THREE.Vector3(a1.x, yB1, a1.z), new THREE.Vector3(a2.x, yTop, a2.z), new THREE.Vector3(a1.x, yTop, a1.z)]);
      sg.computeVertexNormals();
      built.add(new THREE.Mesh(sg, mat(0xdedbd3, { side: THREE.DoubleSide })));
    }

    // 10. Etiketter
    var showRooms = state.tagAf || state.transp;
    if (showRooms) {
      var rooms = [
        { text: 'Soveområde · 11,9 m²', s: 1.75, t: 3.15, h: 0.55 },
        { text: 'Hems · 4,4 m²', s: 1.55, t: 1.30, h: 2.68 },
        { text: 'Entré · 3,0 m²', s: 4.52, t: 1.05, h: 0.55 },
        { text: 'Bad · 5,4 m²', s: 4.52, t: 3.55, h: 0.55 },
        { text: 'Teknik', s: 4.52, t: 2.45, h: 2.68 },
        { text: 'Køkken/alrum · 19,2 m²', s: 8.06, t: 2.25, h: 0.55 }
      ];
      rooms.forEach(function (rm) {
        var sp = makeLabel(rm.text, { scale: 0.0046, fontSize: 38 });
        sp.position.copy(houseWorld(rm.s, rm.t, wy(rm.h)));
        built.add(sp);
      });
    } else if (activeView !== 'inde') {
      var lab = makeLabel('Nyt hus, Living50');
      var lw = houseWorld(L / 2, W / 2, yRidge + 1.4);
      lab.position.copy(lw);
      built.add(lab);

      var klab = makeLabel('Rygning +17,58 · tagfod +15,15 · gulv +12,65', { scale: 0.008 });
      klab.position.copy(lw); klab.position.y -= 1.0;
      built.add(klab);
    }

    if (activeView !== 'inde') {
      var tlab = makeLabel('Terrasse', { scale: 0.0065 });
      var tc = [(TERRACE[0][0] + TERRACE[2][0]) / 2, (TERRACE[0][1] + TERRACE[2][1]) / 2];
      var tw = toWorld(tc[0], tc[1], 0); tw.y = yKote(KOTE.terrace) + 0.6;
      tlab.position.copy(tw);
      built.add(tlab);
    }

    return { yRidge: yRidge };
  }

  function buildPerson() {
    if (!state.person) return;
    var a = 20.5, b = 9.5;
    var g = new THREE.Group();
    var body = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.2, 1.45, 10), mat(0xbfc2be));
    body.position.y = 0.725;
    var head = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 10), mat(0xbfc2be));
    head.position.y = 1.64;
    g.add(body); g.add(head);
    [body, head].forEach(function (m) { m.castShadow = true; addEdges(m, 0x555a57, 30); });
    var w = toWorld(a, b, 0); w.y = h(a, b);
    g.position.copy(w);
    built.add(g);
    if (activeView !== 'inde') {
      var lab = makeLabel('1,8 m', { scale: 0.007 });
      lab.position.copy(w); lab.position.y += 2.2;
      built.add(lab);
    }
  }

  function buildNorth() {
    var a = -7, b = 27;
    var g = new THREE.Group();
    var n = dirWorld(0, 1);
    var shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 3.2, 8), mat(0x3c413f));
    shaft.position.y = 1.6;
    var head = new THREE.Mesh(new THREE.ConeGeometry(0.35, 0.9, 12), mat(0x3c413f));
    head.position.y = 3.6;
    g.add(shaft); g.add(head);
    var arrow = new THREE.Group();
    var flat = new THREE.Group();
    flat.add(g);
    flat.rotation.x = -Math.PI / 2;
    arrow.add(flat);
    arrow.rotation.y = Math.atan2(-n.x, -n.z);
    var w = toWorld(a, b, 0); w.y = h(a, b) + 0.1;
    arrow.position.copy(w);
    built.add(arrow);
    if (activeView !== 'inde') {
      var lab = makeLabel('N', { scale: 0.012 });
      var tip = w.clone().add(n.clone().multiplyScalar(4.6)); tip.y += 0.4;
      lab.position.copy(tip);
      built.add(lab);
    }
  }

  // ---------- Traeer (skoennede placeringer og hoejder) ----------
  // a, b, kroneradius, hoejde, type. Ud fra luftfoto med indtegnet skel og foto fra grundens nordostlige hjoerne.
  var TREES = [
    // Ens hoejde i hovedgruppen
    [30.0, 17.7, 2.4, 10.0, 'open', 0],
    [30.4, 12.6, 2.6, 10.0, 'open', 1],
    [37.2, 13.6, 3.1, 10.0, 'open', 4],
    [43.5, 12.8, 2.9, 10.0, 'thin', 6],
    // Lige inden for det oestlige hjoerne ved vejen
    [1.2, 22.0, 3.4, 7.5, 'open', 9]
  ];

  function buildTrees() {
    if (!state.trees || activeView === 'indretning') return;
    var colors = [0x6f806c, 0x7c8b75, 0x667862, 0x87947e];
    TREES.forEach(function (tr, i) {
      var vi=tr.length>5?tr[5]:i;
      var a=tr[0], b=tr[1], r=tr[2], ht=tr[3], type=tr[4];
      var g=new THREE.Group();
      g.name='tree-'+(i+1);
      g.position.copy(toWorld(a,b,h(a,b)));
      g.scale.y=exag;
      g.rotation.y=vi*2.399;
      var trunkMat=mat(0x8b8377);
      var trunkH=ht*0.65;
      var trunk=new THREE.Mesh(new THREE.CylinderGeometry(0.12+ht*0.006,0.18+ht*0.012,trunkH+0.3,6),trunkMat);
      trunk.position.y=(trunkH-0.3)/2;
      trunk.castShadow=true; trunk.receiveShadow=true;
      g.add(trunk);

      // dx, dz, centrum som andel af hoejde, radiusfaktor, lodret halvaksen som andel af hoejde
      var blobs;
      r *= 1.10;
      if(type==='bush') {
        blobs=[
          [0,0,0.68,0.85,0.32],
          [0.43,0.16,0.43,0.62,0.36],
          [-0.40,0.22,0.39,0.62,0.34],
          [0.05,-0.43,0.45,0.62,0.37],
          [-0.12,0.48,0.28,0.52,0.25]
        ];
      } else if(type==='thin') {
        blobs=[
          [0,0,0.77,0.65,0.23],
          [0.43,0.05,0.65,0.58,0.18],
          [-0.40,0.20,0.69,0.55,0.21],
          [0.05,-0.40,0.56,0.53,0.17]
        ];
      } else {
        blobs=[
          [0,0,0.75,0.72,0.25],
          [0.43,0.10,0.65,0.62,0.23],
          [-0.42,0.18,0.66,0.62,0.24],
          [0.02,-0.43,0.64,0.60,0.23],
          [0.06,0.43,0.57,0.52,0.20]
        ];
      }
      blobs.forEach(function(bl,j){
        var cr=Math.min(r*bl[3],r);
        var cy=ht*bl[2], ry=ht*bl[4];
        // Hold kronen inden for den angivne samlede kronediameter.
        var ox=bl[0]*r, oz=bl[1]*r;
        var dist=Math.hypot(ox,oz);
        if(dist+cr>r*1.10 && dist>0){ox*=Math.max(0,r*1.10-cr)/dist;oz*=Math.max(0,r*1.10-cr)/dist;}
        var crown=new THREE.Mesh(new THREE.IcosahedronGeometry(1,1),mat(colors[(vi+j)%colors.length],{flatShading:true}));
        crown.position.set(ox,cy,oz);
        crown.scale.set(cr,ry,cr*0.94);
        crown.castShadow=true; crown.receiveShadow=true;
        g.add(crown);
        if(j>0 && type!=='bush'){
          var from=new THREE.Vector3(0,ht*0.40,0);
          var to=new THREE.Vector3(ox,cy,oz);
          var delta=to.clone().sub(from);
          var branch=new THREE.Mesh(new THREE.CylinderGeometry(0.07,0.14,delta.length(),5),mat(0x8b8377));
          branch.position.copy(from).addScaledVector(delta,0.5);
          branch.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),delta.normalize());
          branch.castShadow=true;
          g.add(branch);
        }
      });
      built.add(g);
    });
  }

  function rebuild() {
    disposeGroup(built);
    buildTerrain();
    buildRoad();
    buildPlot();
    buildHouse();
    buildTrees();
    buildPerson();
    buildNorth();
  }

  // ---------- Sol ----------
  var LAT = 56.4 * Math.PI / 180;
  function sunDir(dayOfYear, hour) {
    var decl = 23.44 * Math.PI / 180 * Math.sin(2 * Math.PI * (284 + dayOfYear) / 365);
    var H = (hour - 12) * 15 * Math.PI / 180;
    var sinEl = Math.sin(LAT) * Math.sin(decl) + Math.cos(LAT) * Math.cos(decl) * Math.cos(H);
    var el = Math.asin(sinEl);
    var cosAz = (Math.sin(decl) - Math.sin(LAT) * sinEl) / (Math.cos(LAT) * Math.cos(el));
    cosAz = Math.max(-1, Math.min(1, cosAz));
    var az = Math.acos(cosAz);
    if (H > 0) az = 2 * Math.PI - az;
    return { el: el, az: az };
  }
  var sunState = { day: 355, hour: 13 };
  function updateSun() {
    var s = sunDir(sunState.day, sunState.hour);
    var el = Math.max(s.el, 0.03);
    var d = dirWorld(Math.sin(s.az), Math.cos(s.az)).multiplyScalar(Math.cos(el));
    d.y = Math.sin(el);
    sun.position.copy(centre).add(d.multiplyScalar(150));
    sun.target.position.copy(centre);
    sun.shadow.camera.updateProjectionMatrix();
    sun.intensity = s.el > 0 ? 0.82 : 0.15;
    var out = document.getElementById('sunInfo');
    if (out) {
      var hh = Math.floor(sunState.hour), mm = Math.round((sunState.hour - hh) * 60);
      out.textContent = 'Kl. ' + hh + '.' + (mm < 10 ? '0' : '') + mm + ', sol ' + Math.round(s.el * 180 / Math.PI) + '° over horisonten';
    }
  }

  function syncToggleUI(id, val) {
    var el = document.getElementById(id);
    if (!el) return;
    el.classList.toggle('active', !!val);
    el.setAttribute('aria-pressed', val ? 'true' : 'false');
  }

  // ---------- Visninger ----------
  var views = {
    oversigt: { pos: toWorld(-18, -36, 38), target: [25, 12] },
    vejen: { pos: new THREE.Vector3(0, 4.2, 0), target: [11, 9], from: [19, 34] },
    ovenfra: { pos: new THREE.Vector3(0, 72, 0.01), target: [26, 13] },
    syd: { pos: dirWorld(0, -34).add(new THREE.Vector3(0, 14, 0)), target: [20, 11] },
    vest: { pos: dirWorld(-34, 0).add(new THREE.Vector3(0, 13, 0)), target: [20, 11] }
  };

  function setView(name) {
    if (tourFovChanged) {
      camera.fov = 42;
      tourFovChanged = false;
      camera.updateProjectionMatrix();
    }
    var prevView = activeView;
    activeView = name;
    var needRebuild = ((prevView === 'inde') !== (name === 'inde')) || ((prevView === 'indretning') !== (name === 'indretning'));

    if (name === 'indretning') {
      if (!state.tagAf) {
        state.tagAf = true;
        syncToggleUI('toggleTagAf', true);
        needRebuild = true;
      }
      if (needRebuild) rebuild();
      var yF = yKote(KOTE.floor);
      var t = houseWorld(HOUSE_L / 2, HOUSE_W / 2, yF + 0.5);
      var p = t.clone().add(new THREE.Vector3(0, 15.5, 0)).addScaledVector(tDir, 0.02);
      // NV (terrasse) i toppen
      camera.up.set(-tDir.x, 0, -tDir.z);
      camera.position.copy(p);
      controls.target.copy(t);
      controls.update();
    } else if (name === 'inde') {
      if (state.tagAf) {
        state.tagAf = false;
        syncToggleUI('toggleTagAf', false);
        needRebuild = true;
      }
      if (needRebuild) rebuild();
      var yEye = yKote(KOTE.floor) + 1.70 * exag;
      var yLook = yKote(KOTE.floor) + 1.55 * exag;
      camera.up.set(0, 1, 0);
      camera.position.copy(houseWorld(9.7, 1.55, yEye));
      controls.target.copy(houseWorld(3.5, 2.35, yLook));
      controls.update();
    } else {
      var v = views[name];
      if (!v) return;
      if (needRebuild) rebuild();
      var tw = toWorld(v.target[0], v.target[1], 0);
      var pw;
      if (v.from) { pw = toWorld(v.from[0], v.from[1], 0); pw.y = v.pos.y; }
      else { pw = tw.clone().add(v.pos); }
      if (name === 'ovenfra') {
        var n = dirWorld(0, 1);
        camera.up.set(n.x, 0, n.z);
      } else {
        camera.up.set(0, 1, 0);
      }
      camera.position.copy(pw);
      controls.target.copy(tw);
      controls.update();
    }
    document.querySelectorAll('[data-view]').forEach(function (b) {
      b.classList.toggle('active', b.getAttribute('data-view') === name);
    });
  }

  // ---------- UI ----------
  document.querySelectorAll('[data-view]').forEach(function (b) {
    b.addEventListener('click', function () { setView(b.getAttribute('data-view')); });
  });
  document.querySelectorAll('[data-exag]').forEach(function (b) {
    b.addEventListener('click', function () {
      exag = parseFloat(b.getAttribute('data-exag'));
      document.querySelectorAll('[data-exag]').forEach(function (x) { x.classList.toggle('active', x === b); });
      rebuild();
    });
  });
  function bindToggle(id, key) {
    var el = document.getElementById(id);
    if (!el) return;
    el.addEventListener('click', function () {
      state[key] = !state[key];
      syncToggleUI(id, state[key]);
      rebuild();
    });
  }
  bindToggle('toggleSpots', 'spots');
  bindToggle('toggleByggefelt', 'byggefelt');
  bindToggle('togglePerson', 'person');
  bindToggle('toggleTrees', 'trees');
  bindToggle('toggleTagAf', 'tagAf');
  bindToggle('toggleTransp', 'transp');

  var hourSlider = document.getElementById('sunHour');
  var daySel = document.getElementById('sunDay');
  if (hourSlider) hourSlider.addEventListener('input', function () { sunState.hour = parseFloat(hourSlider.value); updateSun(); });
  if (daySel) daySel.addEventListener('change', function () { sunState.day = parseInt(daySel.value, 10); updateSun(); });

  function resize() {
    var w = canvas.clientWidth, hgt = canvas.clientHeight;
    renderer.setSize(w, hgt, false);
    camera.aspect = w / hgt;
    camera.updateProjectionMatrix();
  }
  window.addEventListener('resize', resize);

  // ---------- Guidet tur ----------
  var tour = null;
  var tourFovChanged = false;
  var tourStartBtn = document.getElementById('tourStart');
  var tourPanel = document.getElementById('tourPanel');
  var tourCaption = document.getElementById('tourCaption');
  var tourPauseBtn = document.getElementById('tourPause');
  var tourStopBtn = document.getElementById('tourStop');
  var tourProgress = document.getElementById('tourProgress');
  var tourLight = new THREE.PointLight(0xffffff, 0, 30, 1);
  scene.add(tourLight);

  function tourEase(u) {
    u = Math.max(0, Math.min(1, u));
    return u * u * u * (u * (u * 6 - 15) + 10);
  }
  function tourLerp(a, b, u) { return a + (b - a) * u; }
  function tourAngle(a, b, u) {
    var d = Math.atan2(Math.sin(b - a), Math.cos(b - a));
    return a + d * u;
  }
  function tourLocal(v) {
    var d = v.clone().sub(houseOriginW);
    return { s: d.dot(sDir), t: d.dot(tDir), h: (v.y - yKote(KOTE.floor)) / exag };
  }
  function tourPose(pos, target, fov) {
    return { pos: pos.clone(), target: target.clone(), fov: fov || 42, up: new THREE.Vector3(0, 1, 0) };
  }
  function tourCurrent() {
    return { pos: camera.position.clone(), target: controls.target.clone(), fov: camera.fov, up: camera.up.clone() };
  }
  function clonePose(p) {
    return { pos: p.pos.clone(), target: p.target.clone(), fov: p.fov, up: p.up.clone() };
  }

  function tourBuildPath() {
    var segments = [];
    var cur = tourCurrent();
    var total = 0;
    var insideFov = camera.aspect < 1 ? 85 : 72;
    var c = toWorld(24, 12, 0);
    var houseC = houseWorld(HOUSE_L / 2, HOUSE_W / 2, yKote(KOTE.floor) + 2 * exag);

    function hp(s, t, height) { return houseWorld(s, t, yKote(KOTE.floor) + height * exag); }
    function ip(s, t, ts, tt, th, height) {
      return tourPose(hp(s, t, height === undefined ? 1.65 : height), hp(ts, tt, th === undefined ? 1.45 : th), insideFov);
    }
    function orbit(angle, radius, height, center, look) {
      center = center || c;
      var a = angle * Math.PI / 180;
      var p = center.clone().add(dirWorld(Math.sin(a), Math.cos(a)).multiplyScalar(radius));
      p.y = center.y + height * Math.max(1, exag * 0.85);
      return tourPose(p, look || center, 42);
    }
    function flight(caption, duration, poses, mode, opts) {
      opts = opts || {};
      var points = [clonePose(cur)].concat(poses.map(clonePose));
      var weights = [0];
      for (var i = 1; i < points.length; i++) {
        var da = points[i - 1].target.clone().sub(points[i - 1].pos).normalize();
        var db = points[i].target.clone().sub(points[i].pos).normalize();
        var ang = Math.acos(Math.max(-1, Math.min(1, da.dot(db))));
        var dist = points[i].pos.distanceTo(points[i - 1].pos);
        weights.push(weights[i - 1] + Math.max(0.12, dist / (mode === 'inside' || mode === 'loft' ? 1.6 : 12), ang / 1.7));
      }
      segments.push({ caption: caption, duration: duration, points: points, weights: weights, mode: mode, opts: opts, start: total });
      total += duration;
      cur = clonePose(points[points.length - 1]);
    }
    function hold(duration) {
      var last = segments[segments.length - 1];
      segments.push({ caption: last.caption, duration: duration, points: [clonePose(cur), clonePose(cur)], weights: [0, 1], mode: last.mode, opts: { hold: true }, start: total, hold: true });
      total += duration;
    }
    function arc(caption, duration, from, to, r0, r1, h0, h1, center, look) {
      center = center || c;
      look = look || center;
      flight(caption, duration, [orbit(to, r1, h1, center, look)], 'outside', {
        arc: { center: center, look: look, from: from, to: to, r0: r0, r1: r1, h0: h0, h1: h1 }
      });
    }

    // Start i sikker afstand over huset. Starter man inde, skjules taget under opstigningen.
    var startLocal = tourLocal(cur.pos);
    var startInside = startLocal.s > -0.3 && startLocal.s < HOUSE_L + 0.3 &&
      startLocal.t > -0.3 && startLocal.t < HOUSE_W + 0.3 && startLocal.h < 5.5;
    var highStart = orbit(-45, 58, 43);
    if (startInside) {
      var upPos = cur.pos.clone();
      upPos.y = yKote(KOTE.ridge) + 14 * exag;
      flight('Oversigt over grunden', 4, [
        tourPose(upPos, c, 42), highStart
      ], 'outside', { lift: true });
    } else {
      var lifted = cur.pos.clone();
      lifted.y = Math.max(lifted.y, 30 * Math.max(1, exag));
      flight('Oversigt over grunden', 3.5, [
        tourPose(lifted, c, 42), highStart
      ], 'outside');
    }
    arc('Rundflugt over grunden', 7, -45, 270, 58, 58, 43, 43);
    arc('Fra nord', 2.5, 270, 360, 58, 65, 43, 28);
    hold(0.9);
    arc('Fra øst', 4, 360, 450, 65, 65, 28, 28);
    hold(0.9);
    arc('Fra syd', 4, 450, 540, 65, 65, 28, 28);
    hold(0.9);
    arc('Fra vest', 4, 540, 630, 65, 65, 28, 32);
    hold(0.9);

    var entrance = 4.24;
    var terraceDoor = 7.616;
    var bathDoor = 4.241;

    // Ned til terrassen paa nordvestsiden, klart uden for tagudhaenget.
    flight('Ned mod terrassen', 5, [
      tourPose(hp(5.5, -13, 16), houseC, 46),
      tourPose(hp(entrance, -4.0, 4.0), hp(entrance, 0, 1.5), 55),
      ip(entrance, -1.65, entrance, 1.0, 1.5)
    ], 'approach');
    hold(0.8);

    flight('Entré', 3, [
      ip(entrance, -0.45, entrance, 1.5, 1.5),
      ip(entrance, 0.35, entrance, 1.5, 1.5),
      ip(entrance, 1.0, entrance + 1.5, 1.0, 1.5),
      ip(4.95, 0.95, 8.5, 1.8, 1.4)
    ], 'inside');
    // Drej mod entreen og badevaerelsesdoeren.
    flight('Entré', 1.6, [ip(4.45, 0.85, 1.65, 1.45, 1.35)], 'inside');
    hold(0.8);

    flight('Køkken/alrum', 3.2, [
      ip(6.1, 1.0, 9.7, 1.6, 1.5),
      ip(7.1, 1.5, 10.4, 2.6, 1.5),
      ip(8.0, 1.65, 10.45, 2.7, 1.4)
    ], 'inside');
    hold(0.8);
    flight('Køkken med tre højskabe', 2.5, [
      ip(7.25, 1.8, 9.55, 4.05, 1.15),
      ip(7.0, 2.0, 9.55, 4.05, 1.10)
    ], 'inside');
    hold(1.3);

    flight('Bad', 4.5, [
      ip(6.4, 1.05, 4.3, 1.05, 1.5),
      ip(5.1, 1.0, 3.8, 1.0, 1.5),
      ip(bathDoor, 1.0, bathDoor, 3.5, 1.4),
      ip(bathDoor, 1.75, bathDoor, 3.8, 1.4),
      ip(bathDoor, 2.55, 4.8, 4.25, 1.1)
    ], 'inside');
    flight('Bad', 1.8, [
      ip(4.65, 3.25, 4.0, 4.3, 1.4),
      ip(5.05, 3.85, 3.65, 1.95, 1.35)
    ], 'inside');
    hold(1.0);

    flight('Soveområde', 5, [
      ip(4.65, 3.25, bathDoor, 0.5, 1.5),
      ip(bathDoor, 2.35, bathDoor, 0.5, 1.5),
      ip(bathDoor, 1.75, bathDoor, 0.5, 1.5),
      ip(bathDoor, 1.0, bathDoor, 0.45, 1.5),
      ip(4.0, 1.0, 1.0, 1.0, 1.5),
      ip(2.8, 1.0, 0.5, 1.2, 1.4),
      ip(1.85, 1.15, 0.5, 2.7, 1.25),
      ip(2.30, 3.65, 0.4, 0.85, 1.30)
    ], 'inside');
    hold(1.0);

    // Op ved siden af trappen, mellem hems og badevaeggen.
    flight('Trappe til hems', 2.5, [
      ip(2.15, 2.30, 1.8, 1.0, 1.5),
      ip(2.15, 1.15, 2.9, 2.0, 1.7),
      ip(3.07, 1.15, 3.07, 3.1, 2.0)
    ], 'inside');
    flight('Hems', 3.2, [
      ip(3.07, 1.20, 3.07, 3.0, 2.8, 2.65),
      ip(3.07, 1.70, 2.1, 2.6, 2.9, 3.35),
      ip(3.07, 2.40, 1.25, 2.4, 2.65, 3.65)
    ], 'loft');
    hold(1.2);
    flight('Teknik', 2.0, [
      ip(3.07, 2.40, 4.65, 2.85, 2.65, 3.95)
    ], 'loft');
    hold(1.3);

    flight('Udsigt over terrassen', 5.5, [
      ip(3.07, 1.70, 3.07, 0.5, 1.8, 3.25),
      ip(3.07, 1.15, 4.5, 1.0, 1.5, 1.65),
      ip(4.1, 1.0, 6.5, 1.0, 1.5),
      ip(5.65, 1.0, 7.6, 1.5, 1.5),
      ip(7.1, 1.65, terraceDoor, -3.0, 1.4),
      ip(terraceDoor, 2.25, terraceDoor - 1.0, -6.0, 1.2)
    ], 'inside');
    hold(1.5);

    var v = views.oversigt;
    var endTarget = toWorld(v.target[0], v.target[1], 0);
    var endPos = endTarget.clone().add(v.pos);
    var endPose = tourPose(endPos, endTarget, tour.baseFov);
    flight('Tilbage til oversigten', 5.5, [
      ip(terraceDoor, 1.0, terraceDoor, -4, 1.5),
      ip(terraceDoor, -0.2, terraceDoor, -4, 1.5),
      ip(terraceDoor, -1.7, terraceDoor, -4, 1.8),
      tourPose(hp(terraceDoor, -5.0, 7), houseC, 55),
      tourPose(hp(terraceDoor, -12, 22), c, 45),
      endPose
    ], 'return');

    var reduced = tour.reduced;
    var scale = 82 / total;
    var time = 0;
    segments.forEach(function (sg) {
      sg.duration *= scale;
      if (reduced) sg.duration = sg.hold ? Math.min(sg.duration, 0.8) : Math.min(sg.duration * 0.22, 0.65);
      sg.start = time;
      time += sg.duration;
    });
    tour.segments = segments;
    tour.duration = time;
  }

  function tourDirection(p, t) {
    var d = t.clone().sub(p);
    var len = Math.max(d.length(), 0.001);
    return { yaw: Math.atan2(d.x, -d.z), pitch: Math.atan2(d.y, Math.hypot(d.x, d.z)), len: len };
  }

  function tourRender(time) {
    if (!tour) return;
    time = Math.max(0, Math.min(tour.duration, time));
    tour.time = time;
    var segs = tour.segments, si = 0;
    while (si < segs.length - 1 && time >= segs[si].start + segs[si].duration) si++;
    var sg = segs[si];
    var raw = Math.max(0, Math.min(1, (time - sg.start) / sg.duration));
    var e = tourEase(raw);
    var pts = sg.points;
    var pos, target, fov, up;

    if (sg.opts.arc) {
      var a = sg.opts.arc;
      var ang = tourLerp(a.from, a.to, e) * Math.PI / 180;
      var rad = tourLerp(a.r0, a.r1, e);
      pos = a.center.clone().add(dirWorld(Math.sin(ang), Math.cos(ang)).multiplyScalar(rad));
      pos.y += tourLerp(a.h0, a.h1, e) * Math.max(1, exag * 0.85);
      target = a.look.clone();
      fov = 42;
      up = new THREE.Vector3(0, 1, 0);
    } else {
      var w = sg.weights;
      var q = e * w[w.length - 1];
      var i = 0;
      while (i < pts.length - 2 && q > w[i + 1]) i++;
      var p1 = pts[i], p2 = pts[i + 1];
      var w1 = w[i + 1] - w[i];
      var u = w1 > 0 ? Math.max(0, Math.min(1, (q - w[i]) / w1)) : 0;
      var p0 = i > 0 ? pts[i - 1] : null;
      var p3 = i + 2 < pts.length ? pts[i + 2] : null;
      if (pts.length === 2) {
        pos = p1.pos.clone().lerp(p2.pos, u);
      } else {
        // Endepunkter og mellempunkter forbindes med en sammenhaengende kurve.
        // Tangenten ved et mellemrum... ret linje bevares gennem doeraabningerne.
        pos = tourPathPosition(pts, w, i, u);
      }
      var d1 = tourDirection(p1.pos, p1.target);
      var d2 = tourDirection(p2.pos, p2.target);
      var yaw = tourAngle(d1.yaw, d2.yaw, u);
      var pitch = tourLerp(d1.pitch, d2.pitch, u);
      var len = Math.max(0.6, tourLerp(d1.len, d2.len, u));
      target = pos.clone().add(new THREE.Vector3(
        Math.sin(yaw) * Math.cos(pitch) * len,
        Math.sin(pitch) * len,
        -Math.cos(yaw) * Math.cos(pitch) * len
      ));
      // Bevar fast sigtepunkt, naar kameraet kigger mod samme punkt.
      if (p1.target.distanceTo(p2.target) < 0.001) target = p1.target.clone();
      fov = tourLerp(p1.fov, p2.fov, u);
      up = p1.up.clone().lerp(p2.up, u).normalize();
    }

    camera.position.copy(pos);
    camera.up.copy(up);
    controls.target.copy(target);
    camera.lookAt(target);
    camera.fov = fov;
    camera.near = 0.04;
    camera.updateProjectionMatrix();

    tourApplyScene(sg, raw);
    if (tourCaption.textContent !== sg.caption) tourCaption.textContent = sg.caption;
    tourProgress.style.width = (100 * time / tour.duration).toFixed(2) + '%';
    tourPanel.setAttribute('data-mode', sg.mode);
  }

  function tourPathPosition(pts, w, i, u) {
    var n = pts.length;
    function tangent(k) {
      if (k === 0 || k === n - 1) {
        return k === 0 ? pts[1].pos.clone().sub(pts[0].pos) : pts[n - 1].pos.clone().sub(pts[n - 2].pos);
      }
      var before = pts[k].pos.clone().sub(pts[k - 1].pos);
      var after = pts[k + 1].pos.clone().sub(pts[k].pos);
      var lb = before.length(), la = after.length();
      if (lb < 0.0001 || la < 0.0001) return new THREE.Vector3();
      // Ved en skarp drejning reduceres udsvinget.
      var tangentVec = pts[k + 1].pos.clone().sub(pts[k - 1].pos).multiplyScalar(0.5);
      return tangentVec;
    }
    return tourHermiteCustom(pts[i].pos, pts[i + 1].pos, tangent(i), tangent(i + 1), u);
  }
  function tourHermiteCustom(p1, p2, m1, m2, u) {
    var u2 = u * u, u3 = u2 * u;
    var out = p1.clone();
    out.multiplyScalar(2 * u3 - 3 * u2 + 1);
    out.addScaledVector(m1, u3 - 2 * u2 + u);
    out.addScaledVector(p2, -2 * u3 + 3 * u2);
    out.addScaledVector(m2, u3 - u2);
    return out;
  }

  function tourSetTransparency(obj, amount) {
    obj.traverse(function (o) {
      if (!o.material || Array.isArray(o.material)) return;
      var m = o.material;
      if (!tour.materials.has(m)) {
        tour.materials.set(m, { transparent: m.transparent, opacity: m.opacity, depthWrite: m.depthWrite });
      }
      var base = tour.materials.get(m);
      var opacity = base.opacity * (1 - amount);
      var transparent = amount > 0.001 ? true : base.transparent;
      if (m.transparent !== transparent) {
        m.transparent = transparent;
        m.needsUpdate = true;
      }
      m.opacity = opacity;
      m.depthWrite = amount > 0.001 ? false : base.depthWrite;
    });
  }

  function tourApplyScene(sg, raw) {
    var loc = tourLocal(camera.position);
    var inside = loc.s > 0 && loc.s < HOUSE_L && loc.t > 0 && loc.t < HOUSE_W && loc.h < 5.2;
    built.traverse(function (o) {
      if (o.isSprite) {
        if (!tour.labels.has(o)) tour.labels.set(o, o.visible);
        o.visible = tour.labels.get(o) && !inside;
      }
    });

    var idx = tour.segments.indexOf(sg);
    var doorOpen = 0;
    if (sg.mode === 'approach') doorOpen = tourEase((raw - 0.25) / 0.5);
    else if (sg.mode === 'inside' || sg.mode === 'loft') doorOpen = 1;
    else if (sg.mode === 'return') doorOpen = 1 - tourEase((raw - 0.65) / 0.25);
    tour.doors.forEach(function (o) {
      tourSetTransparency(o, doorOpen);
      o.visible = doorOpen < 0.999;
    });

    var loft = 0;
    if (sg.mode === 'loft') {
      if (sg.caption === 'Hems' && !sg.hold) loft = tourEase(raw / 0.55);
      else loft = 1;
    } else if (sg.caption === 'Udsigt over terrassen' && !sg.hold) {
      loft = 1 - tourEase(raw / 0.45);
    }
    if (sg.opts.lift) loft = 1 - tourEase((raw - 0.65) / 0.35);

    tour.roofs.forEach(function (o) {
      tourSetTransparency(o, loft * 0.94);
      o.visible = loft < 0.999;
      o.traverse(function (m) { if (m.isMesh) m.castShadow = m.userData.tourCast && loft < 0.5; });
    });
    var teknik = 0;
    if (sg.caption === 'Teknik') teknik = sg.hold ? 0.82 : 0.82 * tourEase(raw);
    else if (sg.caption === 'Udsigt over terrassen' && !sg.hold) teknik = 0.82 * (1 - tourEase(raw / 0.35));
    tour.walls.forEach(function (o) { tourSetTransparency(o, teknik); });

    tourLight.position.copy(houseWorld(Math.max(1, Math.min(HOUSE_L - 1, loc.s)), HOUSE_W / 2, yKote(KOTE.floor) + 2.0 * exag));
    tourLight.intensity = 0;
  }

  function startTour() {
    if (tour) return;
    var previous = tourCurrent();
    tour = {
      savedState: Object.assign({}, state),
      savedView: activeView,
      baseFov: tourFovChanged ? 42 : camera.fov,
      baseNear: camera.near,
      time: 0,
      last: performance.now(),
      paused: false,
      reduced: !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches),
      materials: new Map(),
      labels: new Map(),
      doors: [], roofs: [], walls: []
    };
    state.tagAf = false;
    state.transp = false;
    activeView = 'oversigt';
    rebuild();
    syncToggleUI('toggleTagAf', false);
    syncToggleUI('toggleTransp', false);
    built.traverse(function (o) {
      if (o.userData.tourRole === 'door') tour.doors.push(o);
      if (o.userData.tourRole === 'roof') tour.roofs.push(o);
      if (o.userData.tourRole === 'upper') tour.walls.push(o);
      o.traverse(function (m) { if (m.isMesh) m.userData.tourCast = m.castShadow; });
    });
    var tourHouse = built.getObjectByName('house');
    if (tourHouse) tourHouse.traverse(function (o) {
      if (o.isMesh && o.material && !Array.isArray(o.material) && o.material.side !== THREE.DoubleSide) {
        o.material.side = THREE.DoubleSide;
        o.material.needsUpdate = true;
      }
    });
    camera.position.copy(previous.pos);
    camera.up.copy(previous.up);
    controls.target.copy(previous.target);
    camera.fov = previous.fov;
    controls.enabled = false;
    document.querySelectorAll('[data-view]').forEach(function (b) { b.classList.remove('active'); });
    tourBuildPath();
    tourPanel.hidden = false;
    tourStartBtn.classList.add('active');
    tourStartBtn.setAttribute('aria-pressed', 'true');
    tourPauseBtn.textContent = 'Pause';
    tourPauseBtn.setAttribute('aria-pressed', 'false');
    tourRender(0);
    tour.last = performance.now();
  }

  function endTour(completed, manual) {
    if (!tour) return;
    var saved = tour;
    var pose = tourCurrent();
    tour = null;
    Object.assign(state, saved.savedState);
    syncToggleUI('toggleTagAf', state.tagAf);
    syncToggleUI('toggleTransp', state.transp);
    tourLight.intensity = 0;
    camera.near = saved.baseNear;
    tourPanel.hidden = true;
    tourStartBtn.classList.remove('active');
    tourStartBtn.setAttribute('aria-pressed', 'false');
    controls.enabled = true;

    if (manual) {
      var loc = tourLocal(pose.pos);
      var inside = loc.s > 0 && loc.s < HOUSE_L && loc.t > 0 && loc.t < HOUSE_W && loc.h < 5.2;
      activeView = inside ? 'inde' : (saved.savedView === 'inde' || saved.savedView === 'indretning' ? 'oversigt' : saved.savedView);
      if (inside) {
        // Behold taget, medmindre man blev overladt til kamerastyring oppe ved hemsen.
        state.tagAf = saved.savedState.tagAf || loc.h > 2.3;
      }
      if (activeView !== 'indretning' && saved.savedView === 'indretning') state.tagAf = state.tagAf && saved.savedState.tagAf;
      syncToggleUI('toggleTagAf', state.tagAf);
      rebuild();
      camera.position.copy(pose.pos);
      camera.up.set(0, 1, 0);
      var dir = pose.target.clone().sub(pose.pos);
      if (dir.length() < 0.6) dir.normalize().multiplyScalar(0.6);
      controls.target.copy(pose.pos).add(dir);
      camera.fov = pose.fov;
      tourFovChanged = Math.abs(pose.fov - saved.baseFov) > 0.01;
      camera.lookAt(controls.target);
      camera.updateProjectionMatrix();
      document.querySelectorAll('[data-view]').forEach(function (b) {
        b.classList.toggle('active', b.getAttribute('data-view') === activeView);
      });
    } else {
      camera.fov = saved.baseFov;
      tourFovChanged = false;
      activeView = 'oversigt';
      rebuild();
      setView('oversigt');
      camera.updateProjectionMatrix();
    }
  }

  function toggleTourPause() {
    if (!tour) return;
    tour.paused = !tour.paused;
    tour.last = performance.now();
    tourPauseBtn.textContent = tour.paused ? 'Fortsæt' : 'Pause';
    tourPauseBtn.setAttribute('aria-pressed', tour.paused ? 'true' : 'false');
  }

  function updateTour() {
    if (!tour) return;
    var now = performance.now();
    var dt = Math.max(0, (now - tour.last) / 1000);
    tour.last = now;
    if (tour.paused) return;
    var next = tour.time + dt;
    if (next >= tour.duration) {
      tourRender(tour.duration);
      endTour(true, false);
    } else tourRender(next);
  }

  tourStartBtn.addEventListener('click', startTour);
  tourPauseBtn.addEventListener('click', toggleTourPause);
  tourStopBtn.addEventListener('click', function () { endTour(false, true); });

  function tourInterrupt(ev) {
    if (!tour) return;
    if (tourPanel.contains(ev.target)) return;
    if (ev.type === 'keydown') {
      if (ev.key === 'Escape') {
        ev.preventDefault();
        endTour(false, true);
      }
      return;
    }
    // Knapper i vaerktoejslinjen stopper turen og udfoerer derefter deres normale handling.
    endTour(false, true);
  }
  window.addEventListener('pointerdown', tourInterrupt, true);
  window.addEventListener('wheel', tourInterrupt, { capture: true, passive: true });
  window.addEventListener('touchstart', tourInterrupt, { capture: true, passive: true });
  window.addEventListener('contextmenu', tourInterrupt, true);
  window.addEventListener('keydown', tourInterrupt, true);
  document.querySelector('.toolbar').addEventListener('click', function (ev) {
    if (tour && ev.target !== tourStartBtn) endTour(false, true);
  }, true);
  document.querySelector('.toolbar').addEventListener('input', function () {
    if (tour) endTour(false, true);
  }, true);
  document.querySelector('.toolbar').addEventListener('change', function () {
    if (tour) endTour(false, true);
  }, true);

  rebuild();
  updateSun();
  resize();
  setView('oversigt');

  function animate() {
    requestAnimationFrame(animate);
    if (tour) updateTour();
    if (!tour) controls.update();
    renderer.render(scene, camera);
  }
  animate();

  window.__lime3d = {
    scene: scene, renderer: renderer, camera: camera, controls: controls,
    setView: setView, houseWorld: houseWorld, toWorld: toWorld, ground: h, TREES: TREES, sun: sun, state: state, rebuild: rebuild,
    tour: {
      start: startTour,
      stop: function () { endTour(false, true); },
      seek: function (t) { if (tour) tourRender(t); },
      local: tourLocal,
      info: function () {
        return tour ? { time: tour.time, duration: tour.duration, paused: tour.paused,
          segments: tour.segments.map(function (s) { return { caption: s.caption, start: s.start, duration: s.duration, mode: s.mode, hold: !!s.hold }; }) } : null;
      }
    },
    HOUSE_L: HOUSE_L, HOUSE_W: HOUSE_W
  };

  // Tidslinje over 3D-visningen
  (function () {
    var panel = document.getElementById('projectTimeline');
    var button = document.getElementById('projectTimelineToggle');
    if (!panel || !button) return;
    button.addEventListener('click', function () {
      var open = panel.classList.toggle('open');
      button.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
  })();
})();
