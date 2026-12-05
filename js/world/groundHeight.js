// Height of the loaded scenery under the aircraft, sampled a few times a second.
/* global Cesium */
export function createGroundSampler(viewer, scenery, excluded) {
  let height = null;
  let wait = 0;
  let age = 0;
  const carto = new Cesium.Cartographic();

  return {
    get height() { return height; },
    reset(initial = null) { height = initial; wait = 0.5; },
    // Call after the scene has rendered.
    update(pose, dt) {
      age += dt;
      wait -= dt;
      if (wait > 0) return;
      // Very coarse early tiles can report wildly wrong heights, so let them refine first.
      if (scenery.mode === 'google' && !scenery.ready && age < 20) return;
      // Sampling costs frame time, so do it often only when close to the ground.
      const above = height === null ? 0 : pose.height - height;
      wait = above < 150 ? 0.1 : above < 700 ? 0.25 : 0.5;
      carto.longitude = pose.lon;
      carto.latitude = pose.lat;
      carto.height = 0;
      const { scene } = viewer;
      let sample;
      if (scenery.mode === 'google') {
        if (scene.sampleHeightSupported) sample = scene.sampleHeight(carto, excluded());
      } else {
        sample = scene.globe?.getHeight(carto); // the globe may still be loading
      }
      if (Number.isFinite(sample)) height = sample;
    },
  };
}
