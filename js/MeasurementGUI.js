

class MeasurementGUI {
    constructor() {
        this.character = null;
        this.gui = null;
        this.measurements = {
            height: 170,      // cm
            weight: 70,       // kg
            chest: 90,        // cm
            shoulders: 45,    // cm
            neck: 35,         // cm
            muscleDefinition: 50,  // 0-100%
            bodyFat: 50,      // 0-1                    height: 165,
                    weight: 60,
                    chest: 90,
                    shoulders: 40,
                    neck: 32,
                    muscleDefinition: 20,
                    bodyFat: 22,
                    age: 25           // years
        };
        
        this.calculatedValues = {
            bmi: 0,
            bodyType: '',
            displayInfo: function() {
                return `BMI: ${this.bmi.toFixed(1)} (${this.bodyType})`;
            }
        };
        
        this.morphInfluences = {
            morph_Group1: 0,
            morph_female: 0,
            morph_muscle: 0,
            morph_aged: 0,
            morph_body_skinny: 0
        };
        
        this.setupGUI();
    }
    
    setCharacter(character) {
        this.character = character;
        this.onMeasurementChange(); 
    }
    
    setupGUI() {
        this.gui = new dat.GUI({ autoPlace: false });
        this.gui.width = 300;
        
        // Position GUI on the right side
        this.gui.domElement.style.position = 'fixed';
        this.gui.domElement.style.top = '10px';
        this.gui.domElement.style.right = '10px';
        this.gui.domElement.style.zIndex = '1000';
        
        // Append to body
        document.body.appendChild(this.gui.domElement);
        
        // Body Measurements folder
        const measurementsFolder = this.gui.addFolder('Body Measurements');
        
        measurementsFolder.add(this.measurements, 'height', 150, 200)
            .name('Height (cm)')
            .onChange(() => this.onMeasurementChange());
            
        measurementsFolder.add(this.measurements, 'weight', 50, 120)
            .name('Weight (kg)')
            .onChange(() => this.onMeasurementChange());
            
        measurementsFolder.add(this.measurements, 'chest', 70, 120)
            .name('Chest (cm)')
            .onChange(() => this.onMeasurementChange());
            
        measurementsFolder.add(this.measurements, 'shoulders', 35, 60)
            .name('Shoulders (cm)')
            .onChange(() => this.onMeasurementChange());
            
        measurementsFolder.add(this.measurements, 'neck', 30, 50)
            .name('Neck (cm)')
            .onChange(() => this.onMeasurementChange());
        
        measurementsFolder.open();
        
        // Calculated Values Display
        const infoFolder = this.gui.addFolder('Calculated Values');
        this.bmiController = infoFolder.add(this.calculatedValues, 'displayInfo').name('Body Info');
        this.bmiController.domElement.style.pointerEvents = 'none'; // Make it read-only
        infoFolder.open();
        
        // Body Type folder
        const bodyTypeFolder = this.gui.addFolder('Body Type');
        
        bodyTypeFolder.add(this.measurements, 'muscleDefinition', 0, 100)
            .name('Muscle Definition (%)')
            .onChange(() => this.onMeasurementChange());
            
        bodyTypeFolder.add(this.measurements, 'bodyFat', 0, 100)
            .name('Body Fat (%)')
            .onChange(() => this.onMeasurementChange());
            
        bodyTypeFolder.add(this.measurements, 'age', 18, 80)
            .name('Age (years)')
            .onChange(() => this.onMeasurementChange());
        
        bodyTypeFolder.open();
        
        // Morph Controls folder (for fine-tuning)
        const morphFolder = this.gui.addFolder('Advanced Morphs');
        
        morphFolder.add(this.morphInfluences, 'morph_Group1', 0, 100)
            .name('Group1')
            .onChange(() => this.updateMorphs());
            
        morphFolder.add(this.morphInfluences, 'morph_female', 0, 100)
            .name('Female')
            .onChange(() => this.updateMorphs());
            
        morphFolder.add(this.morphInfluences, 'morph_muscle', 0, 100)
            .name('Muscle')
            .onChange(() => this.updateMorphs());
            
        morphFolder.add(this.morphInfluences, 'morph_aged', 0, 100)
            .name('Aged')
            .onChange(() => this.updateMorphs());
            
        morphFolder.add(this.morphInfluences, 'morph_body_skinny', 0, 100)
            .name('Skinny')
            .onChange(() => this.updateMorphs());
        
        // Keep morphs folder closed by default
        // morphFolder.open();
        
        // Presets folder
        const presetsFolder = this.gui.addFolder('Presets');
        
        const presetControls = {
            'Athletic Male': () => this.loadPreset('athletic_male'),
            'Slim Female': () => this.loadPreset('slim_female'),
            'Heavy Build': () => this.loadPreset('heavy_build'),
            'Elderly': () => this.loadPreset('elderly'),
            'Reset Default': () => this.loadPreset('default')
        };
        
        Object.keys(presetControls).forEach(presetName => {
            presetsFolder.add(presetControls, presetName).name(presetName);
        });
        
        // Test Controls folder
        const testFolder = this.gui.addFolder('Test Controls');
        
        const testControls = {
            'Test Female Morph': () => {
                this.morphInfluences.morph_female = 100;
                this.updateMorphs();
                this.gui.updateDisplay();
                console.log('Test: Female morph set to 100%');
            },
            'Test Muscle Morph': () => {
                this.morphInfluences.morph_muscle = 100;
                this.updateMorphs();
                this.gui.updateDisplay();
                console.log('Test: Muscle morph set to 100%');
            },
            'Test Skinny Morph': () => {
                this.morphInfluences.morph_body_skinny = 100;
                this.updateMorphs();
                this.gui.updateDisplay();
                console.log('Test: Skinny morph set to 100%');
            },
            'Reset All Morphs': () => {
                Object.keys(this.morphInfluences).forEach(key => {
                    this.morphInfluences[key] = 0;
                });
                this.updateMorphs();
                this.gui.updateDisplay();
                console.log('Test: All morphs reset to 0%');
            },
            'Log Character Info': () => {
                console.log('Character info:', this.character);
                if (this.character) {
                    console.log('Character morphs:', this.character.morphs);
                    console.log('Character numMorphs:', this.character.numMorphs);
                    const mesh = this.character.getMesh ? this.character.getMesh() : null;
                    if (mesh && mesh.morphTargetInfluences) {
                        console.log('Current morphTargetInfluences:', mesh.morphTargetInfluences);
                        console.log('Mesh geometry morph targets:', mesh.geometry.morphTargets ? mesh.geometry.morphTargets.length : 'none');
                    } else {
                        console.log('Mesh or morphTargetInfluences not available');
                    }
                }
            },
            'Test Direct Morph': () => {
                if (this.character && this.character.updateMorphs) {
                    console.log('Testing direct morph application...');
                    const testInfluences = {
                        morph_female: 50,
                        morph_muscle: 75,
                        morph_body_skinny: 25,
                        morph_aged: 0,
                        morph_Group1: 0
                    };
                    this.character.updateMorphs(testInfluences);
                    console.log('Direct morph test applied');
                }
            }
        };
        
        Object.keys(testControls).forEach(testName => {
            testFolder.add(testControls, testName).name(testName);
        });
        
        this.gui.open();
    }
    
