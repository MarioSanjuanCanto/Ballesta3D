import * as THREE from "three";

const RING_RADII = [1, 0.8, 0.59, 0.38, 0.18]; //tamaño de los círculos de la diana
const WHEEL_RADIUS = 0.2;
const WHEEL_OFFSET = 1.22;
const TRAIL_DOTS = 15;
const HIT_EFFECT_DURATION = 0.7;
const HIT_BLINK_INTERVAL = 0.09;

export class Target extends THREE.Group {
  constructor(options = {}) {
    super();

    this.name = "Target";
    this.movementPattern =
      options.movementPattern ?? (options.isMoving ? "horizontal" : "fixed");
    this.isMoving = this.movementPattern !== "fixed";
    this.verticalRange = options.verticalRange ?? 1;
    this.movementRange = options.movementRange ?? 1.2;
    this.movementSpeed = options.movementSpeed ?? 1;
    this.movementTime = options.movementPhase ?? 0;
    this.scale.setScalar(options.size ?? 1);
    this.startX = options.x ?? 0;
    this.startY = options.y ?? 0;
    if (options.railTop !== undefined) {
      this.startY = options.railTop + (WHEEL_OFFSET + WHEEL_RADIUS) * this.scale.y;
    }
    this.position.set(this.startX, this.startY, options.z ?? 0);
    this.userData.points = options.points ?? 100;
    this.userData.isMoving = this.isMoving;
    this.isHit = false;
    this.hitEffectTime = 0;
    this.hitMeshes = [];
    this.stuckProjectile = null;

    this.cart = new THREE.Group();
    this.add(this.cart);
    this.createDisc(options.materials.target);
    this.createCart(options.materials);
    this.createBanner(options.materials);
    if (this.movementPattern === "infinity" || this.movementPattern === "ellipse") {
      this.support = new THREE.Mesh(
        new THREE.BoxGeometry(0.16, 1, 0.14),
        options.materials.wood,
      );
      this.support.name = "TargetSupport";
      this.add(this.support);
    }

    this.traverse((node) => {
      if (node.isMesh) {
        node.castShadow = true;
        node.receiveShadow = !node.name.includes("Banner");
        this.hitMeshes.push(node);
      }
    });

    if (this.support) {
      this.createTrail();
    }
    this.updateMovement(0);
  }

  createDisc(materials) {
    RING_RADII.forEach((radius, index) => {
      const ring = new THREE.Mesh(
        new THREE.CylinderGeometry(radius, radius, 0.08, 40),
        materials[index],
      );
      ring.name = `TargetRing${index + 1}`;
      ring.rotation.x = Math.PI / 2;
      ring.position.z = index * 0.045;
      this.add(ring);
    });
  }

  createCart(materials) {
    const base = new THREE.Mesh(
      new THREE.BoxGeometry(1.8, 0.28, 0.65),
      materials.wood,
    );
    base.name = "TargetCartBase";
    base.position.set(0, -1.05, -0.08);
    this.cart.add(base);

    const wheelGeometry = new THREE.CylinderGeometry(
      WHEEL_RADIUS, WHEEL_RADIUS, 0.16, 16,
    );
    [-0.62, 0.62].forEach((wheelX, index) => {
      const wheel = new THREE.Mesh(wheelGeometry, materials.stone);
      wheel.name =
        index === 0 ? "TargetCartWheelLeft" : "TargetCartWheelRight";
      wheel.rotation.z = Math.PI / 2;
      wheel.position.set(wheelX, -WHEEL_OFFSET, 0.02);
      this.cart.add(wheel);
    });
  }


