import * as THREE from "three";

const RING_RADII = [1, 0.8, 0.59, 0.38, 0.18]; //tamaño de los círculos de la diana
const HIT_EFFECT_DURATION = 0.7;
const HIT_BLINK_INTERVAL = 0.09;

export class Target extends THREE.Group {
  constructor(options = {}) {
    super();

    this.name = "Target";
    this.isMoving = options.isMoving ?? false;
    this.movementRange = options.movementRange ?? 1.2;
    this.movementSpeed = options.movementSpeed ?? 1;
    this.movementTime = options.movementPhase ?? 0;
    this.startX = options.x ?? 0;
    this.position.set(this.startX, options.y ?? 0, options.z ?? 0);
    this.scale.setScalar(options.size ?? 1);
    this.userData.points = options.points ?? 100;
    this.userData.isMoving = this.isMoving;
    this.isHit = false;
    this.hitEffectTime = 0;
    this.hitMeshes = [];
    this.stuckProjectile = null;

    //crear el objeto de ladiana
    this.createDisc(options.materials.target);
    this.createCart(options.materials);
    this.createBanner(options.materials);

    this.traverse((node) => {
      if (node.isMesh) {
        node.castShadow = true;
        node.receiveShadow = !node.name.includes("Banner");
        this.hitMeshes.push(node);
      }
    });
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
    this.add(base);

    const wheelGeometry = new THREE.CylinderGeometry(0.2, 0.2, 0.16, 16);
    [-0.62, 0.62].forEach((wheelX, index) => {
      const wheel = new THREE.Mesh(wheelGeometry, materials.stone);
      wheel.name =
        index === 0 ? "TargetCartWheelLeft" : "TargetCartWheelRight";
      wheel.rotation.z = Math.PI / 2;
      wheel.position.set(wheelX, -1.22, 0.02);
      this.add(wheel);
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
    this.add(banner);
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

    if (!this.isMoving) {
      return false;
    }

    //movimiento senoidal en el eje x
    this.movementTime += deltaTime * this.movementSpeed;
    this.position.x =
      this.startX + Math.sin(this.movementTime) * this.movementRange;
    return false;
  }

  //Mantiene la flecha en el punto de impacto mientras parpadea la diana.
  startHit(projectile) {
    if (this.isHit) {
      return false;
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

    this.traverse((node) => node.geometry?.dispose());
  }
}
