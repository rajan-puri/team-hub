# Team Pulse environment assets

The running dashboard generates its environment meshes and maps from repository source. It currently requests no external model, texture, SVG, HDRI or font files. The application source and GPU textures still have a cost.

| Asset | Source and method | Licence |
| --- | --- | --- |
| Concrete and curved light strip | Original Canvas 2D texture and Three.js spline in `src/scene/Floor.tsx`. Concrete texture is 1024 × 1024. | Original project work |
| Oak, woven fabric and marble | Seeded 1024 × 1024 Canvas 2D maps in `src/scene/Surfaces.tsx`. | Original project work |
| Skyline and trees | A 2048 × 1024 Canvas 2D illustration with layered buildings and greenery, in `Surfaces.tsx`. | Original project work |
| Brand wordmark and monitor and cabin marks | Canvas 2D and scene geometry in `Office.tsx` and `Surfaces.tsx`, based on the supplied Savvy Signature branding. | Existing Savvy Signature branding; no change to its rights |
| Coffee sign, light fixtures, cabins, desks, chairs, sofa, table, pantry, mugs, plants and cans | Original rounded Three.js primitives. Books, slats, keyboard keys and foliage use instancing where practical. The cans are generic. | Original project work |
| Lighting and camera | Procedural environment lighting, contact shading and optional reflection, bloom and depth-of-field passes from the installed Three.js and Drei packages. | Original scene work; dependency licences apply to their code |

## Pipeline and fallbacks

The current live scene uses generated material maps, rounded scene geometry, Canvas lettering and a mesh-based neon sign.

High enables a blurred floor reflection, bloom and mild depth of field. Medium and Low keep the same layout and use the standard concrete material and local lighting. TV-safe further reduces pixel density and limits scene drawing to about 30 frames a second. The visible renderer reports its frame rate in three-second windows when `?metrics=1` is present.

## PhotoCraft artwork exports

The exports in [public/assets/textures/photocraft](public/assets/textures/photocraft) are asset proofs for the reference-led scene. They total 2,053,099 bytes. The current dashboard does not load them.

| Asset | Source and method | Rights provenance |
| --- | --- | --- |
| `office.webp` | Supplied empty-office Gemini render (`Gemini_Generated_Image_bgabfzbgabfzbgab.png`). Cropped and resampled to 1920 × 1080 in PhotoCraft 0.23.1 and exported as WebP. | User-supplied artwork. No additional licence asserted. |
| `{arjun,meera,kabir,ananya,rohan,dev}-standing.png` | Supplied Gemini character sheet (`Gemini_Generated_Image_3i384f3i384f3i38.png`). Each member was cropped, masked, reduced to 768 pixels high and colour-corrected for green spill in PhotoCraft 0.23.1. | User-supplied artwork. No additional licence asserted. |
| `{arjun,meera}-working.png` | Existing green-screen sources in `artwork/`. PhotoCraft 0.23.1 cropped and masked the character, chair and desk contact area, then keyed and reduced residual green. | Derived from user-supplied artwork. No additional licence asserted. |

The office plate retains the source's fixed viewpoint and generator mark. The cut-outs are single poses. A live composite needs matching poses, aligned desk occlusion and routes registered to the new camera before it can replace the current scene.
