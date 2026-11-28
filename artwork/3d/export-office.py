"""Export the lounge and remodelled props for Team Pulse from Blender 4.5."""
import sys
from pathlib import Path

import bpy
from mathutils import Vector

catalogue, output = map(Path, sys.argv[sys.argv.index("--") + 1:])

def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)

def material(name, colour, roughness=.8, fabric=False):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    shader = mat.node_tree.nodes.get("Principled BSDF")
    shader.inputs["Base Color"].default_value = (*colour, 1)
    shader.inputs["Roughness"].default_value = roughness
    if fabric:
        shader.inputs["Sheen Weight"].default_value = .17
        shader.inputs["Sheen Tint"].default_value = (*colour, 1)
        shader.inputs["Sheen Roughness"].default_value = .73
    return mat

def cushion(name, position, size, mat, rounding, tilt=0):
    bpy.ops.mesh.primitive_cube_add(size=1, location=position)
    obj = bpy.context.object
    obj.name = name
    obj.dimensions = size
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    bevel = obj.modifiers.new("Upholstered corners", "BEVEL")
    bevel.width = rounding
    bevel.segments = 8
    obj.modifiers.new("Weighted normals", "WEIGHTED_NORMAL")
    obj.rotation_euler.x = tilt
    obj.data.materials.append(mat)
    for face in obj.data.polygons:
        face.use_smooth = True
    return obj

def export(name):
    bpy.ops.export_scene.gltf(
        filepath=str(output / f"{name}.glb"), export_format="GLB",
        export_apply=True, export_draco_mesh_compression_enable=True,
        export_draco_mesh_compression_level=6, export_image_format="AUTO",
    )

reset()
upholstery = material("Deep teal chenille", (.009, .071, .077), fabric=True)
cushion_teal = material("Brushed teal", (.013, .099, .106), fabric=True)
piping = material("Teal piping", (.009, .054, .059), fabric=True)
sand = material("Warm linen", (.67, .47, .30), fabric=True)
linen = material("Ivory linen", (.73, .67, .54), fabric=True)
feet = material("Dark walnut feet", (.10, .042, .019), .43)
# Positive local Y faces the camera after the glTF axis conversion and scene placement.
cushion("Upholstered plinth", (0, 0, .26), (3.26, 1.12, .30), upholstery, .13)
cushion("Continuous back", (0, .45, .69), (3.24, .27, .72), upholstery, .13, .10)
for side in (-1, 1):
    cushion("Low rounded arm", (side * 1.49, -.02, .52), (.27, 1.04, .46), upholstery, .13)
    for y in (-.39, .38):
        cushion("Recessed foot", (side * 1.32, y, .073), (.14, .12, .146), feet, .025)
for index, x in enumerate((-.91, 0, .91)):
    chaise = index == 0
    if chaise:
        cushion("Chaise base", (x, -.52, .28), (.88, 1.19, .34), upholstery, .14)
    length = 1.48 if chaise else .87
    centre = -.32 if chaise else -.055
    cushion("Piped seat edge", (x, centre, .426), (.904, length + .014, .060), piping, .026)
    cushion("Seat cushion", (x, centre, .49), (.90, length, .18), cushion_teal, .085)
    cushion("Loose back cushion", (x, .316, .73), (.875, .25, .51), cushion_teal, .116, .17)
for x, tilt, mat in [(-1.11, -.22, sand), (-.59, .24, linen), (.97, -.19, sand)]:
    pillow = cushion("Linen throw cushion", (x, .136, .82), (.44, .22, .46), mat, .104, .23)
    pillow.rotation_euler.y = tilt
export("teal-sectional")

for name in ("potted_plant_01", "potted_plant_04", "coffee_table_round_01"):
    reset()
    bpy.ops.import_scene.gltf(filepath=str(catalogue / name / f"{name}_1k.gltf"))
    bpy.context.view_layer.update()
    meshes = [obj for obj in bpy.context.scene.objects if obj.type == "MESH"]
    if name == "potted_plant_01":
        for obj in meshes:
            faces = len(obj.data.polygons)
            if faces > 6000:
                modifier = obj.modifiers.new("Web mesh", "DECIMATE")
                modifier.ratio = 6000 / faces
    lowest = min((obj.matrix_world @ Vector(vertex)).z for obj in meshes for vertex in obj.bound_box)
    for obj in bpy.context.scene.objects:
        if obj.parent is None:
            obj.location.z -= lowest
    export(name)
