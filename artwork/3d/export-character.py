"""Add facial and fingertip targets to the skinned Arjun model and export a browser-ready GLB."""
import math
import sys
from pathlib import Path

import bpy
import numpy as np
from mathutils import Matrix, Vector

source, headphones, destination = map(Path, sys.argv[sys.argv.index("--") + 1:])
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=str(source))
bpy.context.view_layer.update()
meshes = [obj for obj in bpy.context.scene.objects if obj.type == "MESH"]
points = [obj.matrix_world @ vertex.co for obj in meshes for vertex in obj.data.vertices]
bottom, top = min(p.z for p in points), max(p.z for p in points)
height = top - bottom
centre = (min(p.x for p in points) + max(p.x for p in points)) / 2
head = [p for p in points if abs(p.x - centre) < height * .08 and (p.z - bottom) / height > .868]
assert head and any(obj.type == "ARMATURE" for obj in bpy.context.scene.objects)
front = min(p.y for p in head if .891 < (p.z - bottom) / height < .946)

def gaussian(value, centre, radius):
    return math.exp(-((value - centre) / radius) ** 2)

for obj in meshes:
    matrix = obj.matrix_world
    inverse = matrix.inverted()
    coordinates = [matrix @ vertex.co for vertex in obj.data.vertices]
    if not any((p.z - bottom) / height > .80 for p in coordinates):
        continue
    if not obj.data.shape_keys:
        obj.shape_key_add(name="Basis")
    smile = obj.shape_key_add(name="Smile", from_mix=False)
    concern = obj.shape_key_add(name="Concern", from_mix=False)
    blink = obj.shape_key_add(name="Blink", from_mix=False)
    for index, p in enumerate(coordinates):
        x = abs(p.x - centre) / height
        y = (p.z - bottom) / height
        face = gaussian(p.y, front, height * .046)
        corners = gaussian(x, .019, .011) * gaussian(y, .901, .008) * face
        jaw = gaussian(x, .006, .024) * gaussian(y, .891, .009) * face
        brow = gaussian(x, .021, .015) * gaussian(y, .943, .009) * face
        eyelid = gaussian(x, .022, .013) * gaussian(y, .930, .009) * face
        for key, offset in (
            (smile, .008 * corners - .002 * jaw),
            (concern, -.006 * corners + .006 * brow * (x - .021) / .021),
            (blink, -.73 * (y - .930) * eyelid),
        ):
            if abs(offset) < .00003:
                continue
            shifted = p.copy()
            shifted.z += height * offset
            key.data[index].co = inverse @ shifted

armature = next(obj for obj in bpy.context.scene.objects if obj.type == "ARMATURE")
for obj in meshes:
    for side in ("Left", "Right"):
        group = obj.vertex_groups.get(side + "Hand")
        if group is None:
            continue
        if not obj.data.shape_keys:
            obj.shape_key_add(name="Basis")
        wrist = armature.matrix_world @ armature.data.bones[side + "Hand"].head_local
        elbow = armature.matrix_world @ armature.data.bones[side + "ForeArm"].head_local
        matrix = obj.matrix_world
        inverse = matrix.inverted()
        hand = [(v.index, matrix @ v.co - wrist) for v in obj.data.vertices
                if any(g.group == group.index and g.weight > .58 for g in v.groups)]
        ahead = (wrist - elbow).normalized()
        longitudinal = np.array([p.dot(ahead) for _, p in hand])
        distal = np.array([p for (_, p), value in zip(hand, longitudinal) if value > np.quantile(longitudinal, .72)])
        tip = Vector(distal.mean(axis=0))
        forward = tip.normalized()
        _, _, axes = np.linalg.svd(distal - distal.mean(axis=0))
        back = Vector(axes[-1])
        back = (back - forward * back.dot(forward)).normalized()
        guide = Vector((1 if wrist.x > centre else -1, .44, .30))
        if back.dot(guide) < 0:
            back.negate()
        across = back.cross(forward)
        for name, axis in (("forward", tip), ("back", back)):
            armature[f"{side.lower()}_{name}"] = [axis.x, axis.z, -axis.y]
        reach = tip.length
        for index, lane in enumerate((-.014, .014), start=1):
            tap = obj.shape_key_add(name=f"{side}Tap{index}", from_mix=False)
            for vertex, relative in hand:
                length = relative.dot(forward)
                if length < reach * .62:
                    continue
                ramp = min(1, (length - reach * .62) / (reach * .40))
                bend = height * .015 * ramp * ramp * gaussian(relative.dot(across), lane, .019)
                if bend > .0001:
                    tap.data[vertex].co = inverse @ (wrist + relative - back * bend - forward * bend * .16)

# Fit the headphone cups to the ears in the bind pose, then parent them to the head.
ear_z = bottom + height * .918
ear_band = [p for p in head if abs(p.z - ear_z) < height * .018]
edge = max(abs(p.x - centre) for p in ear_band)
side_points = [p for p in ear_band if abs(p.x - centre) > edge * .83]
ear_y = float(np.median([p.y for p in side_points]))
headphone_origin = Matrix.Translation((centre, ear_y, ear_z))
fit_scale = Matrix.Diagonal((max(.74, edge / .103), height / 1.82,
                            (top - ear_z + height * .006) / .162, 1))
fitting = headphone_origin @ fit_scale
previous_objects = set(bpy.context.scene.objects)
bpy.ops.import_scene.gltf(filepath=str(headphones))
bpy.context.view_layer.update()
for obj in set(bpy.context.scene.objects) - previous_objects:
    world = fitting @ obj.matrix_world
    obj.parent = armature
    obj.parent_type = "BONE"
    obj.parent_bone = "Head"
    obj.matrix_world = world

for image in bpy.data.images:
    if max(image.size) > 1536 and min(image.size) > 0:
        ratio = 1536 / max(image.size)
        image.scale(*(round(n * ratio) for n in image.size))

bpy.ops.export_scene.gltf(
    filepath=str(destination), export_format="GLB", export_image_format="JPEG",
    export_jpeg_quality=87, export_draco_mesh_compression_enable=True,
    export_draco_mesh_compression_level=6, export_morph_normal=False, export_animations=False, export_extras=True,
)
