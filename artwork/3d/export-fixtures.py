"""Model the Team Pulse pantry and workstations in Blender 4.5, then export GLBs."""
import sys
from math import cos, pi, sin
from pathlib import Path

import bpy

output = Path(sys.argv[-1])
output.mkdir(parents=True, exist_ok=True)

def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)

def material(name, colour, roughness=.46, metal=0, alpha=1, glow=0):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    shader = mat.node_tree.nodes.get("Principled BSDF")
    shader.inputs["Base Color"].default_value = (*colour, 1)
    shader.inputs["Metallic"].default_value = metal
    shader.inputs["Roughness"].default_value = roughness
    shader.inputs["Alpha"].default_value = alpha
    shader.inputs["Emission Color"].default_value = (*colour, 1)
    shader.inputs["Emission Strength"].default_value = glow
    if alpha < 1:
        mat.surface_render_method = "BLENDED"
    return mat

def place(name, mat, bevel):
    obj = bpy.context.object
    obj.name = name
    obj.data.materials.append(mat)
    if bevel:
        edge = obj.modifiers.new("Machined edge", "BEVEL")
        edge.width = bevel
        edge.segments = 3
        obj.modifiers.new("Weighted normals", "WEIGHTED_NORMAL")
    return obj

# Author dimensions in the same axes as the office layout.
def box(name, at, size, mat, bevel=.009):
    x, y, z = at
    bpy.ops.mesh.primitive_cube_add(size=1, location=(x, -z, y))
    obj = bpy.context.object
    obj.dimensions = (size[0], size[2], size[1])
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    return place(name, mat, bevel)

def tube(name, at, radius, height, mat, front=False):
    x, y, z = at
    bpy.ops.mesh.primitive_cylinder_add(vertices=32, radius=radius, depth=height, location=(x, -z, y),
                                       rotation=(1.5708, 0, 0) if front else (0, 0, 0))
    obj = place(name, mat, .002)
    for poly in obj.data.polygons:
        poly.use_smooth = True
    return obj

def export(name):
    # Batch static parts with the same material into one draw call.
    groups = {}
    for obj in bpy.context.view_layer.objects:
        groups.setdefault(obj.data.materials[0].name, []).append(obj)
    for label, objects in groups.items():
        bpy.ops.object.select_all(action="DESELECT")
        for obj in objects:
            bpy.context.view_layer.objects.active = obj
            for modifier in list(obj.modifiers):
                bpy.ops.object.modifier_apply(modifier=modifier.name)
            obj.select_set(True)
        if len(objects) > 1:
            bpy.ops.object.join()
        bpy.context.object.name = label
    bpy.ops.export_scene.gltf(filepath=str(output / f"{name}.glb"), export_format="GLB",
                             export_apply=True, export_draco_mesh_compression_enable=True)

reset()
steel = material("Satin stainless", (.41, .46, .51), .29, .78)
dark = material("Anodised graphite", (.033, .039, .048), .37, .32)
rubber = material("Machine seals", (.015, .017, .019), .79)
light = material("Amber control lamps", (.85, .49, .19), .36, glow=.85)
blue = material("Temperature readout", (.21, .52, .63), .3, glow=.3)
box("Lower chassis", (0, .052, 0), (.83, .104, .47), dark, .023)
for x in (-.382, .382):
    box("Stainless side panel", (x, .248, -.039), (.074, .355, .388), steel, .018)
box("Brew chamber rear panel", (0, .19, -.182), (.755, .264, .052), dark)
box("Stainless control fascia", (0, .387, .055), (.824, .135, .347), steel, .023)
box("Warmer housing", (0, .462, -.025), (.738, .039, .330), dark)
for x in (-.141, .148):
    tube("Group head", (x, .287, .087), .061, .055, steel)
    tube("Basket seal", (x, .253, .087), .047, .022, rubber)
    box("Portafilter handle", (x + .032, .258, .167), (.038, .027, .114), dark)
    tube("Pour spout", (x, .229, .094), .013, .031, steel)
    for dx in (-.052, 0, .052):
        tube("Control button", (x + dx, .395, .232), .011, .012, light, True)
box("Readout recess", (0, .399, .231), (.099, .051, .012), rubber)
box("Temperature glass", (0, .401, .238), (.067, .023, .004), blue, .002)
tube("Steam knob", (.335, .376, .246), .025, .031, dark, True)
box("Steam wand stem", (.335, .199, .206), (.013, .174, .014), steel)
box("Drip surround", (0, .091, .086), (.730, .021, .273), steel)
for i in range(19):
    box("Drip grate slot", (-.332+i*.037, .103, .088), (.013, .002, .214), rubber, 0)
export("espresso-machine")

