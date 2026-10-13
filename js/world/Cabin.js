import * as THREE from "three";

const WALL_THICKNESS = 0.24;
const FLOOR_THICKNESS = 0.2;
const ROOF_THICKNESS = 0.28;
const FRAME_THICKNESS = 0.16;

export class Cabin extends THREE.Group {
  constructor(options = {}) {
    super();

    this.name = "Cabin";
    this.width = options.width ?? 10;
    this.depth = options.depth ?? 7;
    this.height = options.height ?? 5;
    this.windowWidth = options.windowWidth ?? 6;
    this.windowBottom = options.windowBottom ?? 1.1;
    this.windowTop = options.windowTop ?? 4;

    this.wallMaterial = new THREE.MeshLambertMaterial({
      color: 0x8b5a32,
    });
    this.floorMaterial = new THREE.MeshLambertMaterial({
      color: 0x674326,
    });
    this.frameMaterial = new THREE.MeshLambertMaterial({
      color: 0x3f2818,
    });

    this.createFloor();
    this.createWalls();
    this.createRoof();
    this.createWindowFrame();
  }

  //SimplEmente he definido este método par crear boxes y para cada parte de la cabina lo llamo con diferentes parámetros
  createBox(name, size, position, material = this.wallMaterial) {
    const geometry = new THREE.BoxGeometry(size.x, size.y, size.z);
    const mesh = new THREE.Mesh(geometry, material);
    mesh.name = name;
    mesh.position.set(position.x, position.y, position.z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    this.add(mesh);
    return mesh;
  }

  createFloor() {
    this.createBox(
      "CabinFloor",
      { x: this.width, y: FLOOR_THICKNESS, z: this.depth },
      { x: 0, y: FLOOR_THICKNESS / 2, z: this.depth / 2 },
      this.floorMaterial,
    );
  }

  createWalls() {
    const halfWidth = this.width / 2;
    const halfHeight = this.height / 2;
    const halfDepth = this.depth / 2;
    const sideWidth = (this.width - this.windowWidth) / 2;
    const windowHeight = this.windowTop - this.windowBottom;

    this.createBox(
      "CabinBackWall",
      { x: this.width, y: this.height, z: WALL_THICKNESS },
      { x: 0, y: halfHeight, z: this.depth },
    );
    this.createBox(
      "CabinLeftWall",
      { x: WALL_THICKNESS, y: this.height, z: this.depth },
      { x: -halfWidth, y: halfHeight, z: halfDepth },
    );
    this.createBox(
      "CabinRightWall",
      { x: WALL_THICKNESS, y: this.height, z: this.depth },
      { x: halfWidth, y: halfHeight, z: halfDepth },
    );

    this.createBox(
      "CabinFrontLowerWall",
      { x: this.width, y: this.windowBottom, z: WALL_THICKNESS },
      { x: 0, y: this.windowBottom / 2, z: 0 },
    );
    this.createBox(
      "CabinFrontUpperWall",
      { x: this.width, y: this.height - this.windowTop, z: WALL_THICKNESS },
      { x: 0, y: this.windowTop + (this.height - this.windowTop) / 2, z: 0 },
    );
    this.createBox(
      "CabinFrontLeftWall",
      { x: sideWidth, y: windowHeight, z: WALL_THICKNESS },
      {
        x: -(this.windowWidth / 2 + sideWidth / 2),
        y: this.windowBottom + windowHeight / 2,
        z: 0,
      },
    );
    this.createBox(
      "CabinFrontRightWall",
      { x: sideWidth, y: windowHeight, z: WALL_THICKNESS },
      {
        x: this.windowWidth / 2 + sideWidth / 2,
        y: this.windowBottom + windowHeight / 2,
        z: 0,
      },
    );
  }

  createRoof() {
    this.createBox(
      "CabinRoof",
      {
        x: this.width + 0.5,
        y: ROOF_THICKNESS,
        z: this.depth + 0.5,
      },
      { x: 0, y: this.height, z: this.depth / 2 },
    );
  }

  createWindowFrame() {
    const windowHeight = this.windowTop - this.windowBottom;
    const centerY = this.windowBottom + windowHeight / 2;
    const frameDepth = WALL_THICKNESS + 0.08;

    this.createBox(
      "WindowLeftFrame",
      { x: FRAME_THICKNESS, y: windowHeight, z: frameDepth },
      { x: -this.windowWidth / 2, y: centerY, z: -0.02 },
      this.frameMaterial,
    );
    this.createBox(
      "WindowRightFrame",
      { x: FRAME_THICKNESS, y: windowHeight, z: frameDepth },
      { x: this.windowWidth / 2, y: centerY, z: -0.02 },
      this.frameMaterial,
    );
    this.createBox(
      "WindowLowerFrame",
      { x: this.windowWidth, y: FRAME_THICKNESS, z: frameDepth },
      { x: 0, y: this.windowBottom, z: -0.02 },
      this.frameMaterial,
    );
    this.createBox(
      "WindowUpperFrame",
      { x: this.windowWidth, y: FRAME_THICKNESS, z: frameDepth },
      { x: 0, y: this.windowTop, z: -0.02 },
      this.frameMaterial,
    );
  }
}
