"""Lighten a heavy prop GLB in place for the browser office.

Usage: Blender -b -P decimate-props.py -- MODEL.glb RATIO
Collapses every mesh to RATIO of its triangles; materials, textures and layout are kept.
"""
import sys

import bpy

path, ratio = sys.argv[sys.argv.index("--") + 1:]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=path)
for obj in [o for o in bpy.context.scene.objects if o.type == "MESH"]:
    modifier = obj.modifiers.new("Decimate", "DECIMATE")
    modifier.ratio = float(ratio)
    modifier.use_collapse_triangulate = True
    with bpy.context.temp_override(object=obj, active_object=obj):
        bpy.ops.object.modifier_apply(modifier=modifier.name)
bpy.ops.export_scene.gltf(filepath=path, export_format="GLB", export_image_format="AUTO",
                          export_draco_mesh_compression_enable=True, export_draco_mesh_compression_level=6)