    onMeasurementChange() {
        console.log('🔄 Measurement change triggered');
        this.calculateBMI();
        this.calculateMorphsFromMeasurements();
        this.updateMorphs();
        this.updateDisplay();
        console.log('✅ Measurement change completed');
        
        // Force a render update if possible
        if (window.renderer && window.scene && window.camera) {
            window.renderer.render(window.scene, window.camera);
        }
    }
    
    calculateBMI() {
        const heightInMeters = this.measurements.height / 100;
        this.calculatedValues.bmi = this.measurements.weight / (heightInMeters * heightInMeters);
        
        // Determine body type based on BMI
        if (this.calculatedValues.bmi < 18.5) {
            this.calculatedValues.bodyType = 'Underweight';
        } else if (this.calculatedValues.bmi < 25) {
            this.calculatedValues.bodyType = 'Normal';
        } else if (this.calculatedValues.bmi < 30) {
            this.calculatedValues.bodyType = 'Overweight';
        } else {
            this.calculatedValues.bodyType = 'Obese';
        }
    }
    
    updateDisplay() {
        if (this.bmiController && this.bmiController.updateDisplay) {
            this.bmiController.updateDisplay();
        }
        if (this.gui && this.gui.updateDisplay) {
            this.gui.updateDisplay();
        }
    }
    
