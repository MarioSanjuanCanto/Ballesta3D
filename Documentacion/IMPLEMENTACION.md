# Resumen de implementación

## Escena y elementos visuales

- **Escena 3D:** `THREE.Scene`, cámara en perspectiva y `WebGLRenderer`.
- La cabina tiene dos ventanas con marcos de madera. La delantera da al cañón y la trasera al patio.
- **Barranco:** bloques `BoxGeometry` colocados a ambos lados para dejar libre el hueco central.
- **Río y cascada:** planos `PlaneGeometry` con material iluminado y la textura `water.jpg`.
- **Carga del agua:** `TextureLoader` carga la imagen mediante una ruta creada con `new URL(..., import.meta.url)` desde `config.js`.
- **Textura del agua:** `TextureLoader` carga `water.jpg` directamente y la asigna al material.
- **Repetición:** `RepeatWrapping` y `texture.repeat` repiten la imagen a lo largo del río y verticalmente en la cascada, evitando que se estire.
- **Color de la textura:** se utiliza `sRGBEncoding` para representar correctamente los colores del JPG.
- **Árboles:** `GLTFLoader` carga una sola vez `low_poly_tree_concept.glb`; el modelo se normaliza, se adapta a un material sencillo y se clona en seis posiciones de los laterales con distintos tamaños y giros.
- **Créditos del árbol:** “Low Poly Tree Concept” de [sycoinc](https://sketchfab.com/3d-models/low-poly-tree-concept-e815f8acd6d34528a82feef38d5af880), licencia CC BY 4.0.
- **Raíles:** barras y postes construidos con `BoxGeometry`; las barras usan `wood512.jpg`, cargada con `TextureLoader` y repetida con `RepeatWrapping` para evitar que se estire.
- **Dianas:** cada diana es un `THREE.Group` con discos, soporte, ruedas y estandarte.
- **Discos de las dianas:** varios `CylinderGeometry` muy finos y superpuestos para formar anillos de distintos tamaños y colores.
- **Estandartes:** tela creada manualmente con `BufferGeometry`; el emblema es un círculo independiente.
- **Nombres y sombras:** los nodos tienen nombres y se recorren con `traverse()` para configurar sus sombras.

## Patio nocturno

El botón `Patio nocturno` inicia un reto independiente detrás de la cabaña. La cámara gira 180° hacia la ventana trasera. Con `M` se pausa o reanuda la partida. El menú permite empezar otra en cualquiera de los dos campos, con la puntuación a cero.

`Courtyard` es un grupo de la misma escena, situado en la pared trasera y girado π radianes. Así se pueden reutilizar las dianas, los controles y las físicas del cañón. Los pinos se dibujan mediante `InstancedMesh`. La luna, las estrellas y el cielo degradado pertenecen al patio.

Al elegir el patio, `Game.setNight` desactiva la iluminación diurna. El patio combina una luz hemisférica, una direccional azulada con sombras y cuatro luces puntuales cálidas en los faroles. Al volver al cañón se recuperan la luz y la niebla originales.

Los paneles de cristal permiten ver las dianas, pero bloquean el paso. Los dos laterales oscilan con fases distintas y la compuerta central sube y baja. El jugador debe desplazarse por la cabina con `A` y `D` y esperar a que haya un hueco. Cada panel tiene una caja cinemática de Oimo que sigue su posición mundial. Al bloquear un impacto, el cristal destella en ámbar y la puntuación se mantiene.

| Ronda del patio | Dianas | Obstáculos |
| --- | --- | --- |
| 1 | Tres fijas | Movimiento inicial |
| 2 | Tres con desplazamiento lateral | Mayor velocidad |
| 3 | Dos con recorrido elíptico y una en forma de infinito | Velocidad máxima |

Cada acierto suma 100 puntos. Al completar las nueve dianas se muestra el resultado de 900 puntos. Una partida nueva elimina los proyectiles y las dianas anteriores y reinicia los paneles.

## Estilo visual e iluminación

- **Material sencillo:** `MeshLambertMaterial` aplicado al escenario, cabina, dianas, arma y flechas; recibe iluminación sin utilizar sombreado toon ni contornos duplicados.
- **Luz ambiental:** `HemisphereLight` para iluminar también las zonas que no reciben el sol.
- **Luz solar:** `DirectionalLight` situada sobre la cabina y orientada hacia las dianas.
- **Sombras:** mapas de sombras suaves mediante `PCFSoftShadowMap`.
- **Color final:** salida `sRGBEncoding`, `ACESFilmicToneMapping` y exposición `1.15`.
- **Profundidad:** niebla `THREE.Fog` del mismo color que el cielo.

## Jugador y controles

- **Movimiento:** teclado WASD registrado por `InputManager` y aplicado a la cámara en `Player`.
- **Mirada:** movimiento del ratón con `Pointer Lock` para girar la cámara.
- **Límites de la cabina:** `MathUtils.clamp()` impide que la cámara atraviese las paredes.
- **Modo apuntado:** el clic derecho acerca la vista reduciendo el campo de visión de la cámara.
- **Adaptación de pantalla:** cámara y renderer se actualizan al cambiar el tamaño de la ventana.

## Arma, proyectiles y físicas

- **Ballesta:** `THREE.Group` unido a la cámara y construido con geometrías simples.
- **Flecha:** `THREE.Group` formado por cilindro, cono y plumas.
- **Carga del disparo:** mantener el clic izquierdo aumenta progresivamente un valor entre `0` y `1`.
- **Fuerza del disparo:** `MathUtils.lerp()` convierte la carga en una velocidad entre el mínimo y el máximo configurados.
- **Físicas:** motor **OimoPhysics** con gravedad para mover las flechas.
- **Cuerpo de la flecha:** cápsula física dinámica que recibe velocidad y gravedad.
- **Unión física-visual:** Oimo mueve una cápsula invisible y, en cada fotograma, su posición y orientación se copian al `THREE.Group` visible de la flecha.
- **Colisión con dianas:** cuerpos estáticos para las dianas fijas y cinemáticos para las móviles.
- **Puntuación:** cualquier impacto válido sobre una diana concede siempre `100` puntos, independientemente del anillo alcanzado.
- Los límites de ambos campos y las paredes que rodean la ventana trasera se representan con cajas estáticas. Cuando hay proyectiles en vuelo, el motor usa subpasos de hasta 1/90 de segundo para detectar los contactos.
- **Decoración sin colisión:** árboles y raíles siguen siendo visibles, pero no crean cuerpos físicos individuales.
- **Impacto con el escenario:** al detectar contacto con una caja física mediante `isTouching()`, la flecha y su cuerpo físico se eliminan.
- **Impacto:** los contactos de Oimo eliminan la flecha y la diana y suman puntos.

## Dianas y rondas del cañón

- **Creación de dianas:** `TargetManager` instancia objetos reutilizables de la clase `Target`.
- Las primeras seis rondas reparten las dianas al azar entre los tres raíles. En las cuatro últimas, cada raíl reserva una zona de movimiento a cada lado. El lado del recorrido exterior se elige al azar y se mezclan las posiciones fijas.
- **Máximo simultáneo:** hay 12 huecos (4 por cada raíl), por lo que pueden aparecer hasta 12 dianas a la vez.
- **Tamaños:** se eligen desde una lista configurable y disminuyen conforme avanzan las rondas.
- La primera ronda tiene dos dianas fijas. De la ronda 2 a la 6 se mueve lateralmente una de cada tres. El tamaño disminuye en las rondas 4 y 7.
- En las rondas 7 a 10 se mueve una de cada dos dianas. El raíl más cercano siempre incluye un recorrido en forma de infinito. Las dianas móviles pasan de cinco en las rondas 7 y 8 a seis en la 9 y la 10.
- **Final de ronda:** cuando la lista de dianas queda vacía comienza automáticamente la siguiente ronda.
- **Final de partida:** al vaciar la ronda 10 no se crean más dianas y se muestra la puntuación final.

## Interfaz y organización

- **HUD:** elementos HTML y CSS para mostrar los puntos, la ronda y la mirilla.
- La pantalla inicial resume los controles. `INICIAR PARTIDA` comienza en la ronda 1. Los accesos `Ir a la ronda 7` y `Patio nocturno` también están disponibles en la pausa y al terminar.
- `GameState` distingue entre `ready`, `playing`, `paused` y `finished`. En ambos campos el juego solo actualiza controles, dianas y físicas mientras está en `playing`.
- Al completar la última ronda de cada campo, el HUD muestra la puntuación final y permite volver a jugar o cambiar de campo.
- **Reinicio:** se ponen a cero puntuación y ronda, se eliminan dianas y flechas anteriores y se restauran arma, cámara y controles.
- **Gestor de audio:** `AudioManager` carga los MP3 mediante `HTMLAudioElement` y rutas creadas con `new URL(..., import.meta.url)`.
- **Precarga:** cada sonido utiliza `preload: "auto"` para estar preparado antes de reproducirse.
- **Reproducción:** se clona el audio original antes de reproducirlo, permitiendo que varios efectos suenen seguidos o a la vez.
- **Eventos de sonido:** `XbowShoot.mp3` suena al disparar y `TargetSuccessHit.mp3` al acertar una diana.
- **Volumen:** los dos volúmenes se ajustan por separado desde la sección `audio` de `config.js`.
- **Estado de partida:** `GameState` guarda puntuación, ronda y estado, y avisa al HUD cuando cambian.
- **Configuración:** velocidades, fuerzas, tamaños y dificultad están centralizados en `config.js`.
- **Bucle principal:** `requestAnimationFrame()` actualiza jugador, dianas, arma, físicas, HUD y renderizado.
- **Grafo de escena:** cabina, escenario, luces, dianas, arma y proyectiles se organizan mediante `THREE.Group` y `add()`.

## Animaciones

Todas las animaciones propias se actualizan cada fotograma desde `requestAnimationFrame()` utilizando `deltaTime`. De esta forma mantienen aproximadamente la misma velocidad aunque cambien los FPS.

### Ballesta

- **Tensión de la cuerda:** la cuerda son dos cilindros que comparten un punto central. Mientras se mantiene el disparo, `strength` aumenta entre `0` y `1` y ese punto retrocede hasta `stringPullDistance`.
- **Construcción dinámica:** en cada fotograma se recalculan la posición, longitud y rotación de ambos cilindros para que sigan unidos a los extremos del arco y al centro móvil.
- **Suavizado:** `MathUtils.damp()` acerca `displayedStrength` a la carga real gradualmente; por eso la cuerda no cambia de posición mediante saltos.
- **Retroceso:** al disparar, `recoil` pasa a `1`. Este valor desplaza y gira ligeramente todo el grupo de la ballesta y después vuelve suavemente a `0` mediante `MathUtils.damp()`.
- **Aviso de carga máxima:** cuando `strength` llega a `1` mientras se mantiene pulsado el disparo, `Math.sin()` genera una vibración rápida que modifica ligeramente la posición y la rotación de la ballesta. Al soltar el botón se detiene inmediatamente.
- **Configuración:** el recorrido de la cuerda, el retroceso y la intensidad y velocidad de la vibración se ajustan desde la sección `weapon` de `config.js`.

### Dianas

La fase `t` de cada diana avanza en cada fotograma con `deltaTime * movementSpeed`. Las dianas empiezan en fases distintas. El tiempo de una vuelta completa baja de 4,83 segundos en la ronda 7 a 3,93 en la 10.

| Trayectoria | Desplazamiento horizontal | Elevación sobre el carro |
| --- | --- | --- |
| Lateral | `A · sen(t)` | 0 |
| Elipse | `A · sen(t)` | `B · (1 + cos(t))` |
| Infinito | `A · sen(t)` | `B · (1 + sen(2t))` |

En el infinito, el disco sube y baja dos veces por vuelta y cruza el centro en sentidos distintos. La amplitud horizontal `A` pasa de 0,9 unidades a 1,75 en los extremos y 2,1 en los huecos interiores. La amplitud vertical `B` es 1, de modo que el disco se eleva hasta 2 unidades. Estos valores se ajustan en `GAME_CONFIG.targets`.

El centro del grupo `Target` coincide con el centro del disco y de su cuerpo cinemático en Oimo. El carro compensa la elevación en coordenadas locales para mantener las ruedas en el raíl mientras se alarga el soporte. En las trayectorias curvas, una estela dorada de puntos muestra el último cuarto de vuelta. Al acertar, el disco se detiene y la estela desaparece.

### Cámara e interfaz

- **Apuntado:** al mantener el clic derecho, `MathUtils.lerp()` aproxima el campo de visión actual al FOV de apuntado; al soltarlo vuelve progresivamente al FOV normal.
