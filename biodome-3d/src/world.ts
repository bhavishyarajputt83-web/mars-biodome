import * as T from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { GLTFExporter } from "three/examples/jsm/exporters/GLTFExporter.js";
export type View = {
  maturity: number;
  area: number;
  sun: number;
  dust: number;
  open: boolean;
  auto: boolean;
  water: number;
  cut: boolean;
  pump: boolean;
  led: number;
};
export function buildWorld(canvas: HTMLCanvasElement) {
  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: true,
    preserveDrawingBuffer: true,
  });
  renderer.setPixelRatio(Math.min(2, devicePixelRatio));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.14;
  const world = new T.Scene();
  const camera = new T.PerspectiveCamera(40, 2, 0.08, 180);
  const orbit = new OrbitControls(camera, canvas);
  orbit.enablePan = false;
  orbit.enableDamping = true;
  orbit.dampingFactor = 0.12;
  orbit.maxPolarAngle = 1.49;
  orbit.minDistance = 4;
  orbit.maxDistance = 43;
  const home = () => {
    camera.position.set(6.2, 8.4, 24);
    orbit.target.set(0, 2.2, 1.3);
    orbit.update();
  };
  home();
  const sky = new T.Color("#e6a580");
  world.background = sky;
  world.fog = new T.FogExp2(sky, 0.022);
  const fill = new T.HemisphereLight(0xfff4e2, 0xd38e68, 1.7);
  world.add(fill);
  const sun = new T.DirectionalLight(0xffead0, 3.2);
  sun.position.set(-13, 18, 9);
  world.add(sun);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1536, 1536);
  Object.assign(sun.shadow.camera, {
    left: -16,
    right: 16,
    bottom: -16,
    top: 16,
  });
  sun.shadow.normalBias = 0.025;
  const lamp = new T.PointLight(0xc8ff94, 25, 13);
  lamp.position.set(0, 4.3, 1);
  world.add(lamp);
  const root = new T.Group();
  root.name = "Ares 01";
  world.add(root);
  const group = (name: string) => {
    const g = new T.Group();
    g.name = name;
    root.add(g);
    return g;
  };
  const shell = group("Geodesic shell"),
    forest = group("Canopy"),
    solar = group("Photovoltaic array"),
    module = group("Oxygen station"),
    farm = group("Grow beds"),
    hub = group("Airlock"),
    land = group("Martian ground");
  const paints = new Map<string, T.MeshStandardMaterial>();
  function paint(col: string) {
    if (!paints.has(col))
      paints.set(
        col,
        new T.MeshStandardMaterial({
          color: col,
          roughness: 0.76,
          flatShading: true,
        }),
      );
    return paints.get(col)!;
  }
  const cube = new T.BoxGeometry(),
    cyl = new T.CylinderGeometry(1, 1, 1, 24),
    stone = new T.DodecahedronGeometry(1, 0),
    cone = new T.ConeGeometry(1, 1, 9);
  const white = "#e4ddd2",
    gun = "#3d4752",
    orange = "#de561f",
    silver = "#8d9499",
    soil = "#753821";
  // Bake repetitive opaque parts into instanced batches for mobile GPUs.
  const batches = new Map<
    string,
    { g: T.Group; geo: T.BufferGeometry; mat: T.Material; m: T.Matrix4[] }
  >();
  function add(
    g: T.Group,
    geo: T.BufferGeometry,
    col: string,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    rx = 0,
    ry = 0,
    rz = 0,
  ) {
    const mat = paint(col),
      key = g.uuid + geo.uuid + col;
    if (!batches.has(key)) batches.set(key, { g, geo, mat, m: [] });
    const q = new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz));
    batches
      .get(key)!
      .m.push(
        new T.Matrix4().compose(
          new T.Vector3(x, y, z),
          q,
          new T.Vector3(w, h, d),
        ),
      );
  }
  function mesh(
    g: T.Group,
    geo: T.BufferGeometry,
    mat: T.Material,
    x = 0,
    y = 0,
    z = 0,
  ) {
    const m = new T.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.receiveShadow = true;
    g.add(m);
    return m;
  }
  function pipe(g: T.Group, col: string, r: number, ...points: number[][]) {
    const path = new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p)));
    mesh(
      g,
      new T.TubeGeometry(path, points.length * 6, r, 7, false),
      paint(col),
    );
  }
  let seed = 3021;
  function rng() {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  const field = new T.PlaneGeometry(140, 140, 110, 110);
  field.rotateX(-Math.PI / 2);
  const pos = field.getAttribute("position"),
    colors = [];
  for (let j = 0; j < pos.count; j++) {
    const x = pos.getX(j),
      z = pos.getZ(j),
      r = Math.hypot(x, z),
      v = Math.cos(x * 0.26 + z * 0.13) * Math.sin(z * 0.3) + rng() * 0.6;
    pos.setY(
      j,
      -0.11 +
        Math.min(1, Math.max(0, (r - 12) / 18)) * (v * 3 + 2.5) +
        rng() * 0.09,
    );
    colors.push(
      ...new T.Color("#aa5131")
        .multiplyScalar(0.85 + 0.3 * rng() + v * 0.13)
        .toArray(),
    );
  }
  field.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  field.computeVertexNormals();
  mesh(
    land,
    field,
    new T.MeshStandardMaterial({ vertexColors: true, flatShading: true }),
  );
  for (let i = 0; i < 1200; i++) {
    const a = rng() * Math.PI * 2,
      r = 7.25 + rng() * 22,
      h = rng() ** 4 * 0.47 + 0.025;
    if (Math.abs(Math.sin(a) * r) < 1.35) continue;
    add(
      land,
      stone,
      ["#783321", "#b85931", "#d98551", "#633329"][i % 4],
      Math.sin(a) * r,
      0,
      Math.cos(a) * r,
      h,
      h * 0.65,
      h * 0.78,
      rng(),
      a,
    );
  }
  for (let i = 0; i < 75; i++) {
    const a = i * 2.4;
    add(
      land,
      stone,
      "#8a4936",
      Math.sin(a) * 46,
      1,
      Math.cos(a) * 46,
      7 + rng() * 7,
      3 + rng() * 9,
      7,
      0.2,
      a,
      0.23,
    );
  }
  // Foundation, circular gasket and insulated service conduits
  for (const [r, y, h, col] of [
    [7.08, 0.17, 0.43, white],
    [7, 0.45, 0.18, gun],
    [6.92, 0.56, 0.15, white],
    [6.76, 0.66, 0.12, soil],
  ] as const)
    add(hub, new T.CylinderGeometry(1, 1, 1, 96), col, 0, y, 0, r, h, r);
  for (let i = 0; i < 64; i++) {
    const a = (i * Math.PI) / 32;
    add(
      hub,
      cube,
      gun,
      Math.sin(a) * 7,
      0.22,
      Math.cos(a) * 7,
      0.13,
      0.38,
      0.25,
      0,
      a,
    );
  }
  const glass = new T.MeshPhysicalMaterial({
    color: 0xaee9ff,
    metalness: 0.1,
    roughness: 0.18,
    transparent: true,
    opacity: 0.115,
    depthWrite: false,
    side: T.DoubleSide,
  });
  mesh(
    shell,
    new T.SphereGeometry(6.98, 64, 24, 0, Math.PI * 2, 0, Math.PI / 2),
    glass,
    0,
    0.64,
    0,
  );
  const pt = (j: number, i: number) => {
    const a = ((i + 0.5 * (j % 2)) * Math.PI) / 12,
      t = (j * Math.PI) / 16;
    return new T.Vector3(
      7 * Math.cos(t) * Math.sin(a),
      0.64 + 7 * Math.sin(t),
      7 * Math.cos(t) * Math.cos(a),
    );
  };
  const beam = (a: T.Vector3, b: T.Vector3) => {
    const m = a.clone().lerp(b, 0.5),
      rot = new T.Euler().setFromQuaternion(
        new T.Quaternion().setFromUnitVectors(
          new T.Vector3(0, 1, 0),
          b.clone().sub(a).normalize(),
        ),
      );
    add(
      shell,
      cyl,
      "#cad3cf",
      m.x,
      m.y,
      m.z,
      0.024,
      a.distanceTo(b),
      0.024,
      rot.x,
      rot.y,
      rot.z,
    );
  };
  for (let j = 0; j < 8; j++)
    for (let i = 0; i < 24; i++) {
      const p = pt(j, i);
      beam(p, pt(j, i + 1));
      beam(p, pt(j + 1, i));
      if (j < 7) beam(p, pt(j + 1, i + (j % 2 ? 1 : -1)));
      add(shell, stone, white, p.x, p.y, p.z, 0.059, 0.059, 0.059);
    }
  forest.position.y = 0.73;
  const greens = [
    "#275433",
    "#508439",
    "#6b9a30",
    "#9db944",
    "#337643",
    "#457026",
  ];
  for (let i = 0; i < 210; i++) {
    const a = i * 2.39996,
      r = Math.sqrt(rng()) * 6.1,
      x = r * Math.cos(a),
      z = r * Math.sin(a);
    if (z > 1.15 || Math.abs(x) < 0.62) continue;
    const h = (0.45 + rng() * 0.46) * (Math.sqrt(45 - r * r) - 0.6);
    add(forest, cyl, "#71442c", x, h * 0.34, z, 0.082, h * 0.68, 0.082);
    for (let j = 0; j < 5; j++) {
      const size = 0.34 + h * 0.09;
      if (i % 3 === 0)
        add(
          forest,
          cone,
          greens[(i + (j % 2)) % 6],
          x,
          h * (0.46 + j * 0.1),
          z,
          size * (1.35 - j * 0.15),
          h * 0.45,
          size * (1.35 - j * 0.15),
          0,
          a,
        );
      else
        add(
          forest,
          stone,
          greens[(i + (j % 3)) % 6],
          x + Math.sin(j * 1.7) * size * 0.53,
          h * (0.59 + j * 0.076),
          z + Math.cos(j * 1.7) * size * 0.56,
          size,
          0.87 * size,
          size,
          rng(),
          j,
        );
    }
  }
  for (let i = 0; i < 1150; i++) {
    const x = rng() * 13 - 6.5,
      z = rng() * 13 - 6.5;
    if (Math.hypot(x, z) < 6.55 && Math.abs(x) > 0.75 && z < 1.3)
      add(
        forest,
        cone,
        greens[i % 6],
        x,
        0.13,
        z,
        0.12,
        rng() * 0.48,
        0.12,
        0.35,
        rng(),
        0.18,
      );
  }
  for (let i = 0; i < 18; i++)
    add(hub, cube, "#adaba1", 0, 0.755, 6.5 - i * 0.71, 1.36, 0.09, 0.66);
  for (let j = 0; j < 4; j++) {
    const x = -1.35 - j * 0.87;
    add(farm, cube, white, x, 1, 3, 0.76, 0.54, 3.1);
    add(farm, cube, soil, x, 1.28, 3, 0.68, 0.04, 3);
    for (let i = 0; i < 14; i++)
      add(
        farm,
        stone,
        greens[(i + j) % 6],
        x + 0.16 * (i % 2 ? 1 : -1),
        1.38,
        1.6 + i * 0.21,
        0.2,
        0.22,
        0.23,
        0.1,
        i,
      );
  }
  for (let j = 0; j < 4; j++) {
    const x = 1.5 + j * 0.99;
    add(farm, cyl, "#78be3a", x, 1.85, 2.2, 0.42, 2.1, 0.42);
    for (const h of [0.91, 1.6, 2.35, 2.88])
      add(farm, cyl, white, x, h, 2.2, 0.45, 0.104, 0.45);
  }
  add(hub, cyl, white, 0, 1.11, 7.18, 1.13, 3.6, 1.13, Math.PI / 2);
  for (let i = 0; i < 7; i++)
    add(
      hub,
      cyl,
      i === 5 ? orange : gun,
      0,
      1.11,
      5.92 + i * 0.51,
      1.16,
      0.115,
      1.16,
      Math.PI / 2,
    );
  add(hub, cyl, gun, 0, 1.1, 9, 0.9, 0.16, 0.9, Math.PI / 2);
  add(hub, cube, white, 0, 0.91, 9.1, 1, 0.99, 0.1);
  add(hub, cube, gun, 0, 1.19, 9.18, 0.69, 0.22, 0.05);
  for (let i = 0; i < 16; i++)
    add(
      hub,
      cube,
      silver,
      0,
      0.35 - i * 0.022,
      9.4 + i * 0.44,
      1.58,
      0.09,
      0.41,
    );
  for (const x of [-0.83, 0.83])
    pipe(
      hub,
      white,
      0.04,
      [x, 0.25, 9.3],
      [x, 1.12, 9.65],
      [x, 1.04, 12],
      [x, 0.88, 15],
      [x, 0.2, 15.8],
    );
  for (let j = 0; j < 3; j++)
    for (let i = 0; i < 5; i++) {
      const x = -11 + i * 1.65,
        z = 3 + j * 2.58;
      if (Math.hypot(x, z) < 7.99) continue;
      add(solar, cyl, silver, x, 0.75, z, 0.079, 1.45, 0.079);
      add(solar, cube, white, x, 1.4, z, 1.61, 0.11, 2.32, 0.35);
      for (let k = 0; k < 6; k++)
        add(
          solar,
          cube,
          "#163659",
          x,
          1.47 - (k - 2.5) * 0.13,
          z + (k - 2.5) * 0.36,
          1.54,
          0.035,
          0.34,
          0.35,
        );
    }
  for (let i = 0; i < 3; i++) {
    add(module, cube, white, 7.35 + i * 1.36, 0.97, 3.8, 1.29, 1.92, 2.65);
    add(module, cube, gun, 7.35 + i * 1.36, 1.13, 5.16, 1, 0.95, 0.07);
    for (let j = 0; j < 6; j++)
      add(
        module,
        cube,
        silver,
        7.35 + i * 1.36,
        0.75 + 0.13 * j,
        5.21,
        0.93,
        0.04,
        0.06,
      );
    add(module, cube, orange, 7.35 + i * 1.36, 0.37, 5.18, 1.22, 0.11, 0.08);
    add(module, cyl, white, 7.4 + i * 1.4, 1.84, 1.7, 0.58, 3.54, 0.58);
    for (const y of [0.37, 2.84, 3.54])
      add(
        module,
        cyl,
        i === 0 ? "#2a9bcd" : gun,
        7.4 + i * 1.4,
        y,
        1.7,
        0.6,
        0.17,
        0.6,
      );
  }
  const indicator = mesh(
    module,
    new T.BoxGeometry(2, 0.14, 0.11),
    new T.MeshBasicMaterial({ color: 0x42ffac }),
    8.73,
    1.8,
    5.21,
  );
  for (let j = 0; j < 3; j++)
    pipe(
      module,
      j === 1 ? orange : white,
      0.093,
      [7.6, 0.5, 5.22 + j * 0.24],
      [6, 0.45, 5.5 + j * 0.24],
      [4, 0.4, 6.4 + j * 0.24],
      [2.6, 0.38, 6.36 + j * 0.24],
    );
  const level = mesh(
    farm,
    new T.CylinderGeometry(0.75, 0.75, 1, 28),
    paint("#33bdec"),
    3.1,
    1.3,
    4.1,
  );
  add(farm, cyl, gun, 3.1, 0.8, 4.1, 0.86, 0.21, 0.86);
  for (const { g, geo, mat, m } of batches.values()) {
    const batch = new T.InstancedMesh(geo, mat, m.length);
    batch.castShadow = g !== shell;
    batch.receiveShadow = true;
    m.forEach((x, i) => batch.setMatrixAt(i, x));
    g.add(batch);
  }
  const resize = new ResizeObserver(() => {
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    if (w && h) {
      camera.aspect = w / h;
      camera.fov = w / h < 1.3 ? 55 : 40;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
      dirty = true;
    }
  });
  let dirty = true,
    frame = 0;
  const update = (s: View) => {
    shell.visible = !s.cut && !s.open;
    forest.scale.y = 0.12 + (0.88 * s.maturity) / 100;
    forest.scale.x = forest.scale.z = Math.min(1, Math.sqrt(s.area / 250));
    forest.visible = s.area > 0;
    level.scale.y = 0.05 + 1.6 * s.water;
    level.position.y = 0.89 + level.scale.y / 2;
    indicator.material instanceof T.MeshBasicMaterial &&
      indicator.material.color.set(s.auto ? 0x5effbf : 0xff6633);
    const f = s.sun * (1 - s.dust / 100);
    sun.intensity = 3.1 * f;
    fill.intensity = 0.48 + 1.18 * f;
    lamp.intensity = s.pump ? 12 + 6 * s.led : 0;
    sky.set("#15192a").lerp(new T.Color("#edac85"), f);
    (world.fog as T.FogExp2).color.copy(sky);
    (world.fog as T.FogExp2).density = 0.014 + s.dust * 0.00029;
    dirty = true;
  };
  resize.observe(canvas);
  function draw() {
    if (orbit.update() || dirty) {
      renderer.render(world, camera);
      dirty = false;
    }
    frame = requestAnimationFrame(draw);
  }
  draw();
  return {
    update,
    home,
    spin: (on: boolean) => {
      orbit.autoRotate = on;
      orbit.autoRotateSpeed = 1.5;
      dirty = true;
    },
    rotate: (dir: number) => {
      const v = camera.position.clone().sub(orbit.target);
      if (Math.abs(dir) === 1)
        v.applyAxisAngle(new T.Vector3(0, 1, 0), dir * 0.14);
      else {
        const polar = new T.Spherical().setFromVector3(v);
        polar.phi = Math.max(0.06, Math.min(1.48, polar.phi + dir * 0.06));
        v.setFromSpherical(polar);
      }
      camera.position.copy(orbit.target).add(v);
      orbit.update();
      dirty = true;
    },
    zoom: (k: number) => {
      camera.position.sub(orbit.target).multiplyScalar(k).add(orbit.target);
      orbit.update();
      dirty = true;
    },
    export: async () =>
      new Blob(
        [
          (await new GLTFExporter().parseAsync(root, {
            binary: true,
            onlyVisible: true,
          })) as ArrayBuffer,
        ],
        { type: "model/gltf-binary" },
      ),
    dispose: () => {
      cancelAnimationFrame(frame);
      resize.disconnect();
      orbit.dispose();
      world.traverse((o) => {
        if (o instanceof T.Mesh) {
          o.geometry.dispose();
          o.material.dispose();
          if (o instanceof T.InstancedMesh) o.dispose();
        }
      });
      sun.shadow.dispose();
      renderer.dispose();
    },
  };
}
