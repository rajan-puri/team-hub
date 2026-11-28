# Team Pulse environment comparison

## Arjun character and laptop workstation

[Chrome screenshot at 1920 × 1080](arjun-and-macbook.webp)

Arjun’s replacement rig is six feet tall when standing. His mesh uses adult proportions, a clean-shaven face, swept dark hair, a pink and white striped shirt, faded grey jeans and white trainers. The fitted over-ear headphones are parented to his head bone. The closer camera frames his seated posture with an open MacBook Pro and a larger monitor on a desk-mounted articulated arm.

The rig was generated from a description of the supplied visual reference and finished in Blender. Chrome showed Arjun walking to the coffee station and meeting area, returning to the laptop, going offline and showing the Completed, Overdue and Help reactions. The face and clothing details differ from the supplied illustration.

## Pantry and workstation fixtures

[Chrome capture at 1920 × 1080](pantry-and-workstation.webp)

The pantry has a stainless espresso machine with an open brew chamber and grate, a lit drinks cooler with glass and inset shelving, a marble backsplash and a built-in seat by the slat wall. The workstation tops use thinner laminate with an oak edge and steel legs. Screens have slimmer housings, recessed vents and separate stands. The white desk planters reuse the detailed potted foliage mesh.

Chrome loaded all five new fixture GLBs. The camera, Arjun’s rig, navigation footprints and interactive anchors follow the previous pass. Medium reported 22 fps in the headless Chrome sample.

## Typing and workspace pass

[Chrome capture at 1920 × 1080](typing-and-workstations.webp)

Arjun is larger in the foreground view. The keyboard pose holds both wrists above the keys with palms facing down. Four Blender morph targets alternate flexion across the fingertips, with a faster cadence for the overdue action. The three desks behind him sit closer together. The pantry has a lit backsplash, a tray for cups, and a clear floor in front of the coffee machine and fridge.

## Foreground and sharpness pass

[High preset in Chrome at 1920 × 1080](foreground-high.webp)

Arjun’s workstation is 3.03 room units nearer the entrance, with a wider desktop and an offset monitor that leaves his face clear. The lower camera keeps both cabins in frame and makes the desk and lounge read as foreground elements. The lounge is fully visible and the meeting table is behind the workstation rows. The room has a second teal sofa below the brand wall, denser trailing foliage, and a more layered skyline.

High now renders without depth-of-field blur or the screen-space smoothing pass. Chrome reported a 1920 × 1080 backing buffer at 1× and 3840 × 2160 at 2×. The 1× headless High sample showed 28 fps. Television performance remains unverified.

Chrome showed Arjun reaching the pantry and meeting table, returning to work, going offline, celebrating, switching to the overdue animation and raising his hand. The browser-loaded navigation check reached all 42 expected member and status combinations after the furniture moves.

Compared with the supplied illustration, Arjun is now a foreground subject. The live scene still has a wider aisle, simpler glass reflections, foliage and cabinetry, and one character. The reference has more detailed facial and fabric shading and denser lighting around the cabins and workstations.

## First live 3D pilot

[Chrome capture at 1920 × 1080](3d-pilot.webp)

The new composition opens the view of both glass cabins and turns the working desks towards the camera. The sectional, marble table and several plants are 3D models. Concrete and wooden surfaces use 1K PBR maps. Arjun sits at the near workstation with a textured, skinned model. His skeleton drives arm and leg poses, a keyboard reach, sitting, walking and help gestures. The face has Smile, Concern and Blink morph targets.

Chrome loaded the local GLBs and displayed the working, break, meeting, offline, completed, overdue and help states for Arjun. The browser-loaded movement engine also reached the expected state for each of the six members across all seven status or reaction choices. Only Arjun appears as a character in this pilot. The team data still includes all six.

The Medium preset read 30 fps in the separate headless Chrome session on this Mac. The 60 fps target and television performance still need verification. The bundled live models, new surface maps and decoder total 9.69 MB.

Compared with the supplied illustration, the live room still has more visible ceiling and aisle, a simpler skyline and less detailed glass, foliage and workstation joinery. The coffee station, meeting table and seats follow the interactive room layout. Arjun follows the wardrobe and face direction from the brief, with a distinct face and a smaller on-screen presence than the illustration.

## Previous environment comparisons

These 1920 × 1080 exports crop the 16:9 dashboard from Chrome captures. The comparison uses the previously supplied empty office artwork for the room, and the earlier populated dashboard mock-up for the overlays. The image is a design reference and is stored outside the runtime assets.

| Checkpoint | Reference | What still differed at this stage |
| --- | --- | --- |
| [Framing and materials](framing.webp) | [Office reference](reference-office.webp) | The ceiling was flat, the cabin shelves and desks were sparse, the skyline was blocky, and the floor edge showed behind the cards. |
| [Furnished office](furnished.webp) | [Office reference](reference-office.webp) | The room gained books, fabric, marble, pantry props, planters and a blue skyline. The rings still read as thin bars at this camera angle, and the floor edge still showed. |
| [Final High preset](final.webp) | [Office reference](reference-office.webp) | The visible floor now continues behind the four cards, the rings read as circles, and the windows and pantry have distinct cool and warm light. Remaining differences are listed below. |

## Differences in the previous environment pass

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
