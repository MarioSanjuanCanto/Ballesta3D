import * as THREE from "three";
import * as OIMO from "../../lib/OimoPhysics/index.js";

export class CollisionSystem {
  constructor(projectileGroup, options = {}) {
    this.projectileGroup = projectileGroup;
    this.projectileLifetime = options.projectileLifetime ?? 8;
    this.onTargetHit = options.onTargetHit ?? (() => {});
    this.world = new OIMO.World(2, new OIMO.Vec3(0, -9.8, 0));
    this.projectiles = [];
    this.staticBodies = [];
    this.obstacles = new Map();
    this.targetBodies = new Map();
    this.bodiesByTarget = new Map();
    this.velocity = new THREE.Vector3();
    this.position = new THREE.Vector3();
  }


  //Crea las paredes físicas de los bordes del escenario
  registerStaticWalls(walls) {
    walls.forEach(({ position, size }) => {
      const body = this.createBody({
        position: new THREE.Vector3(position.x, position.y, position.z),
        orientation: new THREE.Quaternion(),
        type: OIMO.RigidBodyType.STATIC,
        geometry: new OIMO.OBoxGeometry(
          new OIMO.Vec3(size.x / 2, size.y / 2, size.z / 2),
        ),
      });
      this.staticBodies.push(body);
    });
  }

  // Las compuertas del patio tienen el mismo centro y volumen que su marco.
  setObstacles(panels) {
    this.obstacles.forEach((panel, body) => this.world.removeRigidBody(body));
    this.obstacles.clear();
    for (const panel of panels) {
      const { x, y, z } = panel.userData.size;
      const body = this.createBody({
        position: panel.getWorldPosition(new THREE.Vector3()),
        orientation: panel.getWorldQuaternion(new THREE.Quaternion()),
        type: OIMO.RigidBodyType.KINEMATIC,
        geometry: new OIMO.OBoxGeometry(new OIMO.Vec3(x / 2, y / 2, z / 2)),
      });
      this.obstacles.set(body, panel);
    }
  }

  //Asingarle un collider (cilindro) a cada diana
  registerTarget(target) {
    target.updateWorldMatrix(true, true);

    const position = new THREE.Vector3();
    const orientation = new THREE.Quaternion();
    const scale = new THREE.Vector3();
    target.getWorldPosition(position);
    target.getWorldQuaternion(orientation);
    target.getWorldScale(scale);
    orientation.multiply(
      new THREE.Quaternion().setFromAxisAngle(
        new THREE.Vector3(1, 0, 0),
        Math.PI / 2,
      ),
    );

    const body = this.createBody({
      position,
      orientation,
      type: target.userData.isMoving
        ? OIMO.RigidBodyType.KINEMATIC
        : OIMO.RigidBodyType.STATIC,
      geometry: new OIMO.OCylinderGeometry(scale.x, 0.18 * scale.z),
    });
    this.targetBodies.set(body, target);
    this.bodiesByTarget.set(target, body);
  }


  //quitarle el collider cuando se destruye
  unregisterTarget(target) {
    const body = this.bodiesByTarget.get(target);
    if (!body) {
      return;
    }

    this.world.removeRigidBody(body);
    this.targetBodies.delete(body);
    this.bodiesByTarget.delete(target);
  }

  //asignarle un cilidndro de físicas a laflecha cuando se dispara y le asigna velocidad (el tensado)
  launch(projectile, position, direction, speed) {
    projectile.position.copy(position);
    projectile.alignWithDirection(direction);
    this.projectileGroup.add(projectile);

    const body = this.createBody({
      position,
      orientation: projectile.quaternion,
      type: OIMO.RigidBodyType.DYNAMIC,
      geometry: new OIMO.OCapsuleGeometry(0.07, 0.72),
      density: 0.15,
    });
    body.setLinearVelocity(
      new OIMO.Vec3(
        direction.x * speed,
        direction.y * speed,
        direction.z * speed,
      ),
    );
    body.setRotationFactor(new OIMO.Vec3(0, 0, 0));
    body.setAutoSleep(false);

    this.projectiles.push({
      projectile,
      body,
      age: 0,
      incomingDirection: direction.clone().normalize(),
    });
  }

  //core del sistema de físicas que actualiza todo y comprueba colisiones
  update(deltaTime) {
    this.syncMovingTargets();
    this.obstacles.forEach((panel, body) => {
      const { x, y, z } = panel.getWorldPosition(this.position);
      body.setPosition(new OIMO.Vec3(x, y, z));
    });

    // Pasos cortos para detectar también el contacto con un panel entre fotogramas.
    const steps = this.projectiles.length ? Math.max(1, Math.ceil(deltaTime * 90)) : 1;
    for (let step = 0; step < steps; step += 1) {
      this.step(deltaTime / steps);
    }
  }

