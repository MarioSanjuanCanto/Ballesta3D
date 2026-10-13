import * as THREE from "three";
import { GLTFLoader } from "../../lib/GLTFLoader.module.js";

export class SceneryTrees extends THREE.Group {
  constructor(options = {}) {
    super();

    this.name = "SceneryTrees";
    this.placements = options.placements ?? [];
    this.loadModel(options.modelUrl);
  }

  //Cargar el modelo mesh del árbol 
  loadModel(modelUrl) {
    if (!modelUrl) {
      return;
    }

    new GLTFLoader().load(
      modelUrl,
      (gltf) => {
        const treeModel = gltf.scene;
        this.prepareMaterials(treeModel);
        const template = this.normalizeModel(treeModel);
        template.name = "LowPolyTreeTemplate";

        // Clono uno y lo pongo en las diferentes posicioens definidas
        this.placements.forEach((placement, index) => {
          const tree = template.clone(true);
          tree.name = `LowPolyTree${index + 1}`;
          tree.position.set(placement.x, placement.y, placement.z);
          tree.rotation.y = placement.rotationY ?? 0;
          tree.scale.setScalar(placement.scale ?? 4);
          this.add(tree);
        });
      },
      undefined,
      (error) => console.error("No se pudieron cargar los árboles.", error),
    );
  }

  //Cambia el material a un meshlambetr
  prepareMaterials(model) {
    model.traverse((node) => {
      if (!node.isMesh) {
        return;
      }

      const originalMaterial = node.material;
      node.material = new THREE.MeshLambertMaterial({
        color: originalMaterial.color ?? 0xffffff,
        map: originalMaterial.map ?? null,
        side: THREE.DoubleSide,
      });
      node.castShadow = true;
      node.receiveShadow = true;
    });
  }

  //Centrar al modelo y normalizarlo (que su base esté en el suelo ej)
  normalizeModel(model) {
    const originalBox = new THREE.Box3().setFromObject(model);
    const originalSize = new THREE.Vector3();
    originalBox.getSize(originalSize);

    model.scale.setScalar(1 / Math.max(originalSize.y, 0.001));
    model.updateMatrixWorld(true);

    const normalizedBox = new THREE.Box3().setFromObject(model);
    const center = new THREE.Vector3();
    normalizedBox.getCenter(center);
    model.position.set(-center.x, -normalizedBox.min.y, -center.z);

    const template = new THREE.Group();
    template.add(model);
    return template;
  }
}
