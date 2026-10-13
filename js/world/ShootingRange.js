import * as THREE from "three";

import { SceneryTrees } from "./SceneryTrees.js";

export class ShootingRange extends THREE.Group {
  constructor(options = {}) {
    super();

    this.name = "ShootingRange";
    this.width = options.width ?? 36;
    this.depth = options.depth ?? 60;
    this.canyonWidth = options.canyonWidth ?? 19;
    this.canyonDepth = options.canyonDepth ?? 10;
    this.scenicElevation = options.scenicElevation ?? 2.5;
    //Zonas de spanweo de dianas
    this.targetLevels = [
      { z: -13, height: 1.15 },
      { z: -24, height: 2.55 },
      { z: -36, height: 4.05 },
    ];

    //Carga y crecion de materiales del escenario de fuera de la cabina
    this.groundMaterial = new THREE.MeshLambertMaterial({
      color: 0x607d43,
    });
    this.riverMaterial = this.createWaterMaterial(
      options.waterTextureUrl,
      2,
      10,
    );
    this.waterfallMaterial = this.createWaterMaterial(
      options.waterTextureUrl,
      1,
      3,
    );
    this.woodMaterial = new THREE.MeshLambertMaterial({
      color: 0x6b4930,
    });
    this.railMaterial = this.createRailMaterial(options.woodTextureUrl);
    this.stoneMaterial = new THREE.MeshLambertMaterial({
      color: 0x77766a,
    });
    this.darkStoneMaterial = new THREE.MeshLambertMaterial({
      color: 0x4e5149,
    });
    this.bannerMaterial = new THREE.MeshLambertMaterial({
      color: 0x8c2430,
      side: THREE.DoubleSide,
    });
    this.goldMaterial = new THREE.MeshLambertMaterial({
      color: 0xd3a843,
      side: THREE.DoubleSide,
    });
    this.targetMaterials = [
      new THREE.MeshLambertMaterial({ color: 0xe9dfc5 }),
      new THREE.MeshLambertMaterial({ color: 0x315f82 }),
      new THREE.MeshLambertMaterial({ color: 0xd8c9a7 }),
      new THREE.MeshLambertMaterial({ color: 0xa83232 }),
      new THREE.MeshLambertMaterial({ color: 0xe1ae3e }),
    ];

    this.createTerrain();
    this.createCanyonWater();
    this.createBackstop();
    this.createCanyonWalls();
    this.createTargetLevels();
    this.add(new SceneryTrees(options.trees));
  }


  //Carga de texturas del agua y amdera
  createWaterMaterial(textureUrl, repeatX, repeatY) {
    const texture = new THREE.TextureLoader().load(textureUrl);
    texture.name = "WaterTexture";
    texture.encoding = THREE.sRGBEncoding;
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
    texture.repeat.set(repeatX, repeatY);

    return new THREE.MeshLambertMaterial({
      color: 0xffffff,
      map: texture,
      transparent: true,
      opacity: 0.9,
      side: THREE.DoubleSide,
    });
  }

  createRailMaterial(textureUrl) {
    const texture = new THREE.TextureLoader().load(textureUrl);
    texture.encoding = THREE.sRGBEncoding;
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
    texture.repeat.set(6, 1);

    return new THREE.MeshLambertMaterial({
      color: 0x8a603b,
      map: texture,
    });
  }

  //crear el suelo, los laterales del cañón y la parte superior con césped
  createTerrain() {
    const sideWidth = (this.width - this.canyonWidth) / 2;
    const sideCenter = this.canyonWidth / 2 + sideWidth / 2;
    const cliffGeometry = new THREE.BoxGeometry(
      sideWidth,
      this.canyonDepth,
      this.depth,
    );
    const grassGeometry = new THREE.PlaneGeometry(sideWidth, this.depth);

    for (const side of [-1, 1]) {
      const cliff = new THREE.Mesh(cliffGeometry, this.darkStoneMaterial);
      cliff.name = "CanyonCliff";
      cliff.position.set(
        side * sideCenter,
        -this.canyonDepth / 2,
        -this.depth / 2,
      );
      cliff.castShadow = true;
      cliff.receiveShadow = true;
      this.add(cliff);

      const grass = new THREE.Mesh(grassGeometry, this.groundMaterial);
      grass.name = "CanyonCliffTop";
      grass.rotation.x = -Math.PI / 2;
      grass.position.set(side * sideCenter, 0.015, -this.depth / 2);
      grass.receiveShadow = true;
      this.add(grass);
    }

    const canyonFloor = new THREE.Mesh(
      new THREE.PlaneGeometry(this.canyonWidth, this.depth),
      this.darkStoneMaterial,
    );
    canyonFloor.name = "CanyonFloor";
    canyonFloor.rotation.x = -Math.PI / 2;
    canyonFloor.position.set(0, -this.canyonDepth, -this.depth / 2);
    canyonFloor.receiveShadow = true;
    this.add(canyonFloor);
  }

  // Crea el río -> la textura se asigna al hace el rivermaterial
  createCanyonWater() {
    const river = new THREE.Mesh(
      new THREE.PlaneGeometry(this.canyonWidth * 0.62, this.depth),
      this.riverMaterial,
    );
    river.name = "CanyonRiver";
    river.rotation.x = -Math.PI / 2;
    river.position.set(0, -this.canyonDepth + 0.18, -this.depth / 2);
    river.receiveShadow = true;
    this.add(river);
  }

