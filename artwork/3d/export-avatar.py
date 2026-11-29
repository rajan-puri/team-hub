"""Turn the supplied Mixamo-rigged avatar into Arjun's browser GLB.

Usage: Blender -b -P export-avatar.py -- SOURCE.glb DESTINATION.glb
Lowers the T-pose arms to an A-pose rest, adds the Smile, Concern, Blink and fingertip
morphs that `src/scene/Arjun.tsx` drives, stores palm calibration and exports with Draco.
"""
import math
import sys
from pathlib import Path

import bpy
from mathutils import Matrix, Vector

source, destination = map(Path, sys.argv[sys.argv.index("--") + 1:])
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=str(source))
for obj in list(bpy.context.scene.objects):
    if obj.type == "MESH" and obj.parent is None:  # stray helper sphere in the source file
        bpy.data.objects.remove(obj)

rig = next(obj for obj in bpy.context.scene.objects if obj.type == "ARMATURE")
meshes = [obj for obj in bpy.context.scene.objects if obj.type == "MESH"]
bpy.context.view_layer.objects.active = rig
to_rig = rig.matrix_world.inverted()


def bone(name):
    return rig.pose.bones["mixamorig:" + name]


def world(point):
    return rig.matrix_world @ point


def turn(pose_bone, axis, angle):
    """Rotate a pose bone about a world axis through its head."""
    head = pose_bone.head.copy()
    local_axis = (to_rig.to_3x3() @ axis).normalized()
    pose_bone.matrix = (Matrix.Translation(head) @ Matrix.Rotation(angle, 4, local_axis)
                        @ Matrix.Translation(-head) @ pose_bone.matrix)
    bpy.context.view_layer.update()


def apply_rest():
    for obj in meshes:
        modifier = next(m for m in obj.modifiers if m.type == "ARMATURE")
        if obj.data.shape_keys:
            continue  # face meshes carry no arm weights, so the new rest leaves them unchanged
        with bpy.context.temp_override(object=obj, active_object=obj):
            bpy.ops.object.modifier_apply(modifier=modifier.name)
        obj.modifiers.new("Armature", "ARMATURE").object = rig
    with bpy.context.temp_override(object=rig, active_object=rig, selected_objects=[rig]):
        bpy.ops.object.mode_set(mode="POSE")
        bpy.ops.pose.armature_apply(selected=False)
        bpy.ops.object.mode_set(mode="OBJECT")


# T-pose to a 45 degree A-pose, the rest pose the scene's arm offsets were tuned for.
for side in ("Left", "Right"):
    arm = bone(side + "Arm")
    turn(arm, Vector((0, 1, 0)), math.copysign(math.radians(45), world(arm.head).x))
apply_rest()

# Face morphs built from the avatar's ARKit shapes.
recipes = {
    "Smile": {"mouthSmileLeft": .85, "mouthSmileRight": .85, "cheekSquintLeft": .35, "cheekSquintRight": .35},
    "Concern": {"browInnerUp": .9, "mouthFrownLeft": .45, "mouthFrownRight": .45, "browDownLeft": .2, "browDownRight": .2},
    "Blink": {"eyeBlinkLeft": 1, "eyeBlinkRight": 1},
}
for obj in meshes:
    keys = obj.data.shape_keys
    if not keys:
        continue
    blocks = keys.key_blocks
    for name, mix in recipes.items():
        if not any(source_key in blocks for source_key in mix):
            continue
        for block in blocks:
            block.value = 0
        for source_key, value in mix.items():
            if source_key in blocks:
                blocks[source_key].value = value
        obj.shape_key_add(name=name, from_mix=True)
    for block in blocks:
        block.value = 0
    # Drop the ~50 unused ARKit shapes: three.js loops over every morph target per vertex, per avatar.
    for block in [b for b in blocks if b.name not in ("Basis", *recipes)]:
        obj.shape_key_remove(block)

# Teeth are never visible at office distance; the outfit is dense for its screen size.
for obj in [o for o in meshes if o.name.startswith("AvatarTeeth")]:
    meshes.remove(obj)
    bpy.data.objects.remove(obj)
for obj in [o for o in meshes if o.name.startswith("outfit_")]:
    decimate = obj.modifiers.new("Decimate", "DECIMATE")
    decimate.ratio = .45
    with bpy.context.temp_override(object=obj, active_object=obj):
        bpy.ops.object.modifier_move_to_index(modifier=decimate.name, index=0)
        bpy.ops.object.modifier_apply(modifier=decimate.name)

# Palm frames (glTF axes) for the typing pose, and two fingertip tap morphs per hand.
body = next(obj for obj in meshes if any(g.name == "mixamorig:LeftHandIndex2" for g in obj.vertex_groups)
            and any(v.groups for v in obj.data.vertices) and "Body" in obj.name)
if not body.data.shape_keys:
    body.shape_key_add(name="Basis")
for side in ("Left", "Right"):
    wrist = world(bone(side + "Hand").head)
    tip = world(bone(side + "HandMiddle4").head)
    forward = tip - wrist
    across = world(bone(side + "HandIndex1").head) - world(bone(side + "HandPinky1").head)
    palm = forward.cross(across).normalized()
    if palm.z > 0:
        palm.negate()  # palms face down and inwards in the A-pose
    back = -palm
    rig[f"{side.lower()}_forward"] = [forward.x, forward.z, -forward.y]
    rig[f"{side.lower()}_back"] = [back.x, back.z, -back.y]
    hinge = across.normalized()
    for index, fingers in enumerate((("Index", "Middle"), ("Ring", "Pinky")), start=1):
        for finger in fingers:
            for joint, angle in ((1, .35), (2, .5), (3, .35)):
                pose_bone = bone(f"{side}Hand{finger}{joint}")
                before = world(bone(f"{side}Hand{finger}4").head)
                turn(pose_bone, hinge, angle)
                if (world(bone(f"{side}Hand{finger}4").head) - before).dot(palm) < 0:
                    turn(pose_bone, hinge, -2 * angle)  # curl towards the palm whichever way the bone rolls
        modifier = next(m for m in body.modifiers if m.type == "ARMATURE")
        with bpy.context.temp_override(object=body, active_object=body):
            bpy.ops.object.modifier_apply_as_shapekey(keep_modifier=True, modifier=modifier.name)
        body.data.shape_keys.key_blocks[-1].name = f"{side}Tap{index}"
        for pose_bone in rig.pose.bones:
            pose_bone.matrix_basis = Matrix.Identity(4)
        bpy.context.view_layer.update()

for image in bpy.data.images:
    if max(image.size) > 1024 and min(image.size) > 0:
        ratio = 1024 / max(image.size)
        image.scale(*(round(n * ratio) for n in image.size))

bpy.ops.export_scene.gltf(
    filepath=str(destination), export_format="GLB", export_image_format="JPEG",
    export_jpeg_quality=85, export_draco_mesh_compression_enable=True,
    export_draco_mesh_compression_level=6, export_morph_normal=False, export_animations=False, export_extras=True,
)
