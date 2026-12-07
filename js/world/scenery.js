// Global token-free topographic map imagery. Elevation is currently an ellipsoid;
// terrain elevation and detailed 3D buildings are separate future data layers.
/* global Cesium */
import { sunElevationDeg } from './sun.js';
import { smoothstep } from '../physics/mathUtils.js';
import { QUALITY } from '../config.js';

export async function loadScenery(viewer, { onStatus = () => {} } = {}) {
  const scenery = { mode: 'topographic', imagery: null, ready: false, quality: 'medium' };
  const { scene } = viewer;
  onStatus('Loading global topographic map…');

  const provider = new Cesium.UrlTemplateImageryProvider({
    url: 'https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png',
    subdomains: ['a', 'b', 'c'],
    minimumLevel: 0,
    maximumLevel: 17,
    credit: new Cesium.Credit(
      'Map data: © OpenStreetMap contributors · Map style: OpenTopoMap (CC-BY-SA)',
      true
    ),
    tilingScheme: new Cesium.WebMercatorTilingScheme(),
  });
  scenery.imagery = viewer.imageryLayers.addImageryProvider(provider);
  scenery.imagery.alpha = 1;
  scenery.setQuality = (name) => {
    const q = QUALITY[name] ?? QUALITY.medium;
    scenery.quality = name;
    viewer.resolutionScale = q.resolution;
    scene.globe.maximumScreenSpaceError = q.screenSpaceError / 10;
  };
  scenery.updateLighting = (date, latDeg, lonDeg) => {
    if (scenery.imagery) {
      scenery.imagery.brightness = 0.35 + 0.65 * smoothstep(-6, 8, sunElevationDeg(date, latDeg, lonDeg));
    }
  };
  scenery.setQuality('medium');
  scenery.ready = true;
  onStatus('Global topographic map loaded · no access token required');
  return scenery;
}
