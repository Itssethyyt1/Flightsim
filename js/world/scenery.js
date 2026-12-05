// Google Photorealistic 3D Tiles, falling back to Cesium World Terrain + satellite imagery.
/* global Cesium */
import { createNightShader } from './nightShader.js';
import { sunElevationDeg } from './sun.js';
import { smoothstep } from '../physics/mathUtils.js';
import { QUALITY } from '../config.js';

export const isTokenError = (error) => error?.statusCode === 401;

export async function loadScenery(viewer, { preferred, onStatus }) {
  const scenery = { mode: null, tileset: null, imagery: null, ready: false, quality: 'medium' };
  const { scene } = viewer;

  async function useTerrain(reason) {
    if (scenery.mode === 'terrain') return;
    if (scenery.tileset) {
      scene.primitives.remove(scenery.tileset);
      scenery.tileset = null;
    }
    scenery.mode = 'terrain';
    scenery.ready = false;
    onStatus(reason ? `${reason} Switching to satellite terrain…` : 'Loading satellite terrain…');
    const terrain = await Cesium.createWorldTerrainAsync();
    if (!scene.globe) scene.globe = new Cesium.Globe();
    // Lets the sky follow the sun. Cesium only shades the ground itself from far away.
    scene.globe.enableLighting = true;
    scene.globe.dynamicAtmosphereLightingFromSun = true;
    viewer.terrainProvider = terrain;
    const provider = await Cesium.createWorldImageryAsync();
    scenery.imagery = viewer.imageryLayers.addImageryProvider(provider);
    scene.globe.depthTestAgainstTerrain = true;
    scenery.ready = true;
    scenery.setQuality(scenery.quality);
    onStatus(reason ? `${reason} Using satellite terrain instead.` : 'Satellite terrain');
  }

  async function useGoogle() {
    const tileset = await Cesium.createGooglePhotorealistic3DTileset(
      { onlyUsingWithGoogleGeocoder: true },
      { showCreditsOnScreen: true, enableCollision: true });
    scene.primitives.add(tileset);
    tileset.customShader = createNightShader();
    scenery.tileset = tileset;
    scenery.mode = 'google';
    scenery.setQuality(scenery.quality);

    // The root can load while the tiles themselves are refused, so watch for that too.
    let loaded = 0, failed = 0;
    const giveUp = (why) => setTimeout(() => { // never remove the tileset from inside its own event
      if (loaded === 0 && scenery.tileset === tileset) useTerrain(why).catch((e) => onStatus(`Scenery failed: ${e.message}`));
    });
    // A hidden tab renders nothing, so wait until it is visible before judging.
    const timeout = () => (document.hidden ? setTimeout(timeout, 5000) : giveUp('3D tiles did not arrive.'));
    tileset.tileLoad.addEventListener(() => { loaded++; });
    tileset.tileFailed.addEventListener(() => { if (++failed >= 6) giveUp('3D tiles were refused.'); });
    tileset.initialTilesLoaded.addEventListener(() => { scenery.ready = true; });
    setTimeout(timeout, 30000);
    onStatus('Google Photorealistic 3D Tiles');
  }

  scenery.setQuality = (name) => {
    const q = QUALITY[name] ?? QUALITY.medium;
    scenery.quality = name;
    viewer.resolutionScale = q.resolution;
    if (scenery.tileset) {
      scenery.tileset.maximumScreenSpaceError = q.screenSpaceError;
      scenery.tileset.cacheBytes = q.cacheMB * 1024 * 1024;
      scenery.tileset.dynamicScreenSpaceError = true;
    }
    if (scene.globe) scene.globe.maximumScreenSpaceError = q.screenSpaceError / 10;
  };

  // The satellite fallback is dimmed as a whole, based on the sun at your position.
  scenery.updateLighting = (date, latDeg, lonDeg) => {
    if (scenery.imagery) {
      scenery.imagery.brightness = 0.08 + 0.92 * smoothstep(-6, 8, sunElevationDeg(date, latDeg, lonDeg));
    }
  };

  if (preferred === 'terrain') await useTerrain();
  else {
    try {
      await useGoogle();
    } catch (error) {
      console.warn('Google 3D Tiles unavailable', error);
      const code = error?.statusCode ? ` (error ${error.statusCode})` : '';
      // If the token itself is bad, this throws too and the caller asks for a new one.
      await useTerrain(`Google 3D Tiles are unavailable${code}.`);
    }
  }
  return scenery;
}
