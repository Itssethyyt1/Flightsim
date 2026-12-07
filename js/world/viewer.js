// Creates the Cesium globe without requiring a Cesium ion account or token.
/* global Cesium */
export function createViewer(container) {
  const viewer = new Cesium.Viewer(container, {
    globe: true,
    baseLayer: false,
    terrainProvider: new Cesium.EllipsoidTerrainProvider(),
    baseLayerPicker: false,
    geocoder: false,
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
  scene.atmosphere.dynamicLighting = Cesium.DynamicAtmosphereLightingType.SUNLIGHT;
  scene.fog.enabled = true;
  scene.globe.enableLighting = true;
  scene.globe.dynamicAtmosphereLightingFromSun = true;
  scene.globe.depthTestAgainstTerrain = true;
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
