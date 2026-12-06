// Loads the aircraft .glb file and moves it each frame.
/* global Cesium */
import { modelMatrixElements } from './modelMatrix.js';
import { loadWithFallback } from './modelFallback.js';
import { STANDIN_GLB } from './standinData.js';

// Used if the aircraft's own file fails: the same stand-in, carried inside the code.
const BUILT_IN = {
  url: STANDIN_GLB, scale: 1, headingOffsetDeg: 0, offset: [0, 0, 0],
  propellerNode: 'propeller', credit: '',
};

export async function loadAircraftModel(viewer, aircraft) {
  const { model, settings, problems } = await loadWithFallback(
    [aircraft.model, BUILT_IN], (url) => Cesium.Model.fromGltfAsync({ url }));

  if (!model) {
    return { primitive: null, update() {}, notice: `The plane could not be drawn (${problems.join('; ')}).` };
  }
  viewer.scene.primitives.add(model);
  if (settings.credit) viewer.creditDisplay.addStaticCredit(new Cesium.Credit(settings.credit, true));

  let propeller = null;
  model.readyEvent.addEventListener(() => {
    try { propeller = model.getNode(settings.propellerNode) || null; } catch { propeller = null; }
  });
  let spin = 0;

  return {
    primitive: model,
    notice: problems.length ? `Plane file did not load (${problems[0]}), so the built-in copy is shown.` : '',
    update(pose, rps, dt) {
      model.modelMatrix = new Cesium.Matrix4(...modelMatrixElements(pose, settings));
      if (propeller) {
        // Shown at a fraction of true speed so it does not appear to stand still.
        spin = (spin + rps * dt * 0.8) % (2 * Math.PI);
        propeller.matrix = Cesium.Matrix4.multiplyByMatrix3(
          propeller.originalMatrix, Cesium.Matrix3.fromRotationZ(spin), new Cesium.Matrix4());
      }
    },
  };
}
