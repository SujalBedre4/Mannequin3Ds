THREE.UCSCharacter = function () {
  var scope = this;

  var mesh;
  var transparentLayer;
  var bodyd = [];
  bodyd[0] = "";

  this.scale = 1;
  this.infodis = 0;
  this.root = new THREE.Object3D();
  this.showTransparentLayer = true;

  this.numSkins;
  this.numMorphs;

  this.skins = [];
  this.materials = [];
  this.morphs = [];

  this.onLoadComplete = function () {};

  this.loadCounter = 0;

  this.loadParts = function (config) {
    this.numSkins = config.skins.length;
    this.numMorphs = config.morphs.length;

    // Character geometry + number of skins
    this.loadCounter = 1 + config.skins.length;

    // SKINS
    //alert('hi');
    console.log("UCSCharacter loadParts");
    this.skins = loadTextures(config.baseUrl + "skins/", config.skins);
    this.materials = createMaterials(this.skins);
    
    // If no skins to load, we need to manually adjust the counter
    if (config.skins.length === 0) {
      console.log("No skins to load, adjusting loadCounter");
      // The loadCounter was set to 1 + 0 = 1, but no skin loading callbacks will occur
      // So we just need to wait for the character geometry to load
    }

    // MORPHS
    this.morphs = config.morphs;

    // CHARACTER
    var loader = new THREE.JSONLoader();
    console.log(config.baseUrl + config.character);
    loader.load(config.baseUrl + config.character, function (geometry) {
      geometry.computeBoundingBox();
      geometry.computeVertexNormals();

      //THREE.AnimationHandler.add( geometry.animation );

      mesh = new THREE.SkinnedMesh(geometry, new THREE.MeshFaceMaterial());
      scope.root.add(mesh);

      // Create transparent layer (0.5cm = 5mm expansion)
      // Calculate scale factor based on model size
      var bb = geometry.boundingBox;
      var modelHeight = bb.max.y - bb.min.y;
      // Use a more visible expansion factor for testing
      var expansionFactor = 1.05; // 5% larger - should be clearly visible

      // Create transparent layer mesh - using regular mesh first to test visibility
      var transparentGeometry = geometry.clone();

      // Scale the geometry vertices directly instead of using mesh scaling
      for (var i = 0; i < transparentGeometry.vertices.length; i++) {
        transparentGeometry.vertices[i].multiplyScalar(expansionFactor);
      }
      transparentGeometry.verticesNeedUpdate = true;
      transparentGeometry.computeVertexNormals();

      var transparentMaterial = new THREE.MeshBasicMaterial({
        color: 0x00ff00, // Change to green for better visibility
        transparent: true,
        opacity: 0.9, // Increase opacity for testing
        side: THREE.DoubleSide,
        wireframe: true, // Disable wireframe to see solid overlay
        depthWrite: false,
      });

      // Try with regular Mesh first to see if it's visible
      transparentLayer = new THREE.Mesh(
        transparentGeometry,
        transparentMaterial
      );

      // Make sure the layer is visible and positioned correctly
      transparentLayer.renderOrder = 1000; // Render after the main mesh

      console.log(
        "Yellow layer created with expansion factor:",
        expansionFactor
      );
      console.log("Yellow layer material:", transparentMaterial);
      console.log(
        "Yellow layer geometry vertices:",
        transparentGeometry.vertices.length
      );

      // Make transparent layer a child of the mesh for automatic positioning
      mesh.add(transparentLayer);
      
      // Reset local transform since it's now relative to the mesh
      transparentLayer.position.set(0, 0, 0);
      transparentLayer.rotation.set(0, 0, 0);
      transparentLayer.scale.set(1, 1, 1);

      console.log("Transparent layer added as child of mesh for automatic positioning");

      scope.root.scale.set(config.s, config.s, config.s);
      // scope.root.position.set( config.x, config.y - bb.min.y * config.s, config.z );
      // scope.root.position.set( config.x, scope.root.position.y, scope.root.position.z );
      console.log("X-Axis Position:", config.x); // Debug x-value

      // scope.root.position.set(config.x, config.y - bb.min.y * config.s, config.z);

      mesh.castShadow = true;
      mesh.receiveShadow = true;

      transparentLayer.castShadow = false;
      transparentLayer.receiveShadow = false;

      animation = new THREE.Animation(mesh, geometry.animation);
      animation.play();

      // Initialize morph target influences
      if (mesh && mesh.morphTargetInfluences) {
        console.log("Initializing morphTargetInfluences, length:", mesh.morphTargetInfluences.length);
        for (var i = 0; i < mesh.morphTargetInfluences.length; i++) {
          mesh.morphTargetInfluences[i] = 0;
        }
        console.log("MorphTargetInfluences initialized to 0");
      }

      // Only set skin if skins are available
      if (scope.numSkins > 0) {
        scope.setSkin(0);
      } else {
        // No skins available, use a default material
        if (mesh) {
          mesh.material = new THREE.MeshLambertMaterial({
            color: 0xcccccc,
            skinning: true,
            morphTargets: true,
            wireframe: false
          });
          console.log("Default material applied with morphTargets enabled");
        }
      }

      scope.checkLoadComplete();
    });
  };

  this.setSkin = function (index) {
    if (!this.infodis) {
      this.infodis = 1;
    } else {
      $("#info").html(bodyd[index]);
      if (index != 0) {
        if ($("#volumeimg").is(":empty")) {
          $("#volumeimg").show();
          $("#volumeimg").append(
            "click for audio<img title='click for audio' type='image' id='icon' src='images/index.png' onclick='callme()' ></img>" +
              "<img title='click for audio' type='image' id='iconstop' src='images/iconstop.png' onclick='stopspeak()' ></img>"
          );
        }
      } else {
        $("#volumeimg").empty();
        $("#volumeimg").hide();
      }
    }
    console.log("UCSCharacter setSkin" + index);

    if (mesh && scope.materials && scope.materials.length > 0) {
      mesh.material = scope.materials[index];
    } else if (mesh) {
      // No textures available, use default material
      mesh.material = new THREE.MeshLambertMaterial({
        color: 0xcccccc,
        skinning: true,
        morphTargets: true,
        wireframe: false
      });
    }
  };

  this.toggleTransparentLayer = function (visible) {
    scope.showTransparentLayer = visible;
    if (transparentLayer) {
      transparentLayer.visible = visible;
    }
  };

  this.setTransparentLayerOpacity = function (opacity) {
    if (transparentLayer && transparentLayer.material) {
      transparentLayer.material.opacity = opacity;
    }
  };

  this.updateTransparentLayerPosition = function () {
    if (transparentLayer && mesh) {
      // Since transparent layer is now a child of mesh, it automatically follows
      // This function can be used to add custom offsets if needed
      
      // Debug: Log positions occasionally
      if (Math.random() < 0.001) {
        // Log roughly once per second at 60fps
        console.log("Mesh world position:", mesh.getWorldPosition(new THREE.Vector3()));
        console.log("Transparent layer world position:", transparentLayer.getWorldPosition(new THREE.Vector3()));
        console.log("Transparent layer local position:", transparentLayer.position);
      }
    }
  };

  // Method to manually set transparent layer position (local to mesh)
  this.setTransparentLayerPosition = function (x, y, z) {
    if (transparentLayer) {
      transparentLayer.position.set(x, y, z);
      console.log("Transparent layer LOCAL position manually set to:", x, y, z);
      console.log("Transparent layer WORLD position:", transparentLayer.getWorldPosition(new THREE.Vector3()));
    }
  };

  // Method to offset transparent layer position relative to its current local position
  this.offsetTransparentLayerPosition = function (offsetX, offsetY, offsetZ) {
    if (transparentLayer) {
      transparentLayer.position.set(
        transparentLayer.position.x + offsetX,
        transparentLayer.position.y + offsetY,
        transparentLayer.position.z + offsetZ
      );
      console.log("Transparent layer position offset by:", offsetX, offsetY, offsetZ);
      console.log("New local position:", transparentLayer.position);
    }
  };

  // Method to set world position (converts to local coordinates)
  this.setTransparentLayerWorldPosition = function (worldX, worldY, worldZ) {
    if (transparentLayer && mesh) {
      var worldPos = new THREE.Vector3(worldX, worldY, worldZ);
      var localPos = mesh.worldToLocal(worldPos.clone());
      transparentLayer.position.copy(localPos);
      console.log("Transparent layer world position set to:", worldX, worldY, worldZ);
      console.log("Converted to local position:", localPos);
    }
  };

  this.testLayer = function () {
    console.log("=== LAYER DEBUG INFO ===");
    console.log("Transparent layer exists:", !!transparentLayer);
    console.log("Main mesh exists:", !!mesh);
    if (transparentLayer && mesh) {
      console.log("Layer visible:", transparentLayer.visible);
      console.log("Layer material:", transparentLayer.material);
      console.log("Mesh local position:", mesh.position);
      console.log("Layer local position:", transparentLayer.position);
      console.log("Mesh world position:", mesh.getWorldPosition(new THREE.Vector3()));
      console.log("Layer world position:", transparentLayer.getWorldPosition(new THREE.Vector3()));
      console.log("Layer parent is mesh:", transparentLayer.parent === mesh);
      console.log("Mesh children count:", mesh.children.length);
      
      // Test moving the layer
      console.log("Testing layer movement...");
      this.setTransparentLayerPosition(0, 100, 0);
      console.log("Layer moved to local position (0, 100, 0)");
    }
  };

  this.toggleWireframe = function () {
    if (transparentLayer && transparentLayer.material) {
      transparentLayer.material.wireframe =
        !transparentLayer.material.wireframe;
      console.log("Wireframe toggled to:", transparentLayer.material.wireframe);
    }
  };

  // Direct access to transparent layer for manual manipulation
  this.getTransparentLayer = function () {
    return transparentLayer;
  };

  // Get current transparent layer position
  this.getTransparentLayerPosition = function () {
    if (transparentLayer) {
      return transparentLayer.position.clone();
    }
    return null;
  };

  // Get the mesh for debugging
  this.getMesh = function () {
    return mesh;
  };

  this.updateMorphs = function (influences) {
    console.log("UCSCharacter updateMorphs called with influences:", influences);
    if (mesh && mesh.morphTargetInfluences) {
      console.log("Mesh available, morphTargetInfluences length:", mesh.morphTargetInfluences.length);
      console.log("Available morphs:", scope.morphs);
      console.log("numMorphs:", scope.numMorphs);
      
      for (var i = 0; i < scope.numMorphs; i++) {
        var morphName = scope.morphs[i];
        var influence = influences[morphName];
        
        if (influence !== undefined) {
          mesh.morphTargetInfluences[i] = influence / 100;
          console.log("Applied morph", morphName, "at index", i, "with value", influence / 100);
        } else {
          console.warn("Morph influence not found for:", morphName);
        }
      }
      console.log("Final morphTargetInfluences:", mesh.morphTargetInfluences);
      
      // Force geometry update
      if (mesh.geometry) {
        mesh.geometry.morphTargetsNeedUpdate = true;
      }
      
      // Force material update if it exists
      if (mesh.material) {
        mesh.material.needsUpdate = true;
      }
      
    } else {
      console.warn("UCSCharacter updateMorphs: mesh or morphTargetInfluences not available");
    }
  };

  function loadTextures(baseUrl, textureUrls) {
    console.log("loadTextures UCSCharacter");
    var mapping = THREE.UVMapping;
    var textures = [];

    if (textureUrls.length === 0) {
      console.log("No textures to load");
      // Since no textures are being loaded, we need to adjust the loadCounter
      // by calling checkLoadComplete for each skin that would have been loaded
      return textures;
    }

    for (var i = 0; i < textureUrls.length; i++) {
      textures[i] = THREE.ImageUtils.loadTexture(
        baseUrl + textureUrls[i],
        mapping,
        scope.checkLoadComplete
      );

      var name = textureUrls[i];
      name = name.replace(/\.jpg/g, "");
      textures[i].name = name;
      console.log(textures[i].name);
    }

    return textures;
  }

  function createMaterials(skins) {
    var materials = [];
    console.log("createMaterials UCSCharacter");
    
    if (skins.length === 0) {
      // No skins provided, return empty array
      console.log("No skins provided, materials array will be empty");
      return materials;
    }
    
    for (var i = 0; i < skins.length; i++) {
      materials[i] = new THREE.MeshLambertMaterial({
        color: 0xeeeeee,
        specular: 10.0,
        map: skins[i],
        skinning: true,
        morphTargets: true,
        wrapAround: true,
      });
    }

    return materials;
  }

  this.checkLoadComplete = function () {
    console.log("checkLoadComplete");
    scope.loadCounter -= 1;

    if (scope.loadCounter === 0) {
      scope.onLoadComplete();
    }
  };
};
