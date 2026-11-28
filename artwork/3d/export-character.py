"""Add facial and fingertip targets to the skinned Arjun model and export a browser-ready GLB."""
import math
import sys
from pathlib import Path

import bpy
from mathutils import Vector

source, destination = map(Path, sys.argv[sys.argv.index("--") + 1:])
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=str(source))
bpy.context.view_layer.update()
meshes = [obj for obj in bpy.context.scene.objects if obj.type == "MESH"]
points = [obj.matrix_world @ vertex.co for obj in meshes for vertex in obj.data.vertices]
bottom, top = min(p.z for p in points), max(p.z for p in points)
height = top - bottom
centre = (min(p.x for p in points) + max(p.x for p in points)) / 2
head = [p for p in points if abs(p.x - centre) < height * .08 and (p.z - bottom) / height > .795]
assert head and any(obj.type == "ARMATURE" for obj in bpy.context.scene.objects)
front = min(p.y for p in head if .83 < (p.z - bottom) / height < .91)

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
        corners = gaussian(x, .025, .012) * gaussian(y, .848, .010) * face
        jaw = gaussian(x, .008, .030) * gaussian(y, .836, .013) * face
        brow = gaussian(x, .028, .018) * gaussian(y, .906, .011) * face
        eyelid = gaussian(x, .029, .017) * gaussian(y, .884, .010) * face
        for key, offset in (
            (smile, .008 * corners - .002 * jaw),
            (concern, -.006 * corners + .006 * brow * (x - .028) / .024),
            (blink, -.73 * (y - .884) * eyelid),
        ):
            if abs(offset) < .00003:
                continue
            shifted = p.copy()
            shifted.z += height * offset
            key.data[index].co = inverse @ shifted

# Axes measured on the source mesh around each wrist, in Blender coordinates.
hands = {
    "Left": ((.093, -.076, -.182), (.899, -.157, .408)),
    "Right": ((-.088, -.074, -.186), (-.867, -.238, .437)),
}
armature = next(obj for obj in bpy.context.scene.objects if obj.type == "ARMATURE")
for obj in meshes:
    for side, (tip, dorsal) in hands.items():
        group = obj.vertex_groups.get(side + "Hand")
        if group is None:
            continue
        if not obj.data.shape_keys:
            obj.shape_key_add(name="Basis")
        wrist = armature.matrix_world @ armature.data.bones[side + "Hand"].head_local
        forward = Vector(tip).normalized()
        back = Vector(dorsal)
        back = (back - forward * back.dot(forward)).normalized()
        across = back.cross(forward)
        matrix = obj.matrix_world
        inverse = matrix.inverted()
        reach = Vector(tip).length
        for index, lane in enumerate((-.018, .018), start=1):
            tap = obj.shape_key_add(name=f"{side}Tap{index}", from_mix=False)
            for vertex in obj.data.vertices:
                weight = next((g.weight for g in vertex.groups if g.group == group.index), 0)
                if weight < .55:
                    continue
                point = matrix @ vertex.co
                relative = point - wrist
                length = relative.dot(forward)
                if length < reach * .63:
                    continue
                ramp = min(1, (length - reach * .63) / (reach * .36))
                bend = .033 * ramp * ramp * gaussian(relative.dot(across), lane, .023)
                if bend > .0001:
                    tap.data[vertex.index].co = inverse @ (point - back * bend - forward * bend * .16)

for image in bpy.data.images:
    if max(image.size) > 1536 and min(image.size) > 0:
        ratio = 1536 / max(image.size)
        image.scale(*(round(n * ratio) for n in image.size))

bpy.ops.export_scene.gltf(
    filepath=str(destination), export_format="GLB", export_image_format="JPEG",
    export_jpeg_quality=87, export_draco_mesh_compression_enable=True,
    export_draco_mesh_compression_level=6, export_morph_normal=False, export_animations=False,
)
