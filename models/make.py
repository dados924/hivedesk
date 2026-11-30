import bpy, math, bmesh
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
def mat(name, color, metal=0, rough=.4, emit=None, strength=0, alpha=1):
    m=bpy.data.materials.new(name); m.use_nodes=True; b=m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value=(*color,1); b.inputs['Metallic'].default_value=metal; b.inputs['Roughness'].default_value=rough
    if emit: b.inputs['Emission Color'].default_value=(*emit,1); b.inputs['Emission Strength'].default_value=strength
    if alpha<1: b.inputs['Alpha'].default_value=alpha; m.blend_method='BLEND'
    return m
def bevel(o,w=.03,seg=3):
    mod=o.modifiers.new('b','BEVEL'); mod.width=w; mod.segments=seg
    bpy.context.view_layer.objects.active=o; bpy.ops.object.modifier_apply(modifier='b')
def shade(o): 
    for p in o.data.polygons: p.use_smooth=True
def spin(o, axis, frames=96, turns=1):
    o.rotation_mode='XYZ'; sc=bpy.context.scene; sc.frame_start=1; sc.frame_end=frames
    o.rotation_euler[axis]=0; o.keyframe_insert('rotation_euler',index=axis,frame=1)
    o.rotation_euler[axis]=math.pi*2*turns; o.keyframe_insert('rotation_euler',index=axis,frame=frames+1)
    for fc in o.animation_data.action.fcurves:
        for k in fc.keyframe_points: k.interpolation='LINEAR'
def export(path):
    bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', export_animations=True, export_apply=True, export_yup=True)
BODY=lambda: mat('Body',(.16,.38,.46),.55,.3,(.02,.12,.15),1)
# ---- agent drone
reset()
body=BODY()
bpy.ops.mesh.primitive_cylinder_add(vertices=6,radius=.5,depth=.34,location=(0,0,0)); hexb=bpy.context.object; hexb.name='Chassis'; hexb.data.materials.append(body); bevel(hexb,.05,4); shade(hexb)
bpy.ops.mesh.primitive_uv_sphere_add(radius=.36,segments=32,ring_count=16,location=(0,0,.17)); dome=bpy.context.object; dome.name='Dome'; dome.scale.z=.8
dome.data.materials.append(mat('Glass',(.6,.95,1),0,.05,(.1,.6,.7),.4,.55)); shade(dome)
bpy.ops.mesh.primitive_uv_sphere_add(radius=.13,segments=24,ring_count=12,location=(0,.2,.2)); eye=bpy.context.object; eye.name='Eye'
eye.data.materials.append(mat('Glow',(.1,.9,.8),0,.3,(.18,.95,.85),6)); shade(eye)
bpy.ops.mesh.primitive_torus_add(major_radius=.68,minor_radius=.025,major_segments=64,minor_segments=10,location=(0,0,0)); ring=bpy.context.object; ring.name='Ring'; ring.data.materials.append(mat('Glow2',(.1,.9,.8),0,.3,(.18,.95,.85),3)); shade(ring)
for i,a in enumerate((0,math.pi)):
    bpy.ops.mesh.primitive_cylinder_add(radius=.015,depth=.35,location=(math.cos(a)*.3,math.sin(a)*.3,-.2)); an=bpy.context.object; an.name=f'Ant{i}'; an.data.materials.append(body)
    bpy.ops.mesh.primitive_uv_sphere_add(radius=.045,location=(math.cos(a)*.3,math.sin(a)*.3,-.4)); t=bpy.context.object; t.name=f'Tip{i}'; t.data.materials.append(bpy.data.materials['Glow2']); shade(t)
bpy.ops.mesh.primitive_cylinder_add(vertices=6,radius=.3,depth=.1,location=(0,0,-.2)); under=bpy.context.object; under.name='Under'; under.data.materials.append(body); bevel(under,.02,2)
spin(ring,2); export('/tmp/hd2/public/agent.glb')
# ---- coordinator core
reset(); body=BODY()
bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=3,radius=.55,location=(0,0,0)); core=bpy.context.object; core.name='Core'
core.data.materials.append(mat('Glow',(.1,.9,.8),0,.2,(.18,.95,.85),3)); shade(core)
bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2,radius=.8,location=(0,0,0)); shell=bpy.context.object; shell.name='Shell'
shell.data.materials.append(mat('Glass',(.7,1,1),0,.05,(.1,.5,.6),.2,.28))
bm=bmesh.new(); bm.from_mesh(shell.data); bmesh.ops.inset_individual(bm,faces=bm.faces,thickness=.08); bm.to_mesh(shell.data); bm.free(); shade(shell)
for i,(r,tilt) in enumerate(((1.05,0),(1.3,math.radians(60)),(1.55,math.radians(-60)))):
    bpy.ops.mesh.primitive_torus_add(major_radius=r,minor_radius=.03,major_segments=96,minor_segments=10,location=(0,0,0),rotation=(tilt,0,0)); t=bpy.context.object; t.name=f'Ring{i}'
    t.data.materials.append(body if i else bpy.data.materials['Glow']); shade(t)
    # parent to empty to spin about its own local Z
    e=bpy.data.objects.new(f'Spin{i}',None); bpy.context.collection.objects.link(e); e.rotation_euler=(tilt,0,0); t.rotation_euler=(0,0,0); t.parent=e
    spin(t,2,frames=96+i*48,turns=1 if i%2==0 else -1)
export('/tmp/hd2/public/core.glb')
