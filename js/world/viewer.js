// Creates the Cesium viewer with sky, atmosphere and sun. Credits stay on screen.
/* global Cesium */
export function createViewer(container) {
  const viewer = new Cesium.Viewer(container, {
    // No globe under Google's tiles; the satellite fallback creates one if needed.
    globe: false,
    baseLayer: false,
    baseLayerPicker: false,
    geocoder: false, // Google tiles may only be paired with Google's geocoder, so none is used
    timeline: false,
    animation: false,
    homeButton: false,
    sceneModePicker: false,
    navigationHelpButton: false,
    fullscreenButton: false,
    infoBox: false,
    selectionIndicator: false,
    msaaSamples: 2,
  });
  const { scene } = viewer;
  scene.skyAtmosphere ??= new Cesium.SkyAtmosphere();
  scene.sun ??= new Cesium.Sun();
  scene.moon ??= new Cesium.Moon();
  scene.atmosphere.dynamicLighting = Cesium.DynamicAtmosphereLightingType.SUNLIGHT; // sky follows the sun
  scene.fog.enabled = true;
  // The chase camera drives the view and keeps itself above the ground.
  scene.screenSpaceCameraController.enableInputs = false;
  scene.screenSpaceCameraController.enableCollisionDetection = false;
  viewer.clock.multiplier = 1;
  viewer.clock.shouldAnimate = false;
  return viewer;
}

export function setClock(viewer, date) {
  viewer.clock.currentTime = Cesium.JulianDate.fromDate(date);
}

export const clockDate = (viewer) => Cesium.JulianDate.toDate(viewer.clock.currentTime);
