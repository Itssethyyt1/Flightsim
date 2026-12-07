import test from 'node:test';
import assert from 'node:assert/strict';
import { createViewer } from '../js/world/viewer.js';

test('Cesium viewer uses the default Globe object rather than a boolean', () => {
  const original = globalThis.Cesium;
  let options;
  class EllipsoidTerrainProvider {}
  class Viewer {
    constructor(_container, suppliedOptions) {
      options = suppliedOptions;
      this.scene = {
        skyAtmosphere: {}, sun: {}, moon: {}, atmosphere: {}, fog: {}, globe: {},
        screenSpaceCameraController: {},
      };
      this.clock = {};
    }
  }
  globalThis.Cesium = {
    Viewer, EllipsoidTerrainProvider,
    DynamicAtmosphereLightingType: { SUNLIGHT: 1 },
  };
  try {
    const viewer = createViewer('test-container');
    assert.equal(Object.hasOwn(options, 'globe'), false);
    assert.ok(options.terrainProvider instanceof EllipsoidTerrainProvider);
    assert.equal(viewer.scene.globe.enableLighting, true);
    assert.equal(viewer.scene.screenSpaceCameraController.enableInputs, false);
  } finally {
    globalThis.Cesium = original;
  }
});
