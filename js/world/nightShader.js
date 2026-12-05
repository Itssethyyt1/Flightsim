// Google's tiles have daylight baked in, so darken them according to the real sun.
/* global Cesium */
export function createNightShader() {
  return new Cesium.CustomShader({
    lightingModel: Cesium.LightingModel.UNLIT,
    fragmentShaderText: `
      void fragmentMain(FragmentInput fsInput, inout czm_modelMaterial material) {
        float sunHeight = dot(normalize(fsInput.attributes.positionWC), czm_sunDirectionWC);
        float day = smoothstep(-0.10, 0.14, sunHeight);
        vec3 warm = mix(vec3(1.0, 0.80, 0.66), vec3(1.0), smoothstep(0.02, 0.28, sunHeight));
        material.diffuse *= mix(vec3(0.06, 0.08, 0.13), warm, day);
      }
    `,
  });
}
