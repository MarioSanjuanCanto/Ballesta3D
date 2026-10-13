

// Variables globales que van siempre
var renderer, scene, camera;
var cameraControls;
var angulo = -0.01;

// 1-inicializa 
init();
// 2-Crea una escena
loadScene();
// 3-renderiza
render();

function init()
{
  renderer = new THREE.WebGLRenderer();
  renderer.setSize( window.innerWidth, window.innerHeight );
  renderer.setClearColor( new THREE.Color(0xFFFFFF) );
  document.getElementById('container').appendChild( renderer.domElement );

  scene = new THREE.Scene();

  var aspectRatio = window.innerWidth / window.innerHeight;
  camera = new THREE.PerspectiveCamera( 50, aspectRatio , 0.1, 100 );
  camera.position.set( 1, 1.5, 2 );

  cameraControls = new THREE.OrbitControls( camera, renderer.domElement );
  cameraControls.target.set( 0, 0, 0 );

  window.addEventListener('resize', updateAspectRatio );
}



function loadScene()
{
	// Añade el objeto grafico a la escena
    //let material = new THREE.MeshBasicMaterial({ color: 0x00ff00 }); // Verde

    const geometry = new THREE.BufferGeometry();

    const vertices = new Float32Array([
    // Triángulo 1
    -1,  1, 0,   // arriba izquierda
    -1, -1, 0,   // abajo izquierda
     1, -1, 0,   // abajo derecha

    // Triángulo 2
    -1,  1, 0,   // arriba izquierda
     1, -1, 0,   // abajo derecha
     1,  1, 0    // arriba derecha
]);

    geometry.setAttribute(
        'position',
        new THREE.BufferAttribute(vertices, 3)
    );

    // Material
   // Colores
    const colors = new Float32Array([
        // Triángulo 1 -> rojo
        1, 0, 0,
        1, 0, 0,
        1, 0, 0,

        // Triángulo 2 -> azul
        0, 0, 1,
        0, 0, 1,
        0, 0, 1
    ]);

    geometry.setAttribute(
        'color',
        new THREE.BufferAttribute(colors, 3)
    );

    const material = new THREE.MeshBasicMaterial({
        vertexColors: true,
        side: THREE.DoubleSide
    });

// Crear objeto visible
const cuadrado = new THREE.Mesh(geometry, material);

// Añadirlo a la escena
scene.add(cuadrado);

}


function updateAspectRatio()
{
  renderer.setSize(window.innerWidth, window.innerHeight);
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
}

function update()
{
  // Cambios para actualizar la camara segun mvto del raton
  cameraControls.update();
}

function render()
{
	requestAnimationFrame( render );
	update();
	renderer.render( scene, camera );
}