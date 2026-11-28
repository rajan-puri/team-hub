# Team Pulse environment comparison

These 1920 × 1080 exports crop the 16:9 dashboard from Chrome captures. The comparison uses the previously supplied empty office artwork for the room, and the earlier populated dashboard mock-up for the overlays. The image is a design reference and is stored outside the runtime assets.

| Checkpoint | Reference | What still differed at this stage |
| --- | --- | --- |
| [Framing and materials](framing.webp) | [Office reference](reference-office.webp) | The ceiling was flat, the cabin shelves and desks were sparse, the skyline was blocky, and the floor edge showed behind the cards. |
| [Furnished office](furnished.webp) | [Office reference](reference-office.webp) | The room gained books, fabric, marble, pantry props, planters and a blue skyline. The rings still read as thin bars at this camera angle, and the floor edge still showed. |
| [Final High preset](final.webp) | [Office reference](reference-office.webp) | The visible floor now continues behind the four cards, the rings read as circles, and the windows and pantry have distinct cool and warm light. Remaining differences are listed below. |

## Final differences

- The scene uses a wider, more frontal view. The sofa shows more of its back, the coffee table is partly obscured, and the six-seat meeting table remains visible in the open space between the lounge and the cabins.
- The cabins have fewer shelves and simpler books and trim. Glass has restrained reflections and tint. It does not reproduce the graded reflections and detail of the reference.
- The ceiling uses exposed round ductwork, repeat beams and three rings. Their suspension and placement differ from the reference.
- The skyline and trees are a procedural illustration. The trees, building façades, foliage and materials have less variety and fine detail than the reference.
- Furniture and props have fewer details. The teal sofa keeps its existing footprint rather than extending into the walkway, and the window light is a soft wash rather than distinct projected shadows.
- High uses a blurred floor reflection, bloom and mild depth of field. Local contact shading approximates ambient occlusion. The lighting uses a procedural studio environment instead of a photographic HDRI or baked global illumination.
- The same characters, poses, desk directions and dashboard data remain in use. The member controls and quality selector add a strip between the scene and cards that is absent from the mock-up.

## Performance

Chrome on the current Mac reported the following short samples while displaying the fixed 1920 × 1080 stage. Presets use different internal rendering resolutions.

| Quality | Observed FPS |
| --- | ---: |
| Low | 117 |
| Medium | 116–118 |
| High | 58–60 |
| TV-safe | 30 |

The High preset reached 60 fps during sampling. Medium stayed above 60 in these samples. The TV-safe result is from the Mac with the 30 fps cap enabled. Actual TV and long-running performance remain unverified.

The environment uses 0 bytes of separately downloaded model or texture files. The four comparison images total 902,680 bytes and are outside the runtime asset directories. The runtime-generated textures and JavaScript still consume resources. See the [asset register](../../ASSETS.md) for provenance and fallbacks.

The named anchors, navigation footprints, character code, behaviour director and data hook were unchanged. The browser review showed the default Working, Break, Meeting and Offline states. The full status matrix was not rerun because the anchors and routes did not change.
