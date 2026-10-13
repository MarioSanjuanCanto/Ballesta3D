import * as THREE from "three";

export class Lighting extends THREE.Group {
  constructor() {
    super();

    this.name = "Lighting";

    //Luz ambiental
    const ambientLight = new THREE.HemisphereLight(
      0xe5f3ff,
      0x514536,
      0.68,
    );

    //Luz direccional encima de la cabina
    const sunLight = new THREE.DirectionalLight(0xffe6b0, 1.05);
    sunLight.position.set(0, 16, 5);
    sunLight.target.position.set(0, -5, -25);
    sunLight.castShadow = true;
    sunLight.shadow.mapSize.set(2048, 2048);
    sunLight.shadow.camera.left = -32;
    sunLight.shadow.camera.right = 32;
    sunLight.shadow.camera.top = 25;
    sunLight.shadow.camera.bottom = -25;
    sunLight.shadow.camera.near = 1;
    sunLight.shadow.camera.far = 100;

    this.add(ambientLight, sunLight, sunLight.target);
  }
}