reset()
case = material("Cooler graphite enamel", (.042, .060, .072), .38, .32)
liner = material("Cooler interior", (.23, .35, .39), .55)
shelf = material("Brushed shelf rails", (.42, .53, .58), .32, .66)
glass = material("Lightly tinted door glass", (.32, .53, .60), .19, .17, .17)
strip = material("Cooler LED", (.42, .70, .79), .3, glow=.9)
chrome = material("Can aluminium", (.58, .62, .65), .31, .72)
for at, size in [((0,.79,-.326),(.78,1.55,.076)), ((0,.075,0),(.78,.15,.72)), ((0,1.51,0),(.78,.13,.72)),
                 ((-.357,.80,0),(.066,1.43,.72)), ((.357,.80,0),(.066,1.43,.72))]:
    box("Cooler cabinet", at, size, case, .024)
box("Refrigerated liner", (0,.79,-.278), (.64,1.30,.021), liner)
for x in (-.322,.322):
    box("Internal light channel", (x,.79,.24), (.012,1.28,.015), strip, .002)
for y in (.22,.49,.76,1.03):
    box("Recessed shelf", (0,y,-.04), (.655,.021,.56), shelf)
    row = int(round((y-.22)/.27))
    for i in range(6):
        colours = ((.027,.15,.18), (.39,.17,.051), (.13,.22,.10), (.13,.12,.22))
        ink = bpy.data.materials.get(f"Label {row}") or material(f"Label {row}", colours[row], .37, .22)
        x = -.267+i*.104
        z = .125 if i % 3 else .088
        tube("Printed can body", (x,y+.086,z), .035,.148,ink)
        tube("Seamed can lid", (x,y+.162,z), .034,.012,chrome)
        tube("Aluminium foot ring", (x,y+.016,z), .034,.012,chrome)
    box("Shelf edge trim", (0,y,.245), (.658,.025,.025), shelf)
for x in (-.345,.345):
    box("Glazed door stile", (x,.789,.361), (.057,1.31,.055), case)
for y in (.154,1.425):
    box("Glazed door rail", (0,y,.361), (.74,.055,.055), case)
box("Door glazing", (0,.79,.371), (.631,1.22,.009), glass, .002)
box("Recessed pull", (.319,.91,.407), (.048,.308,.037), shelf)
for i in range(10):
    box("Toe kick vent", (-.270+i*.060,.093,.369), (.035,.014,.006), liner, .001)
export("glass-cooler")

for name, width, centre in (("studio-desk", 1.78, 0), ("lead-desk", 2.60, -.36)):
    reset()
    laminate = material("Warm ivory laminate", (.77,.745,.70), .39)
    ply = material("Oak veneer edge", (.32,.221,.132), .58)
    metal = material("Powder-coated steel", (.054,.063,.071), .55, .25)
    box("Laminate desktop", (centre,.846,0), (width,.053,.94),laminate,.014)
    box("Veneer edge below laminate", (centre,.813,0), (width-.011,.017,.929),ply,.004)
    box("Recessed cable channel", (centre,.739,-.303), (width-.22,.074,.119),metal)
    for x in (centre-width/2+.16,centre+width/2-.16):
        for z in (-.332,.332):
            box("Slim rectangular leg", (x,.40,z), (.059,.81,.059),metal)
            box("Levelling foot", (x,.019,z), (.074,.036,.074),metal,.004)
        box("Welded end frame", (x,.748,0), (.058,.053,.688),metal)
    export(name)

reset()
plastic = material("Micro-textured monitor back", (.031,.045,.060), .46, .16)
base = material("Die-cast stand", (.083,.102,.122), .34, .45)
box("Thin display housing", (.11,1.17,-.154), (.68,.40,.064),plastic,.016)
box("Rear electronics cover", (.11,1.152,-.186), (.574,.30,.023),plastic,.018)
for i in range(16):
    box("Inlaid ventilation slots", (-.095+i*.027,1.050,-.198), (.012,.033,.004),base,.001)
box("Stand mount", (.11,1.107,-.215), (.115,.099,.037),base)
box("Tapered stand riser", (.11,.983,-.204), (.075,.231,.036),base)
box("Weighted stand foot", (.11,.889,-.162), (.231,.030,.221),base,.011)
export("studio-monitor")

reset()
graphite = material("Powder-coated display shell", (.038,.047,.057), .43, .18)
arm_metal = material("Satin steel monitor arm", (.13,.152,.179), .34, .68)
bushing = material("Rubber joints and cable guides", (.023,.027,.034), .79)
box("36-inch ultrawide display", (.11,1.355,-.15), (.86,.407,.055),graphite,.011)
box("VESA plate", (.11,1.34,-.19), (.114,.112,.030),arm_metal,.008)
for x in (.071,.149):
    for y in (1.302,1.376):
        tube("VESA bolt", (x,y,-.209), .007,.009,bushing,True)
for i in range(23):
    box("Rear vent", (-.17+i*.025,1.220,-.179), (.008,.025,.003),bushing,.001)
