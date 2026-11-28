# Team Pulse environment assets

All environment meshes and maps are generated at runtime from repository source. The revised environment downloads no model, texture, SVG, HDRI or font files. Procedural assets add **0 bytes of external asset payload**. The application source and GPU textures still have a cost.

| Asset | Source and method | Licence |
| --- | --- | --- |
| Concrete and curved light strip | Original Canvas 2D texture and Three.js spline in `src/scene/Floor.tsx`. Concrete texture is 1024 × 1024. | Original project work |
| Oak, woven fabric and marble | Seeded 1024 × 1024 Canvas 2D maps in `src/scene/Surfaces.tsx`. | Original project work |
| Skyline and trees | A 2048 × 1024 Canvas 2D illustration with layered buildings and greenery, in `Surfaces.tsx`. | Original project work |
| Brand wordmark and monitor and cabin marks | Canvas 2D and scene geometry in `Office.tsx` and `Surfaces.tsx`, based on the supplied Savvy Signature branding. | Existing Savvy Signature branding; no change to its rights |
| Coffee sign, light fixtures, cabins, desks, chairs, sofa, table, pantry, mugs, plants and cans | Original rounded Three.js primitives. Books, slats, keyboard keys and foliage use instancing where practical. The cans are generic. | Original project work |
| Lighting and camera | Procedural environment lighting, contact shading and optional reflection, bloom and depth-of-field passes from the installed Three.js and Drei packages. | Original scene work; dependency licences apply to their code |

## Pipeline and fallbacks

MaterialCraft exports were replaced by generated material maps. SolidCraft meshes were replaced by rounded scene geometry. VectorCraft exports were replaced by Canvas lettering and a scene-geometry neon sign. PhotoCraft and TextureCraft were unnecessary because the skyline and surfaces are generated in code. No export from an ArtCraft app or third-party model pack was used, so no export-format or model-licence check was needed.

High enables a blurred floor reflection, bloom and mild depth of field. Medium and Low keep the same layout and use the standard concrete material and local lighting. TV-safe further reduces pixel density and limits scene drawing to about 30 frames a second. The visible renderer reports its frame rate in three-second windows when `?metrics=1` is present.
