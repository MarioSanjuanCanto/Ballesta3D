import * as THREE from "three";

const color = (hex) => new THREE.Color(hex).convertSRGBToLinear();
const lit = (hex) => new THREE.MeshLambertMaterial({ color: color(hex) });
const glow = (hex) => new THREE.MeshBasicMaterial({
  color: color(hex), toneMapped: false, fog: false,
});

const GLASS_COLOR = color(0x102e52);
const IMPACT_COLOR = color(0xff732c);

// El eje -Z local apunta hacia fuera de la ventana trasera.
export class Courtyard extends THREE.Group {
  constructor(cabinDepth, woodMap) {
    super();
    this.name = "Courtyard";
    this.position.z = cabinDepth;
    this.rotation.y = Math.PI;
    this.wood = lit(0xb28a69);
    this.wood.map = woodMap;
    this.iron = lit(0x364253);
    this.brass = lit(0xc58a44);
    this.amber = glow(0xffda83);
    this.lights = new THREE.Group();
    this.add(this.lights);
    this.sky = new THREE.Group();
    this.add(this.sky);
    this.createNightSky();
    this.createGarden();
    this.createLighting();
    this.createPanels();
    this.reset();
  }

  box(parent, material, x, y, z, width, height, depth) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), material);
    mesh.position.set(x, y, z);
    mesh.castShadow = mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }

  createNightSky() {
    // Degradado al anochecer y estrellas, solo en el hemisferio del patio.
    const sky = new THREE.SphereGeometry(86, 48, 48, Math.PI, Math.PI);
    const colors = [];
    const vertex = new THREE.Color();
    const horizon = color(0x986589);
    const zenith = color(0x101539);
    for (let i = 0; i < sky.attributes.position.count; i++) {
      const t = THREE.MathUtils.clamp(sky.attributes.position.getY(i) / 42, 0, 1);
      vertex.copy(horizon).lerp(zenith, 1 - (1 - t) ** 4);
      colors.push(vertex.r, vertex.g, vertex.b);
    }
    sky.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
    const skyMaterial = glow(0xffffff);
    skyMaterial.vertexColors = true;
    skyMaterial.side = THREE.BackSide;
    this.sky.add(new THREE.Mesh(sky, skyMaterial));

    const stars = [];
    for (let i = 0; i < 420; i++) {
      stars.push(Math.random() * 96 - 48, 8 + Math.random() * 38, -54);
    }
    const field = new THREE.BufferGeometry();
    field.setAttribute("position", new THREE.Float32BufferAttribute(stars, 3));
    this.sky.add(new THREE.Points(field, new THREE.PointsMaterial({
      color: 0xfff9d1, size: 0.17, fog: false,
    })));

    const moon = new THREE.Mesh(new THREE.CircleGeometry(3.1, 48), glow(0xfff1c6));
    moon.position.set(13, 16, -50);
    this.sky.add(moon);
    this.halo(moon, 14, 0xffda9b, 0.42);

    for (let i = -4; i <= 4; i++) {
      const mountain = new THREE.Mesh(
        new THREE.ConeGeometry(10, 9 + 4 * Math.cos(i * 2.5), 6),
        lit(0x323358),
      );
      mountain.position.set(i * 9, 2, -40 + 3 * Math.sin(i));
      this.add(mountain);
    }
  }

  halo(parent, size, tint, opacity) {
    if (!this.haloMap) {
      const canvas = document.createElement("canvas");
      canvas.width = canvas.height = 96;
      const ctx = canvas.getContext("2d");
      const gradient = ctx.createRadialGradient(48, 48, 0, 48, 48, 48);
      gradient.addColorStop(0, "white");
      gradient.addColorStop(0.35, "rgba(255,255,255,0.35)");
      gradient.addColorStop(1, "rgba(255,255,255,0)");
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, 96, 96);
      this.haloMap = new THREE.CanvasTexture(canvas);
    }
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({
      map: this.haloMap, color: color(tint), opacity, transparent: true,
      blending: THREE.AdditiveBlending, depthWrite: false, fog: false,
    }));
    sprite.scale.setScalar(size);
    parent.add(sprite);
  }

  createGarden() {
    const grass = lit(0x28504c);
    this.box(this, grass, 0, -0.22, -19, 62, 0.44, 38);
    const stones = lit(0x727384);
    for (let i = 0; i < 13; i++) {
      if (i === 9) continue; // Hueco para la compuerta central.
      const stone = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 0.08, 7), stones);
      stone.scale.set(1.45, 1, 0.63);
      stone.position.set(0.3 * Math.sin(i * 2), 0.03, -1.1 * (i + 1));
      stone.receiveShadow = true;
      this.add(stone);
    }

    // Los pinos comparten una geometría y un material para toda la arboleda.
    const trees = new THREE.InstancedMesh(new THREE.ConeGeometry(1, 1, 7), lit(0x1e5352), 120);
    const matrix = new THREE.Matrix4();
    for (let i = 0; i < 40; i++) {
      const x = i < 24 ? (i - 11.5) * 1.86 : (i % 2 ? 1 : -1) * (12 + i % 3);
      const z = i < 24 ? -24 - Math.random() * 6 : -3 - (i - 24) * 1.25;
      const h = 3.8 + Math.random() * 5.2;
      for (let j = 0; j < 3; j++) {
        const radius = h * (0.32 - 0.055 * j);
        matrix.makeScale(radius, h * 0.57, radius);
        matrix.setPosition(x, h * (0.27 + 0.22 * j), z);
        trees.setMatrixAt(3 * i + j, matrix);
      }
    }
    this.add(trees);

    for (const y of [0.55, 1.15]) {
      this.box(this, this.wood, 0, y, -19, 18, 0.2, 0.2);
      for (const side of [-1, 1]) {
        this.box(this, this.wood, side * 9, y, -10, 0.2, 0.2, 18);
      }
    }
    for (let x = -9; x <= 9; x += 3) {
      this.box(this, this.wood, x, 0.78, -19, 0.26, 1.56, 0.26);
    }
    for (const side of [-1, 1]) {
      for (let z = -1; z > -19; z -= 3) {
        this.box(this, this.wood, 9 * side, 0.78, z, 0.26, 1.56, 0.26);
      }
    }

    // Tres tramos de raíl, uno por diana.
    for (const x of [-5.4, 0, 5.4]) {
      this.box(this, this.wood, x, 1.08, -14.2, 4.3, 0.24, 0.32);
      for (const dx of [-1.65, 1.65]) {
        this.box(this, this.wood, x + dx, 0.53, -14.2, 0.2, 1.06, 0.2);
      }
    }
  }

  createLighting() {
    const moonlight = new THREE.DirectionalLight(color(0x96bcff), 0.85);
    moonlight.position.set(-6, 14, 2);
    moonlight.target.position.set(0, 0, -12);
    moonlight.castShadow = true;
    moonlight.shadow.mapSize.set(1024, 1024);
    moonlight.shadow.normalBias = 0.025;
    Object.assign(moonlight.shadow.camera, {
      left: -16, right: 16, bottom: -16, top: 16, far: 50,
    });
    this.lights.add(moonlight, moonlight.target,
      new THREE.HemisphereLight(color(0x9db6ff), color(0x615079), 0.55));

    for (const side of [-1, 1]) {
      for (const [offset, z, height] of [[7.9, -12.7, 4.6], [6.2, -4.3, 3.1]]) {
        const x = side * offset;
        this.box(this, this.wood, x, height / 2, z, 0.22, height, 0.22);
        this.box(this, this.iron, x, height, z, 0.68, 0.14, 0.68);
        const lantern = this.box(this, this.amber, x, height + 0.45, z, 0.48, 0.8, 0.48);
        lantern.castShadow = false;
        this.box(this, this.iron, x, height + 0.89, z, 0.66, 0.13, 0.66);
        const roof = new THREE.Mesh(new THREE.ConeGeometry(0.55, 0.43, 4), this.brass);
        roof.rotation.y = Math.PI / 4;
        roof.position.set(x, height + 1.15, z);
        this.add(roof);
        this.halo(lantern, 3.4, 0xff9a32, 0.85);
        const light = new THREE.PointLight(color(0xffa64f), 3.8, 10, 1.5);
        light.position.copy(lantern.position);
        this.lights.add(light);
      }
    }
    const path = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(-7.9, 5.45, -12.7),
      new THREE.Vector3(0, 3.95, -12.7),
      new THREE.Vector3(7.9, 5.45, -12.7),
    );
    this.add(new THREE.Mesh(new THREE.TubeGeometry(path, 24, 0.025, 5), this.iron));
    const bulb = new THREE.SphereGeometry(0.085, 8, 6);
    for (let i = 1; i < 20; i++) {
      const light = new THREE.Mesh(bulb, this.amber);
      light.position.copy(path.getPoint(i / 20));
      this.halo(light, 0.75, 0xffb444, 0.7);
      this.add(light);
    }
  }

  createPanels() {
    this.glassMaterials = [];
    this.panels = [-1, 0, 1].map((side) => {
      const panel = new THREE.Group();
      panel.name = side === 0 ? "LiftGate" : "SlidingGate";
      const w = side === 0 ? 3.4 : 2.6;
      const h = 4.2;
      const d = 0.9;
      panel.userData.size = new THREE.Vector3(w, h, d);
      const glass = new THREE.MeshPhongMaterial({
        color: color(0x205d84), emissive: GLASS_COLOR,
        transparent: true, opacity: 0.78, depthWrite: false,
      });
      this.glassMaterials.push(glass);
      // El cristal deja entrever la diana incluso con el paso cerrado.
      this.box(panel, glass, 0, 0, 0, w - 0.16, h - 0.16, 0.12).castShadow = false;
      for (const sign of [-1, 1]) {
        const x = sign * (w / 2 - 0.11);
        const y = sign * (h / 2 - 0.12);
        this.box(panel, this.wood, x, 0, 0, 0.22, h, d);
        this.box(panel, this.wood, 0, y, 0, w, 0.24, d);
        this.box(panel, this.brass, x, 0, d / 2, 0.07, h, 0.06);
        this.box(panel, this.brass, 0, y, d / 2, w, 0.07, 0.06);
        for (const corner of [-1, 1]) {
          this.box(panel, this.brass, x, corner * 1.8, 0, 0.28, 0.19, d + 0.08);
        }
      }
      const arrows = new THREE.Group();
      arrows.rotation.z = side === 0 ? -Math.PI / 2 : side < 0 ? Math.PI : 0;
      arrows.position.set(0, -1.12, 0.11);
      panel.add(arrows);
      for (const dx of [-0.16, 0.16]) {
        for (const sign of [-1, 1]) {
          const line = this.box(arrows, this.amber, dx, sign * 0.13, 0, 0.4, 0.08, 0.04);
          line.rotation.z = -sign * Math.PI / 4;
        }
      }
      panel.userData.onBlock = () => { glass.emissive.copy(IMPACT_COLOR); };
      this.add(panel);
      return panel;
    });
    for (const side of [-1, 1]) {
      this.box(this, this.iron, 3.65 * side, 0.12, -7.6, 5.7, 0.24, 1.25);
    }
    this.box(this, this.iron, 0, 0.12, -10, 3.9, 0.24, 1.25);
  }

  reset() {
    this.phase = 0;
    this.glassMaterials.forEach((glass) => glass.emissive.copy(GLASS_COLOR));
    this.update(0, 1);
  }

  update(deltaTime, round) {
    this.phase += deltaTime * (0.95 + 0.22 * (round - 1));
    const [left, center, right] = this.panels;
    left.position.set(-3.5 - 0.82 * Math.sin(this.phase), 2.34, -7.6);
    right.position.set(3.5 + 0.82 * Math.sin(this.phase + 2.4), 2.34, -7.6);
    center.position.set(0, 0.36 - 1.98 * Math.cos(this.phase * 1.3), -10);
    const fade = 1 - Math.exp(-7 * deltaTime);
    for (const glass of this.glassMaterials) {
      glass.emissive.lerp(GLASS_COLOR, fade);
    }
  }

  getCollisionWalls() {
    const z = this.position.z;
    return [
      { position: { x: 0, y: -0.5, z: z + 10 }, size: { x: 20, y: 1, z: 20 } },
      { position: { x: 0, y: 5, z: z + 19.5 }, size: { x: 20, y: 12, z: 1 } },
      ...[-1, 1].map((side) => ({
        position: { x: 9.5 * side, y: 5, z: z + 10 },
        size: { x: 1, y: 12, z: 20 },
      })),
    ];
  }

  getRounds() {
    const row = [-5.4, 0, 5.4].map((x) => ({ x, railTop: 1.2, z: -14, size: 0.97 }));
    return [
      row,
      row.map((slot, index) => ({
        ...slot, size: 0.87, movementPattern: "horizontal",
        movementRange: 0.65, movementSpeed: 1.25, movementPhase: index * 2,
      })),
      row.map((slot, index) => ({
        ...slot, size: 0.8, movementPattern: index === 1 ? "infinity" : "ellipse",
        movementRange: 1.1, verticalRange: 0.62, movementSpeed: 1.5, movementPhase: index * 2,
      })),
    ];
  }
}
