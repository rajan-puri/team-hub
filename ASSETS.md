# Team Pulse environment assets

The live office uses Three.js geometry, local GLB props and local PBR texture maps. Bundled models and textures load from the same origin as the app.

| Asset | Source and method | Licence |
| --- | --- | --- |
| Curved light strip and floor fallback | Original Three.js spline and 1024 × 1024 Canvas texture in `src/scene/Floor.tsx`. | Original project work |
| Woven fabric, marble and oak fallback | Seeded 1024 × 1024 Canvas 2D maps in `src/scene/Surfaces.tsx`. | Original project work |
| Skyline and trees | A 2048 × 1024 Canvas 2D illustration with layered buildings and greenery, in `Surfaces.tsx`. | Original project work |
| Brand wordmark and monitor and cabin marks | Canvas 2D and scene geometry in `Office.tsx` and `Surfaces.tsx`, based on the supplied Savvy Signature branding. | Existing Savvy Signature branding; no change to its rights |
| Coffee sign, light fixtures, cabins, desks, chairs, pantry, mugs, planters, trailing foliage and cans | Original rounded Three.js primitives. Books, slats, keyboard keys and foliage use instancing where practical. The cans are generic. | Original project work |
| Lighting and camera | Procedural environment lighting, contact shading and optional reflection, bloom and depth-of-field passes from the installed Three.js and Drei packages. | Original scene work; dependency licences apply to their code |

## Pipeline and fallbacks

| Web asset | Source and processing | Licence |
| --- | --- | --- |
| `teal-sectional.glb` | Original chaise sectional modelled in Blender 4.5.17, with separate upholstered cushions, piped seams, feet and woven-material sheen. Exported with Draco. | Original project work |
| `potted_plant_01.glb`, `potted_plant_04.glb` | [Potted Plant 01](https://polyhaven.com/a/potted_plant_01) and [Potted Plant 04](https://polyhaven.com/a/potted_plant_04), from Poly Haven. Imported and Draco-exported in Blender 4.5.17. Plant 01's larger meshes were decimated for the browser. | CC0 |
| `coffee_table_round_01.glb` | [Coffee Table Round 01](https://polyhaven.com/a/coffee_table_round_01), from Poly Haven. Imported and Draco-exported in Blender 4.5.17. | CC0 |
| `concrete-*.webp`, `oak-*.webp` | [Concrete Floor 02](https://polyhaven.com/a/concrete_floor_02) and [Wood Table 001](https://polyhaven.com/a/wood_table_001), from Poly Haven. Converted their 1K colour, normal and roughness maps to WebP and softened the concrete colour contrast. | CC0 |
| `arjun-avatar.glb` | User-supplied Mixamo-rigged avatar (`~/Desktop/avatar/model.glb`). Finished in Blender 4.5.17: A-pose rest, Smile, Concern and Blink morphs mixed from its ARKit shapes, finger-curl tap morphs, palm calibration and Draco. The viewer scales the body to 1.8288 m. [Avatar export script](artwork/3d/export-avatar.py). | User-supplied asset. No separate licence asserted. |
| `espresso-machine.glb`, `glass-cooler.glb`, `studio-monitor.glb`, `studio-desk.glb`, `lead-desk.glb` | Original Blender 4.5.17 meshes with bevelled edges, physically based materials and Draco compression. Static parts are batched by material. [Fixture export script](artwork/3d/export-fixtures.py). | Original project work |
| `lead-monitor-arm.glb`, `macbook-pro.glb`, `over-ear-headphones.glb` | Original Blender 4.5.17 models for the articulated monitor mount, MacBook Pro and head-mounted headphones. Exported with Draco. [Fixture export script](artwork/3d/export-fixtures.py). | Original models. Apple and MacBook Pro branding remains the property of its owner. |
| Local Draco decoder | Decoder binaries shipped with the installed Three.js package, with the [Draco licence](public/assets/decoders/draco/LICENSE). | Apache 2.0 |

The [Blender export script](artwork/3d/export-office.py) rebuilds the props from the original Poly Haven glTF downloads and its authored sofa. Rounded meshes and generated material maps provide local fallbacks if the GLB props or PBR textures fail to load.

High uses native stage resolution, scales up to a 2× backing buffer on high-density displays and adds floor reflections, restrained bloom and directional shadows. Medium renders at native stage resolution with lighter lighting settings. Low reduces render resolution. TV-safe further reduces pixel density and limits scene drawing to about 30 frames a second. The visible renderer reports its frame rate in three-second windows when `?metrics=1` is present.

## PhotoCraft artwork exports

The exports in [public/assets/textures/photocraft](public/assets/textures/photocraft) are asset proofs for the reference-led scene. They total 2,053,099 bytes. The current dashboard does not load them.

| Asset | Source and method | Rights provenance |
| --- | --- | --- |
| `office.webp` | Supplied empty-office Gemini render (`Gemini_Generated_Image_bgabfzbgabfzbgab.png`). Cropped and resampled to 1920 × 1080 in PhotoCraft 0.23.1 and exported as WebP. | User-supplied artwork. No additional licence asserted. |
| `{arjun,meera,kabir,ananya,rohan,dev}-standing.png` | Supplied Gemini character sheet (`Gemini_Generated_Image_3i384f3i384f3i38.png`). Each member was cropped, masked, reduced to 768 pixels high and colour-corrected for green spill in PhotoCraft 0.23.1. | User-supplied artwork. No additional licence asserted. |
| `{arjun,meera}-working.png` | Existing green-screen sources in `artwork/`. PhotoCraft 0.23.1 cropped and masked the character, chair and desk contact area, then keyed and reduced residual green. | Derived from user-supplied artwork. No additional licence asserted. |

The office plate and cut-outs remain visual references.
