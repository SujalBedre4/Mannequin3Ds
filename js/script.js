var SCREEN_WIDTH = window.innerWidth;
var SCREEN_HEIGHT = window.innerHeight;
var container;
var camera, scene;
var renderer;
var mesh;
var mouseX = 0,
  mouseY = 0;
var windowHalfX = window.innerWidth / 2;
var windowHalfY = window.innerHeight / 2;
var clock = new THREE.Clock();
var gui, skinConfig, morphConfig;
var measurementGUI;

document.addEventListener("mousemove", onDocumentMouseMove, false);

init();
animate();

function init() {
  container = document.getElementById("container");

  camera = new THREE.PerspectiveCamera(
    60,
    window.innerWidth / window.innerHeight,
    1,
    100000
  );
  camera.position.set(2000, 5000, 5000);

  scene = new THREE.Scene();

  // LIGHTS

  var light = new THREE.DirectionalLight(0xffffff, 1);
  light.position.set(0, 140, 500);
  light.position.multiplyScalar(1.1);
  light.color.setHSL(0.6, 0.075, 1);
  scene.add(light);

  //

  var light = new THREE.DirectionalLight(0xffffff, 1);
  light.position.set(0, -1, 0);
  scene.add(light);

  // RENDERER

  renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setClearColor(0xffffff);
  renderer.setPixelRatio(window.devicePixelRatio);
  renderer.setSize(SCREEN_WIDTH, SCREEN_HEIGHT);
  renderer.sortObjects = false;
  container.appendChild(renderer.domElement);

  // CHARACTER

  character = new THREE.UCSCharacter();
  character.onLoadComplete = function () {
    console.log("Load Complete");
    console.log(
      character.numSkins +
        " skins and " +
        character.numMorphs +
        " morphtargets loaded."
    );
    
    // Initialize the measurement GUI
    measurementGUI = new MeasurementGUI();
    measurementGUI.setCharacter(character);
    
    // Set up transparent layer GUI (optional, for debugging)
    gui = new dat.GUI({ autoPlace: false });
    gui.domElement.style.position = 'fixed';
    gui.domElement.style.top = '10px';
    gui.domElement.style.left = '10px';
    gui.domElement.style.zIndex = '999';
    document.body.appendChild(gui.domElement);
    
    setupTransparentLayerGUI();
    gui.width = 300;
    gui.open();
  };

  var loader = new THREE.XHRLoader();
  loader.load("models/skinned/UCS_config.json", function (text) {
    var config = JSON.parse(text);
    character.loadParts(config);
    scene.add(character.root);
  });

  window.addEventListener("resize", onWindowResize, false);

  controls = new THREE.OrbitControls(camera, renderer.domElement);
  controls.center.set(0, 3000, 0);

  controls.addEventListener("change", render);
}



function onWindowResize() {
  windowHalfX = window.innerWidth / 2;
  windowHalfY = window.innerHeight / 2;

  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();

  renderer.setSize(window.innerWidth, window.innerHeight);
}

function onDocumentMouseMove(event) {
  mouseX = (event.clientX - windowHalfX) * 10;
  mouseY = (event.clientY - windowHalfY) * 10;
}

//

function animate() {
  requestAnimationFrame(animate);

  controls.update();

  render();
}

function render() {
  var delta = 0.75 * clock.getDelta();

  // update skinning
  THREE.AnimationHandler.update(delta);
  
  // Force transparent layer position synchronization every frame
  if (character && character.updateTransparentLayerPosition) {
    character.updateTransparentLayerPosition();
  }

  renderer.render(scene, camera);
}

function setupTransparentLayerGUI() {
  var transparentLayerControls = {
    visible: true,
    opacity: 0.3,
    posX: 0,
    posY: 0,
    posZ: 0,
    offsetX: 0,
    offsetY: 0,
    offsetZ: 0,
    testLayer: function() {
      character.testLayer();
    },
    forceSync: function() {
      character.updateTransparentLayerPosition();
      console.log("Manual sync triggered");
    },
    setPosition: function() {
      character.setTransparentLayerPosition(
        transparentLayerControls.posX,
        transparentLayerControls.posY,
        transparentLayerControls.posZ
      );
    },
    setOffset: function() {
      character.offsetTransparentLayerPosition(
        transparentLayerControls.offsetX,
        transparentLayerControls.offsetY,
        transparentLayerControls.offsetZ
      );
    }
  };
  
  var transparentFolder = gui.addFolder('Transparent Layer');
  
  transparentFolder.add(transparentLayerControls, 'visible').onChange(function(value) {
    character.toggleTransparentLayer(value);
  });
  
  transparentFolder.add(transparentLayerControls, 'opacity', 0, 1).onChange(function(value) {
    character.setTransparentLayerOpacity(value);
  });
  
  // Position controls
  var positionFolder = transparentFolder.addFolder('Manual Position');
  positionFolder.add(transparentLayerControls, 'posX', -1000, 1000).name('X Position');
  positionFolder.add(transparentLayerControls, 'posY', -1000, 1000).name('Y Position');
  positionFolder.add(transparentLayerControls, 'posZ', -1000, 1000).name('Z Position');
  positionFolder.add(transparentLayerControls, 'setPosition').name('Apply Position');
  
  // Offset controls
  var offsetFolder = transparentFolder.addFolder('Offset Position');
  offsetFolder.add(transparentLayerControls, 'offsetX', -100, 100).name('X Offset');
  offsetFolder.add(transparentLayerControls, 'offsetY', -100, 100).name('Y Offset');
  offsetFolder.add(transparentLayerControls, 'offsetZ', -100, 100).name('Z Offset');
  offsetFolder.add(transparentLayerControls, 'setOffset').name('Apply Offset');
  
  transparentFolder.add(transparentLayerControls, 'testLayer').name('Debug Layer');
  transparentFolder.add(transparentLayerControls, 'forceSync').name('Force Sync');
  
  transparentFolder.open();
}