  //el baner se crea con buffer geometry, como nos enseñaste Mariano :D
  createBanner(materials) {
    const banner = new THREE.Group();
    banner.name = "TargetBanner";
    banner.position.set(0, -1.83, 0.02);

    const clothGeometry = new THREE.BufferGeometry();
    clothGeometry.setAttribute(
      "position",
      new THREE.Float32BufferAttribute(
        [
          -0.45, 0.575, 0,
          -0.45, -0.35, 0,
          0, -0.575, 0,
          0.45, -0.35, 0,
          0.45, 0.575, 0,
        ],
        3,
      ),
    );
    clothGeometry.setIndex([0, 1, 4, 1, 3, 4, 1, 2, 3]);
    clothGeometry.computeVertexNormals();

    const cloth = new THREE.Mesh(clothGeometry, materials.banner);
    cloth.name = "TargetBannerCloth";
    banner.add(cloth);

    const emblem = new THREE.Mesh(
      new THREE.CircleGeometry(0.19, 20),
      materials.gold,
    );
    emblem.name = "TargetBannerEmblem";
    emblem.position.set(0, 0.05, 0.012);
    banner.add(emblem);
    this.cart.add(banner);
  }

  createTrail() {
    this.trail = new THREE.InstancedMesh(
      new THREE.CircleGeometry(1, 10),
      new THREE.MeshBasicMaterial({ color: 0xffc14d, toneMapped: false }),
      TRAIL_DOTS,
    );
    this.trail.name = "TargetTrail";
    this.trail.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.dotMatrix = new THREE.Matrix4();
    this.add(this.trail);
  }

  update(deltaTime) {
    if (this.isHit) {
      this.hitEffectTime += deltaTime;
      const isVisible =
        Math.floor(this.hitEffectTime / HIT_BLINK_INTERVAL) % 2 === 0;
      this.hitMeshes.forEach((mesh) => {
        mesh.visible = isVisible;
      });
      return this.hitEffectTime >= HIT_EFFECT_DURATION;
    }

    this.updateMovement(deltaTime);
    return false;
  }

  getLift(phase) {
    // Dos oscilaciones verticales por cada ida y vuelta dibujan un ocho.
    const wave =
      this.movementPattern === "infinity" ? Math.sin(2 * phase) : Math.cos(phase);
    return this.verticalRange * (1 + wave);
  }

  updateMovement(deltaTime) {
    if (!this.isMoving) {
      return;
    }

    this.movementTime += deltaTime * this.movementSpeed;
    const phase = this.movementTime;
    this.position.x = this.startX + Math.sin(phase) * this.movementRange;
    if (!this.support) {
      return;
    }

    const lift = this.getLift(phase);
    this.position.y = this.startY + lift;

    // El disco y su colisión suben juntos. El carro continúa sobre el raíl.
    this.cart.position.y = -lift / this.scale.y;
    const length = 1 - this.cart.position.y;
    this.support.scale.y = length;
    this.support.position.set(0, -length / 2, -0.15);
    this.updateTrail(phase);
  }

  updateTrail(phase) {
    // La estela cubre el último cuarto de vuelta, independientemente de los FPS.
    for (let index = 0; index < TRAIL_DOTS; index += 1) {
      const age = (index + 1) / TRAIL_DOTS;
      const past = phase - age * Math.PI / 2;
      const x = this.startX + Math.sin(past) * this.movementRange;
      const y = this.startY + this.getLift(past);
      const radius = (0.115 - age * 0.09) / this.scale.x;
      this.dotMatrix.makeScale(radius, radius, 1);
      this.dotMatrix.setPosition(
        (x - this.position.x) / this.scale.x,
        (y - this.position.y) / this.scale.y,
        -0.3,
      );
      this.trail.setMatrixAt(index, this.dotMatrix);
    }
    this.trail.instanceMatrix.needsUpdate = true;
  }

  //Mantiene la flecha en el punto de impacto mientras parpadea la diana.
  startHit(projectile) {
    if (this.isHit) {
      return false;
    }

    if (this.trail) {
      this.trail.visible = false;
    }
    this.isHit = true;
    this.userData.isHit = true;
    this.hitEffectTime = 0;
    this.stuckProjectile = projectile;
    return true;
  }

  dispose() {
    this.hitMeshes.forEach((mesh) => {
      mesh.visible = true;
    });

    if (this.stuckProjectile) {
      this.remove(this.stuckProjectile);
      this.stuckProjectile.dispose();
      this.stuckProjectile = null;
    }

    this.trail?.dispose();
    this.trail?.material.dispose();
    this.traverse((node) => node.geometry?.dispose());
  }
}