    calculateMorphsFromMeasurements() {
        console.log('MeasurementGUI: Calculating morphs from measurements:', this.measurements);
        
        try {
            // Reset morphs
            Object.keys(this.morphInfluences).forEach(key => {
                this.morphInfluences[key] = 0;
            });
        
        // Muscle definition
        this.morphInfluences.morph_muscle = this.measurements.muscleDefinition;
        console.log('Muscle definition applied:', this.morphInfluences.morph_muscle);
        
        // Body fat (inverse of skinny)
        this.morphInfluences.morph_body_skinny = Math.max(0, 100 - this.measurements.bodyFat);
        console.log('Body fat/skinny applied:', this.morphInfluences.morph_body_skinny);
        
        // Age influence - more gradual
        if (this.measurements.age > 30) {
            const ageInfluence = Math.min(100, (this.measurements.age - 30) * 2);
            this.morphInfluences.morph_aged = ageInfluence;
            console.log('Age influence applied:', this.morphInfluences.morph_aged);
        }
        
        // Height influence (affects overall scale)
        if (this.character && this.character.root && this.character.root.scale) {
            const heightScale = this.measurements.height / 170; // 170cm as baseline
            const finalScale = 25 * heightScale;
            
            // Use the proper Three.js scaling method
            if (typeof this.character.root.scale.setScalar === 'function') {
                this.character.root.scale.setScalar(finalScale);
            } else {
                // Fallback for older Three.js versions
                this.character.root.scale.set(finalScale, finalScale, finalScale);
            }
            
            console.log('Height scale applied:', heightScale, 'final scale:', finalScale);
            console.log('Character root scale now:', this.character.root.scale.x, this.character.root.scale.y, this.character.root.scale.z);
        } else {
            console.warn('Height scaling failed - character or root not available');
            if (this.character) {
                console.warn('Character available:', !!this.character);
                console.warn('Root available:', !!this.character.root);
                if (this.character.root) {
                    console.warn('Scale available:', !!this.character.root.scale);
                }
            }
        }
        
        // Advanced body measurements influence
        const chestInfluence = (this.measurements.chest - 90) / 30; // normalized around 90cm
        const shoulderInfluence = (this.measurements.shoulders - 45) / 15; // normalized around 45cm
        const neckInfluence = (this.measurements.neck - 35) / 15; // normalized around 35cm
        
        console.log('Body measurement influences - Chest:', chestInfluence, 'Shoulders:', shoulderInfluence, 'Neck:', neckInfluence);
        
        // Chest size affects muscle definition and body fat
        if (chestInfluence > 0) {
            this.morphInfluences.morph_muscle += chestInfluence * 25;
        } else {
            this.morphInfluences.morph_body_skinny += Math.abs(chestInfluence) * 20;
        }
        
        // Shoulder width affects muscle definition
        if (shoulderInfluence > 0) {
            this.morphInfluences.morph_muscle += shoulderInfluence * 20;
        }
        
        // Neck size correlates with overall body mass
        if (neckInfluence > 0) {
            this.morphInfluences.morph_muscle += neckInfluence * 15;
        } else {
            this.morphInfluences.morph_body_skinny += Math.abs(neckInfluence) * 10;
        }
        
        // Weight influences body composition significantly
        const weightInfluence = (this.measurements.weight - 70) / 50; // normalized around 70kg
        console.log('Weight influence:', weightInfluence);
        
        if (weightInfluence > 0) {
            // Heavier weight reduces skinny morph
            this.morphInfluences.morph_body_skinny -= weightInfluence * 40;
            // And can add some muscle if not too heavy
            if (weightInfluence < 0.5) {
                this.morphInfluences.morph_muscle += weightInfluence * 20;
            }
        } else {
            // Lighter weight increases skinny morph
            this.morphInfluences.morph_body_skinny += Math.abs(weightInfluence) * 50;
        }
        
        // Ensure all values are within valid range
        Object.keys(this.morphInfluences).forEach(key => {
            this.morphInfluences[key] = Math.max(0, Math.min(100, this.morphInfluences[key]));
        });
        
        console.log('Final calculated morph influences:', this.morphInfluences);
        
        // Show which morphs have non-zero values
        Object.keys(this.morphInfluences).forEach(key => {
            if (this.morphInfluences[key] > 0) {
                console.log(`Active morph: ${key} = ${this.morphInfluences[key]}%`);
            }
        });
        
        } catch (error) {
            console.error('Error in calculateMorphsFromMeasurements:', error);
            console.error('Error stack:', error.stack);
        }
    }
    
