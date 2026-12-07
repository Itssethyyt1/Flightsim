# 3D models

`c172-standin.glb` is a simple placeholder made by `tools/make-standin-glb.mjs`.
It is generated from code in this project, so there is no third-party licence attached to it.

## Free Cessna 172 models (licence checked 5 December 2026)

| Model | Author | Licence | Notes |
|---|---|---|---|
| [free cessna 172 replica low poly basic model](https://sketchfab.com/3d-models/free-cessna-172-replica-low-poly-basic-model-aa0f72aead044664a0555f047cb36262) | quadzii | CC BY 4.0 | About 1k triangles. Light on frame rate. |
| [FREE Cessna 172SP](https://sketchfab.com/3d-models/free-cessna-172sp-c9cadc2f026946da8cf9715a683739e9) | NLM (NLM-Group) | CC BY 4.0 | About 188k triangles, with cockpit interior. |

I have read the listings, not downloaded or flown these models.

**CC BY 4.0** lets you use and change the model, including commercially, as long as you credit the
author, link the licence and say if you changed it. Check the page again when you download.

## Other places to look

- Sketchfab: filter by "Downloadable", then read each model's licence. CC0 and CC BY are the easy ones.
  Avoid "NC" (non-commercial) if you might ever sell it, "ND" (no changes), and "Editorial" licences.

Boeing 737 and F-16 suggestions come with stage 5, when those aircraft are added.

## Using a downloaded model

1. Download it in **glb** format and save it here, for example `models/c172.glb`.
2. In `js/aircraft/cessna172.js`, edit the `model` section:
   - `url`: `'models/c172.glb'`
   - `scale`: until the wingspan is about 11 m
   - `headingOffsetDeg`: 90, 180 or -90 if it faces the wrong way
   - `offset`: `[forward, left, up]` in metres to centre it
   - `propellerNode`: the propeller's node name if it has one. Its spin axis may differ;
     set it to `''` if it spins oddly.
   - `credit`: for example `'Cessna model by NLM-Group, CC BY 4.0'` (shown with the map credits)
3. Reload the page.


## Additional airliner visual models

The in-simulator **Aircraft model** selector can load logo-free A320, B737, A350, A380 and B787
models from the open-source [amvlab aircraft-models project](https://github.com/amvlab/aircraft-models).
Those assets are licensed CC BY 4.0; credit is displayed in the Cesium credits. They are loaded
from the upstream repository, so an internet connection is required.

**Important:** this is currently a visual-model selector only. The flight physics, take-off and
landing behaviour still use the Cessna 172S model. Do not treat the airliner option as a completed
airliner simulation; jet engines, airliner handling, cockpit systems and correct runway operations
are separate development stages.