  step(deltaTime) {
    // Guardar la dirección anterior al impacto. La respuesta de la física
    // puede invertir la velocidad al resolver la colisión con la diana.
    this.projectiles.forEach((entry) => {
      const velocity = entry.body.getLinearVelocity();
      this.velocity.set(velocity.x, velocity.y, velocity.z);
      if (this.velocity.lengthSq() > Number.EPSILON) {
        entry.incomingDirection.copy(this.velocity).normalize();
      }
    });

    this.world.step(Math.max(0.001, Math.min(deltaTime, 1 / 30)));

    for (const entry of [...this.projectiles]) {
      if (!this.projectiles.includes(entry)) {
        continue;
      }

      entry.age += deltaTime;
      this.syncProjectile(entry);

      const targetHit = this.findHitTarget(entry.body);
      if (targetHit) {
        this.stickProjectile(entry, targetHit);
        this.onTargetHit(entry.projectile, targetHit);
        continue;
      }

      if (this.isTouchingScenery(entry.body)) {
        this.removeProjectile(entry);
        continue;
      }

      if (entry.age >= this.projectileLifetime || entry.projectile.position.y < -12) {
        this.removeProjectile(entry);
      }
    }
  }

  //para mover los colliders de las dianas junto a las dianas
  syncMovingTargets() {
    this.bodiesByTarget.forEach((body, target) => {
      if (!target.userData.isMoving) {
        return;
      }

      //mover el collider junto a la diana
      target.updateWorldMatrix(true, true);
      const position = target.getWorldPosition(this.position);
      body.setPosition(new OIMO.Vec3(position.x, position.y, position.z));
    });
  }

  //aqui se crea el cueerpo de la flecha
  createBody({
    position,
    orientation,
    type,
    geometry,
    density = 1,
  }) {
    const bodyConfig = new OIMO.RigidBodyConfig();
    bodyConfig.type = type;
    bodyConfig.position = new OIMO.Vec3(position.x, position.y, position.z);
    bodyConfig.autoSleep = false;

    const body = new OIMO.RigidBody(bodyConfig);
    body.setOrientation(
      new OIMO.Quat(
        orientation.x,
        orientation.y,
        orientation.z,
        orientation.w,
      ),
    );

    const shapeConfig = new OIMO.ShapeConfig();
    shapeConfig.geometry = geometry;
    shapeConfig.density = density;
    shapeConfig.friction = 0.2;
    body.addShape(new OIMO.Shape(shapeConfig));
    this.world.addRigidBody(body);
    return body;
  }

  //copia la pos del cuerpo físico a la flecha cada frame
  syncProjectile({ projectile, body }) {
    const position = body.getPosition();
    const velocity = body.getLinearVelocity();

    projectile.position.set(position.x, position.y, position.z);
    this.velocity.set(velocity.x, velocity.y, velocity.z);
    projectile.alignWithDirection(this.velocity);
    body.setOrientation(
      new OIMO.Quat(
        projectile.quaternion.x,
        projectile.quaternion.y,
        projectile.quaternion.z,
        projectile.quaternion.w,
      ),
    );
  }

  //Comprobar si una flecha a colisoinado con una diana
  findHitTarget(projectileBody) {
    let contactLink = projectileBody.getContactLinkList();

    while (contactLink) {
      const contact = contactLink.getContact();
      const target = this.targetBodies.get(contactLink.getOther());

      if (target && contact?.isTouching()) {
        return target;
      }

      contactLink = contactLink.getNext();
    }

    return null;
  }

  //Comprobar si la flecha ha soliconado con el escenario y luego el update borra la flecha
  isTouchingScenery(projectileBody) {
    let contactLink = projectileBody.getContactLinkList();

    while (contactLink) {
      const contact = contactLink.getContact();
      if (contact?.isTouching()) {
        const other = contactLink.getOther();
        const panel = this.obstacles.get(other);
        if (panel) {
          panel.userData.onBlock();
          return true;
        }
        if (this.staticBodies.includes(other)) {
          return true;
        }
      }

      contactLink = contactLink.getNext();
    }

    return false;
  }

  //Elimina las físicas y deja el mesh de la flecha clavado en la diana.
  stickProjectile(entry, target) {
    this.world.removeRigidBody(entry.body);
    this.projectiles.splice(this.projectiles.indexOf(entry), 1);

    entry.projectile.alignWithDirection(entry.incomingDirection);
    entry.projectile.updateWorldMatrix(true, false);
    target.updateWorldMatrix(true, false);
    target.attach(entry.projectile);
  }

  //borrar el cuepro físico y mesh de la flecha (para cuando colisione con el escenario)
  removeProjectile(entry) {
    this.world.removeRigidBody(entry.body);
    this.projectileGroup.remove(entry.projectile);
    entry.projectile.dispose();
    this.projectiles.splice(this.projectiles.indexOf(entry), 1);
  }

  clearProjectiles() {
    [...this.projectiles].forEach((entry) => this.removeProjectile(entry));
  }

  //borrar cuerpos físicos al cerar el juego
  dispose() {
    this.clearProjectiles();
    this.setObstacles([]);
    this.targetBodies.forEach((_target, body) => {
      this.world.removeRigidBody(body);
    });
    this.staticBodies.forEach((body) => this.world.removeRigidBody(body));
    this.staticBodies.length = 0;
    this.targetBodies.clear();
    this.bodiesByTarget.clear();
  }
}