tube("Desk grommet mount", (-.47,.887,-.306), .075,.024,arm_metal)
tube("Upright monitor post", (-.47,1.068,-.306), .027,.351,arm_metal)
tube("Lower pivot collar", (-.47,1.231,-.306), .037,.078,arm_metal)
box("Lower articulated arm", (-.358,1.254,-.306), (.235,.043,.048),arm_metal,.019)
tube("Arm hinge", (-.245,1.269,-.306), .031,.067,bushing)
upper = box("Upper articulated arm", (-.073,1.305,-.264), (.357,.044,.047),arm_metal,.017)
upper.rotation_euler.z = -.22
upper.rotation_euler.y = -.22
box("Tilt bracket", (.105,1.332,-.235), (.056,.056,.077),arm_metal,.013)
for x in (-.425,-.32):
    box("Clip-on cable guide", (x,1.237,-.330), (.033,.032,.022),bushing)
export("lead-monitor-arm")

reset()
aluminium = material("Space black anodised aluminium", (.16,.178,.202), .31, .61)
key = material("Soft-touch keys and glass frame", (.021,.024,.030), .54)
trackpad = material("Dark glass trackpad", (.098,.11,.128), .28, .24)
screen = material("Display glass", (.021,.037,.053), .23)
inlay = material("Polished Apple emblem", (.09,.11,.135), .27, .64)
box("Unibody laptop base", (.12,.882,.249), (.384,.019,.267),aluminium,.008)
box("Keyboard well", (.12,.892,.214), (.287,.002,.112),key,.002)
for row in range(4):
    for column in range(12):
        box("Low-profile keyboard key", (-.010+column*.0235,.896,.175+row*.0225),
            (.019,.007,.017),key,.0025)
box("Space bar", (.12,.896,.263), (.105,.007,.014),key,.0025)
box("Glass trackpad", (.12,.893,.325), (.150,.003,.076),trackpad,.006)
for x in (-.045,.285):
    box("Inset speaker grille", (x,.892,.219), (.021,.002,.113),key,.004)
    for z in (.249,.278):
        box("USB-C port recess", (x+(-.027 if x<0 else .027),.880,z), (.003,.007,.024),key,.001)
tube("Display hinge barrel", (.12,.897,.122), .009,.353,aluminium).rotation_euler.y = 1.5708

# The lid leans back from Arjun. Place each layer along its local axes.
angle = -.34
def lid(name, height, offset, width, length, thickness, mat, edge):
    y = .902+cos(angle)*height-sin(angle)*offset
    z = .125+sin(angle)*height+cos(angle)*offset
    obj = box(name, (.12,y,z), (width,length,thickness),mat,edge)
    obj.rotation_euler.x=angle
    return obj

lid("Aluminium display lid", .116,0,.384,.232,.013,aluminium,.007)
lid("Retina display frame", .116,.007,.369,.217,.003,key,.003)
lid("Retina display glass", .115,.009,.352,.199,.002,screen,.002)
lid("Camera notch", .211,.011,.042,.014,.002,key,.002)
# Small inlaid fruit silhouette on the outside of the lid.
for x, z, width, height in ((.108,-.009,.022,.026),(.125,-.009,.022,.025),(.125,-.009,.012,.008)):
    badge = lid("Reflective lid emblem", .132 if height>.02 else .150,z,width,height,.0013,inlay,.004)
    badge.location.x=x
export("macbook-pro")

reset()
shell = material("Deep graphite headphone shells", (.036,.046,.062), .36, .12)
trim = material("Brushed headphone trim", (.126,.156,.184), .37, .55)
cushion = material("Black fabric ear cushions", (.026,.029,.035), .78)
for sign in (-1,1):
    x = sign*.099
    for label, offset, radius, depth, mat in (
        ("Padded ear cushion", -.010,.039,.019,cushion),
        ("Ear cup", .003,.044,.024,shell),
        ("Ear cup trim", .016,.040,.006,trim),
    ):
        obj=tube(label, (x+sign*offset,0,0),radius,depth,mat)
        obj.rotation_euler.y=1.5708
        obj.scale.x=1.24
    box("Slider", (x,.053,-.002), (.015,.053,.022),trim,.005)

# Sampling an oval creates a continuous padded headband rather than separate blocks.
curve = bpy.data.curves.new("Padded headphone band", "CURVE")
curve.dimensions="3D"
curve.resolution_u=8
curve.bevel_depth=.010
curve.bevel_resolution=4
spline=curve.splines.new("POLY")
spline.points.add(40)
for i, point in enumerate(spline.points):
    theta=pi*i/40
    point.co=(.101*cos(theta),.006,.037+.123*sin(theta),1)
band=bpy.data.objects.new("Padded headphone band",curve)
bpy.context.collection.objects.link(band)
bpy.ops.object.select_all(action="DESELECT")
band.select_set(True)
bpy.context.view_layer.objects.active=band
bpy.ops.object.convert(target="MESH")
bpy.context.object.data.materials.append(shell)
export("over-ear-headphones")
