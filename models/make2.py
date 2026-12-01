import bpy, math, bmesh
from mathutils import Vector
def reset(): bpy.ops.wm.read_factory_settings(use_empty=True)
def mat(name, color, metal=0, rough=.4, emit=None, strength=0, alpha=1, coat=0):
    m=bpy.data.materials.new(name); m.use_nodes=True; b=m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value=(*color,1); b.inputs['Metallic'].default_value=metal; b.inputs['Roughness'].default_value=rough
    b.inputs['Coat Weight'].default_value=coat
    if emit: b.inputs['Emission Color'].default_value=(*emit,1); b.inputs['Emission Strength'].default_value=strength
    if alpha<1: b.inputs['Alpha'].default_value=alpha; m.blend_method='BLEND'
    return m
def bevel(o,w=.03,seg=3):
    mod=o.modifiers.new('b','BEVEL'); mod.width=w; mod.segments=seg; mod.limit_method='ANGLE'
    bpy.context.view_layer.objects.active=o; bpy.ops.object.modifier_apply(modifier='b')
def shade(o):
    for p in o.data.polygons: p.use_smooth=True
def obj(o,name,m):
    o.name=name; o.data.materials.append(m); return o
def spin(o, axis, frames=96, turns=1, ease=False):
    o.rotation_mode='XYZ'; sc=bpy.context.scene; sc.frame_start=1; sc.frame_end=max(sc.frame_end,frames)
    o.rotation_euler[axis]=0; o.keyframe_insert('rotation_euler',index=axis,frame=1)
    o.rotation_euler[axis]=math.pi*2*turns; o.keyframe_insert('rotation_euler',index=axis,frame=frames+1)
    if o.animation_data:
        for fc in o.animation_data.action.fcurves:
            for k in fc.keyframe_points: k.interpolation='LINEAR'
