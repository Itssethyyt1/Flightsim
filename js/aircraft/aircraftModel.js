// Loads the aircraft .glb file and moves it each frame.
/* global Cesium */
import { modelMatrixElements } from './modelMatrix.js';

export async function loadAircraftModel(viewer, aircraft) {
  const settings = aircraft.model;
  const model = await Cesium.Model.fromGltfAsync({ url: settings.url });
  viewer.scene.primitives.add(model);
  if (settings.credit) viewer.creditDisplay.addStaticCredit(new Cesium.Credit(settings.credit, true));

  let propeller = null;
  model.readyEvent.addEventListener(() => {
    try { propeller = model.getNode(settings.propellerNode) || null; } catch { propeller = null; }
  });
  let spin = 0;

  return {
    primitive: model,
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