    updateMorphs() {
        if (this.character && this.character.updateMorphs) {
            console.log('MeasurementGUI: Updating morphs with influences:', this.morphInfluences);
            this.character.updateMorphs(this.morphInfluences);
            console.log('MeasurementGUI: Morphs applied successfully');
        } else {
            console.warn('MeasurementGUI: Character or updateMorphs method not available');
            console.warn('Character available:', !!this.character);
            if (this.character) {
                console.warn('updateMorphs method available:', !!this.character.updateMorphs);
            }
        }
    }
    
    loadPreset(presetName) {
        switch (presetName) {
            case 'athletic_male':
                this.measurements = {
                    height: 180,
                    weight: 80,
                    chest: 105,
                    shoulders: 50,
                    neck: 40,
                    muscleDefinition: 80,
                    bodyFat: 15,
                    age: 28
                };
                break;
                
            case 'slim_female':
                this.measurements = {
                    height: 165,
                    weight: 55,
                    chest: 85,
                    shoulders: 38,
                    neck: 32,
                    gender: 1,
                    muscleDefinition: 30,
                    bodyFat: 20,
                    age: 25
                };
                break;
                
            case 'heavy_build':
                this.measurements = {
                    height: 175,
                    weight: 95,
                    chest: 110,
                    shoulders: 52,
                    neck: 42,
                    muscleDefinition: 40,
                    bodyFat: 75,
                    age: 45
                };
                break;
                
            case 'elderly':
                this.measurements = {
                    height: 168,
                    weight: 65,
                    chest: 88,
                    shoulders: 42,
                    neck: 36,
                    muscleDefinition: 20,
                    bodyFat: 60,
                    age: 70
                };
                break;
                
            default: // 'default'
                this.measurements = {
                    height: 170,
                    weight: 70,
                    chest: 90,
                    shoulders: 45,
                    neck: 35,
                    muscleDefinition: 50,
                    bodyFat: 50,
                    age: 25
                };
                break;
        }
        
        // Update all GUI controllers
        this.gui.updateDisplay();
        this.onMeasurementChange();
    }
    
    destroy() {
        if (this.gui) {
            this.gui.destroy();
            this.gui = null;
        }
    }
}

// Export for use in other files
window.MeasurementGUI = MeasurementGUI;
