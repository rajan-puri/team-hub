"""Add facial targets to the skinned Arjun model and export a browser-ready GLB."""
import math
import sys
from pathlib import Path

import bpy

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

for image in bpy.data.images:
    if max(image.size) > 1536 and min(image.size) > 0:
        ratio = 1536 / max(image.size)
        image.scale(*(round(n * ratio) for n in image.size))

bpy.ops.export_scene.gltf(
    filepath=str(destination), export_format="GLB", export_image_format="JPEG",
    export_jpeg_quality=87, export_draco_mesh_compression_enable=True,
    export_draco_mesh_compression_level=6, export_animations=False,
)