  //crea la pared final y la cascada.
  createBackstop() {
    const backTop = 4 + this.scenicElevation;
    const wallHeight = this.canyonDepth + backTop;
    const geometry = new THREE.BoxGeometry(this.width - 4, wallHeight, 4);
    const backstop = new THREE.Mesh(geometry, this.darkStoneMaterial);
    backstop.name = "CanyonBackWall";
    backstop.position.set(
      0,
      (backTop - this.canyonDepth) / 2,
      -this.depth + 1.5,
    );
    backstop.castShadow = true;
    backstop.receiveShadow = true;
    this.add(backstop);

    const waterfallTop = 2 + this.scenicElevation;
    const waterfallHeight = this.canyonDepth + waterfallTop;
    const waterfall = new THREE.Mesh(
      new THREE.PlaneGeometry(5.5, waterfallHeight),
      this.waterfallMaterial,
    );
    waterfall.name = "Waterfall";
    waterfall.position.set(
      0,
      (waterfallTop - this.canyonDepth) / 2,
      -this.depth + 3.52,
    );
    this.add(waterfall);
  }

  //Crear las piedras gigantes de los lados
  createCanyonWalls() {
    const sections = [
      { side: -1, z: -11, width: 9, depth: 15, top: 3.4 },
      { side: 1, z: -12, width: 9, depth: 16, top: 3.9 },
      { side: -1, z: -29, width: 10, depth: 19, top: 5.4 },
      { side: 1, z: -31, width: 10, depth: 20, top: 6.1 },
      { side: -1, z: -52, width: 12, depth: 25, top: 7.8 },
      { side: 1, z: -54, width: 12, depth: 26, top: 9 },
    ];

    sections.forEach((section, index) => {
      this.createCliffSection(
        { ...section, top: section.top + this.scenicElevation },
        index,
      );
    });
  }

  createCliffSection({ side, z, width, depth, top }, index) {
    const height = this.canyonDepth + top;
    const innerOverlap = 0.45;
    const centerX = side * (this.canyonWidth / 2 + width / 2 - innerOverlap);

    const cliff = new THREE.Mesh(
      new THREE.BoxGeometry(width, height, depth),
      index % 2 === 0 ? this.stoneMaterial : this.darkStoneMaterial,
    );
    cliff.name = "RaisedCanyonWall";
    cliff.position.set(centerX, (top - this.canyonDepth) / 2, z);
    cliff.rotation.y = side * 0.025;
    cliff.castShadow = true;
    cliff.receiveShadow = true;
    this.add(cliff);

    const grass = new THREE.Mesh(
      new THREE.PlaneGeometry(width - 0.35, depth - 0.35),
      this.groundMaterial,
    );
    grass.name = "RaisedCanyonWallTop";
    grass.rotation.x = -Math.PI / 2;
    grass.rotation.z = cliff.rotation.y;
    grass.position.set(centerX, top + 0.025, z);
    grass.receiveShadow = true;
    this.add(grass);
  }

  //Crea las barras de madera para las dianas
  createTargetLevels() {
    for (const level of this.targetLevels) {
      this.createTargetRail(level);
    }
  }

  createTargetRail({ z, height }) {
    const railWidth = 25;
    const railGeometry = new THREE.BoxGeometry(railWidth, 0.28, 0.34);
    const rail = new THREE.Mesh(railGeometry, this.railMaterial);
    rail.name = "TargetRail";
    rail.position.set(0, height, z);
    rail.castShadow = true;
    this.add(rail);

    const postGeometry = new THREE.BoxGeometry(0.38, height + 0.5, 0.38);
    for (const x of [-railWidth / 2, railWidth / 2]) {
      const post = new THREE.Mesh(postGeometry, this.woodMaterial);
      post.name = "TargetRailSupport";
      post.position.set(x, (height + 0.5) / 2, z);
      post.castShadow = true;
      this.add(post);
    }
  }

  getTargetLevels() {
    return this.targetLevels;
  }

  getTargetMaterials() {
    return {
      target: this.targetMaterials,
      wood: this.woodMaterial,
      stone: this.darkStoneMaterial,
      banner: this.bannerMaterial,
      gold: this.goldMaterial,
    };
  }

  //Define las paredes fisícas de colisiones par adetectar que las flechas no salgan del mapa y si salen destruirlas
  getCollisionWalls() {
    const sideWidth = (this.width - this.canyonWidth) / 2;
    const sideX = this.canyonWidth / 2 + sideWidth / 2;
    const wallHeight = 30;
    const wallY = 5;

    return [
      {
        position: { x: -sideX, y: wallY, z: -this.depth / 2 },
        size: { x: sideWidth, y: wallHeight, z: this.depth },
      },
      {
        position: { x: sideX, y: wallY, z: -this.depth / 2 },
        size: { x: sideWidth, y: wallHeight, z: this.depth },
      },
      {
        position: { x: 0, y: -this.canyonDepth - 0.5, z: -this.depth / 2 },
        size: { x: this.width, y: 1, z: this.depth },
      },
      {
        position: { x: 0, y: wallY, z: -this.depth },
        size: { x: this.width, y: wallHeight, z: 1 },
      },
    ];
  }
}
