import * as THREE from "three";

const LOCAL_FORWARD = new THREE.Vector3(0, 1, 0);

export class Projectile extends THREE.Group {
  constructor() {
    super();

    //Crear la flecha el mesh + material
    this.name = "ArrowProjectile";

    const shaftMaterial = new THREE.MeshLambertMaterial({
      color: 0x6a3e22,
    });
    const metalMaterial = new THREE.MeshLambertMaterial({
      color: 0xb8b9b3,
    });
    const featherMaterial = new THREE.MeshLambertMaterial({
      color: 0xb52f36,
      side: THREE.DoubleSide,
    });

    const shaft = new THREE.Mesh(
      new THREE.CylinderGeometry(0.025, 0.025, 1.5, 10),
      shaftMaterial,
    );
    shaft.name = "ArrowShaft";
    this.add(shaft);

    const point = new THREE.Mesh(
      new THREE.ConeGeometry(0.085, 0.28, 10),
      metalMaterial,
    );
    point.name = "ArrowPoint";
    point.position.y = 0.89;
    this.add(point);


    //plumas de la flecha
    const featherGeometry = new THREE.BoxGeometry(0.22, 0.28, 0.025);
    const featherHorizontal = new THREE.Mesh(featherGeometry, featherMaterial);
    featherHorizontal.name = "ArrowFeatherHorizontal";
    featherHorizontal.position.y = -0.62;
    this.add(featherHorizontal);

    const featherVertical = new THREE.Mesh(featherGeometry, featherMaterial);
    featherVertical.name = "ArrowFeatherVertical";
    featherVertical.position.y = -0.62;
    featherVertical.rotation.y = Math.PI / 2;
    this.add(featherVertical);

    this.traverse((node) => {
      if (node.isMesh) {
        node.castShadow = true;
      }
    });
  }

  //orienta la flecha en la dir del desplazamiento
  alignWithDirection(direction) {
    if (direction.lengthSq() > Number.EPSILON) {
      this.quaternion.setFromUnitVectors(
        LOCAL_FORWARD,
        direction.clone().normalize(),
      );
    }
  }

  //liberar memoria
  dispose() {
    this.traverse((node) => {
      if (!node.isMesh) {
        return;
      }

      node.geometry.dispose();
      const materials = Array.isArray(node.material)
        ? node.material
        : [node.material];
      materials.forEach((material) => material.dispose());
    });
  }
}