def bob(o, amp=.06, frames=96):
    z=o.location.z; o.keyframe_insert('location',index=2,frame=1)
    o.location.z=z+amp; o.keyframe_insert('location',index=2,frame=frames//2)
    o.location.z=z; o.keyframe_insert('location',index=2,frame=frames+1)
def export(path):
    bpy.context.scene.frame_end=96
    bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', export_animations=True, export_apply=True, export_yup=True)
ROLE={'l1desk':(.4,.8,1),'identity':(.7,.5,1),'endpoint':(.3,1,.6),'network':(1,.8,.3),'secops':(1,.35,.4),'assets':(1,.6,.3),'verifier':(.4,1,.8),'monitor':(.6,.7,1),'human-tech':(1,.75,.4)}
def base(role):
    BODY=mat('Body',(.16,.38,.46),.65,.28,(.02,.12,.15),1,coat=.8)
    ACC=mat('Accent',ROLE[role],.3,.35,tuple(c*.5 for c in ROLE[role]),1.5)
    GL=mat('Glow',(.1,.9,.8),0,.3,(.18,.95,.85),6)
    bpy.ops.mesh.primitive_cylinder_add(vertices=6,radius=.5,depth=.34); h=obj(bpy.context.object,'Chassis',BODY); bevel(h,.05,4); shade(h)
    # panel lines: inset top face
    bm=bmesh.new(); bm.from_mesh(h.data); top=[f for f in bm.faces if f.normal.z>.9]; 
    r=bmesh.ops.inset_individual(bm,faces=top,thickness=.06,depth=-.02); bm.to_mesh(h.data); bm.free(); shade(h)
    bpy.ops.mesh.primitive_uv_sphere_add(radius=.36,segments=40,ring_count=20,location=(0,0,.17)); d=obj(bpy.context.object,'Dome',mat('Glass',(.6,.95,1),0,.04,(.1,.6,.7),.4,.5)); d.scale.z=.8; shade(d)
    bpy.ops.mesh.primitive_uv_sphere_add(radius=.13,segments=24,ring_count=12,location=(0,.2,.2)); e=obj(bpy.context.object,'Eye',GL); shade(e)
    bpy.ops.mesh.primitive_torus_add(major_radius=.68,minor_radius=.025,major_segments=72,minor_segments=10); rg=obj(bpy.context.object,'Ring',mat('Glow2',(.1,.9,.8),0,.3,(.18,.95,.85),3)); shade(rg); spin(rg,2)
    bpy.ops.mesh.primitive_torus_add(major_radius=.55,minor_radius=.018,major_segments=64,minor_segments=8,rotation=(math.radians(70),0,0)); r2=obj(bpy.context.object,'Ring2',ACC); shade(r2)
    for sx in (-1,1):
        bpy.ops.mesh.primitive_cylinder_add(vertices=6,radius=.14,depth=.2,location=(sx*.5,0,-.22),rotation=(0,math.radians(90),0)); t=obj(bpy.context.object,f'Thruster{sx}',ACC); bevel(t,.02,2)
        bpy.ops.mesh.primitive_uv_sphere_add(radius=.07,location=(sx*.62,0,-.22)); f=obj(bpy.context.object,f'Flame{sx}',bpy.data.materials['Glow']); shade(f)
    bpy.ops.mesh.primitive_cylinder_add(vertices=6,radius=.3,depth=.1,location=(0,0,-.22)); u=obj(bpy.context.object,'Under',BODY); bevel(u,.02,2)
    return BODY,ACC,GL
def acc(role,BODY,ACC,GL):
    P=bpy.ops.mesh
    if role=='l1desk':   # headset
        P.primitive_torus_add(major_radius=.32,minor_radius=.03,major_segments=48,minor_segments=8,location=(0,0,.5),rotation=(math.radians(90),0,0)); t=obj(bpy.context.object,'Band',ACC)
        bm=bmesh.new(); bm.from_mesh(t.data); bmesh.ops.delete(bm,geom=[v for v in bm.verts if v.co.z<0],context='VERTS'); bm.to_mesh(t.data); bm.free()
        for sx in (-1,1): P.primitive_cylinder_add(radius=.1,depth=.08,location=(sx*.32,0,.5),rotation=(0,math.radians(90),0)); obj(bpy.context.object,f'Cup{sx}',ACC)
    elif role=='identity':  # keyhole badge
        P.primitive_cylinder_add(vertices=6,radius=.2,depth=.05,location=(0,.42,.0),rotation=(math.radians(90),0,0)); b=obj(bpy.context.object,'Badge',ACC); bevel(b,.01,2)
        P.primitive_uv_sphere_add(radius=.05,location=(0,.46,.03)); obj(bpy.context.object,'Key',GL)
        P.primitive_cube_add(size=1,location=(0,.46,-.05)); k=obj(bpy.context.object,'Stem',GL); k.scale=(.03,.02,.1)
    elif role=='endpoint':  # laptop
        P.primitive_cube_add(size=1,location=(0,0,.5)); b=obj(bpy.context.object,'LapBase',BODY); b.scale=(.5,.35,.04); bevel(b,.015,2)
        P.primitive_cube_add(size=1,location=(0,-.17,.67),rotation=(math.radians(-15),0,0)); s=obj(bpy.context.object,'Screen',ACC); s.scale=(.5,.03,.32); bevel(s,.015,2)
        P.primitive_cube_add(size=1,location=(0,-.145,.67),rotation=(math.radians(-15),0,0)); g=obj(bpy.context.object,'ScreenGlow',GL); g.scale=(.44,.01,.26)
    elif role=='network':  # dish
        P.primitive_cylinder_add(radius=.02,depth=.35,location=(0,0,.5)); obj(bpy.context.object,'Mast',ACC)
        P.primitive_cone_add(vertices=24,radius1=.3,radius2=.02,depth=.14,location=(0,0,.72)); d=obj(bpy.context.object,'Dish',ACC); shade(d)
        P.primitive_uv_sphere_add(radius=.05,location=(0,0,.82)); obj(bpy.context.object,'Feed',GL)
        for i in range(3):
            P.primitive_torus_add(major_radius=.12+i*.1,minor_radius=.008,major_segments=32,minor_segments=6,location=(0,0,.95+i*.0)); w=obj(bpy.context.object,f'Wave{i}',GL)
            spin(w,2,frames=96+i*20)
    elif role=='secops':  # shield + spikes
        for i in range(6):
            a=i*math.pi/3; P.primitive_cone_add(vertices=8,radius1=.05,depth=.2,location=(math.cos(a)*.52,math.sin(a)*.52,0),rotation=(0,math.radians(90),a)); obj(bpy.context.object,f'Spike{i}',ACC)
        P.primitive_cylinder_add(vertices=6,radius=.18,depth=.04,location=(0,.45,.1),rotation=(math.radians(90),0,0)); s=obj(bpy.context.object,'Shield',ACC); bevel(s,.01,2)
    elif role=='assets':  # crates
        for i,(x,y,z,sz) in enumerate(((0,0,.5,.25),(.22,.05,.45,.17),(-.2,.0,.43,.15))):
            P.primitive_cube_add(size=1,location=(x,y,z)); c=obj(bpy.context.object,f'Crate{i}',ACC if i!=1 else BODY); c.scale=(sz,sz,sz); bevel(c,.02,2)
    elif role=='verifier':  # magnifier
        P.primitive_torus_add(major_radius=.17,minor_radius=.025,major_segments=40,minor_segments=8,location=(0,.0,.62),rotation=(math.radians(90),0,0)); obj(bpy.context.object,'Lens',ACC)
        P.primitive_cylinder_add(vertices=24,radius=.15,depth=.01,location=(0,0,.62),rotation=(math.radians(90),0,0)); obj(bpy.context.object,'LensGlass',mat('Glass',(.6,.95,1),0,.04,(.1,.6,.7),.4,.4))
        P.primitive_cylinder_add(radius=.02,depth=.22,location=(.14,0,.45),rotation=(0,math.radians(40),0)); obj(bpy.context.object,'Handle',ACC)
    elif role=='monitor':  # radar sweep
        P.primitive_cylinder_add(radius=.28,depth=.02,location=(0,0,.5)); d=obj(bpy.context.object,'Radar',BODY)
        P.primitive_cube_add(size=1,location=(.14,0,.52)); s=obj(bpy.context.object,'Sweep',GL); s.scale=(.28,.015,.01)
        e=bpy.data.objects.new('SweepPivot',None); bpy.context.collection.objects.link(e); e.location=(0,0,.52); s.parent=e; s.location=(.14,0,0); spin(e,2,frames=64)
    elif role=='human-tech':  # wrench
        P.primitive_cylinder_add(vertices=6,radius=.1,depth=.04,location=(0,0,.72),rotation=(math.radians(90),0,0)); h=obj(bpy.context.object,'WrenchHead',ACC); bevel(h,.01,2)
        P.primitive_cube_add(size=1,location=(0,0,.52)); s=obj(bpy.context.object,'WrenchShaft',ACC); s.scale=(.05,.03,.34); bevel(s,.01,2)
for role in ROLE:
    reset(); B,A,G=base(role); acc(role,B,A,G); export(f'/tmp/hd2/public/agent_{role}.glb')
# ---- hero core
reset()
BODY=mat('Body',(.16,.38,.46),.7,.25,(.02,.12,.15),1,coat=1)
core=obj((bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=4,radius=.5),bpy.context.object)[1],'Core',mat('Glow',(.1,.9,.8),0,.2,(.18,.95,.85),4)); shade(core)
shell=obj((bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2,radius=.85),bpy.context.object)[1],'Shell',mat('Glass',(.7,1,1),0,.04,(.1,.5,.6),.15,.25))
bm=bmesh.new(); bm.from_mesh(shell.data); bmesh.ops.inset_individual(bm,faces=bm.faces,thickness=.07,depth=.02); bm.to_mesh(shell.data); bm.free(); shade(shell)
# hex plates on the shell
import random; random.seed(3)
for i in range(46):
    v=Vector((random.gauss(0,1),random.gauss(0,1),random.gauss(0,1))).normalized()
    bpy.ops.mesh.primitive_cylinder_add(vertices=6,radius=.1+random.random()*.05,depth=.04,location=v*.92); p=obj(bpy.context.object,f'Plate{i}',BODY if i%3 else bpy.data.materials['Glow'])
    p.rotation_mode='QUATERNION'; p.rotation_quaternion=Vector((0,0,1)).rotation_difference(v); bevel(p,.008,2)
for i,(r,tilt) in enumerate(((1.1,0),(1.35,math.radians(60)),(1.6,math.radians(-60)))):
    bpy.ops.mesh.primitive_torus_add(major_radius=r,minor_radius=.03,major_segments=120,minor_segments=12); t=obj(bpy.context.object,f'Ring{i}',BODY if i else bpy.data.materials['Glow']); shade(t); bevel(t,.005,1)
    e=bpy.data.objects.new(f'Spin{i}',None); bpy.context.collection.objects.link(e); e.rotation_euler=(tilt,0,0); t.parent=e
    spin(t,2,frames=96,turns=1 if i%2==0 else -1)
    # satellite on each ring
    bpy.ops.mesh.primitive_uv_sphere_add(radius=.08,location=(r,0,0)); sat=obj(bpy.context.object,f'Sat{i}',bpy.data.materials['Glow']); shade(sat); sat.parent=t
export('/tmp/hd2/public/core2.glb')
