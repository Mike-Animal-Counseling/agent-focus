"""Blender 5.3 --background --factory-startup --python art/studio.py"""
import bpy as b, math as m
from mathutils import Vector
from pathlib import Path
out=Path(__file__).resolve().parents[1]/'internal'/'deck'/'web'
out.mkdir(exist_ok=True,parents=True)
s=b.context.scene
s.render.engine='CYCLES'
s.cycles.samples=24
s.cycles.use_denoising=True
s.render.resolution_x=s.render.resolution_y=900
s.render.resolution_percentage=100
s.render.film_transparent=True
s.view_settings.view_transform='AgX'
s.view_settings.look='AgX - Medium High Contrast'
s.world.color=(.38,.42,.55)
def mat(hex,metal=0,rough=.28,glow=0):
    a=b.data.materials.new(hex)
    a.use_nodes=True
    p=a.node_tree.nodes.get('Principled BSDF').inputs
    col=tuple((v/255)**2.2 for v in bytes.fromhex(hex))+(1,)
    for k,v in [('Base Color',col),('Metallic',metal),('Roughness',rough),('Coat Weight',.25),('Emission Color',col),('Emission Strength',glow)]:
        p[k].default_value=v
    return a
milk=mat('fff4d8')
ink=mat('181831',.35)
glass=mat('10142a',.6,.15)
red=mat('ff4314',.25)
sun=mat('ffac05',.22)
blue=mat('4834ff',.25)
ice=mat('64fff2',.12,.18,2)
silver=mat('c2d3ee',.95,.19)
pink=mat('ff4371',.15)
mint=mat('1ee1ae',.24)
X=(m.pi/2,0,0)
Y=(0,m.pi/2,0)
def finish(c,r,rot):
    o=b.context.object
    o.rotation_euler=rot
    o.data.materials.append(c)
    for p in o.data.polygons:p.use_smooth=True
    if r:
        q=o.modifiers.new('Radius','BEVEL')
        q.width=r
        q.segments=8
        o.modifiers.new('Smooth','WEIGHTED_NORMAL')
    return o
def box(p,d,c,r=.1,rot=(0,0,0)):
    b.ops.mesh.primitive_cube_add(size=1,location=p)
    b.context.object.dimensions=d
    b.ops.object.transform_apply(location=False,rotation=False,scale=True)
    return finish(c,r,rot)
def orb(p,d,c):
    b.ops.mesh.primitive_uv_sphere_add(segments=64,ring_count=32,location=p)
    b.context.object.scale=d if type(d)==tuple else (d,)*3
    return finish(c,0,(0,0,0))
def disc(p,r,h,c,rot=X):
    b.ops.mesh.primitive_cylinder_add(vertices=96,radius=r,depth=h,location=p)
    return finish(c,min(.045,h*.28),rot)
def ring(p,r,t,c,rot=X):
    b.ops.mesh.primitive_torus_add(major_radius=r,minor_radius=t,major_segments=96,minor_segments=20,location=p)
    finish(c,0,rot)
def reset():
    b.ops.object.select_all(action='SELECT')
    b.ops.object.delete()
    for pos,power,size,color in [((-4,-4,6),720,4,(1,.9,.78)),((3,2,4),1100,3,(.65,.85,1)),((5,-3,0),300,2,(.7,.63,1)),((-3,2,-1),500,2,(1,.38,.2))]:
        b.ops.object.light_add(type='AREA',location=pos)
        o=b.context.object
        o.data.energy=power
        o.data.size=size
        o.data.color=color
        o.rotation_euler=(-Vector(pos)).to_track_quat('-Z','Y').to_euler()
def render(name,scale,angle=4,z=3):
    b.ops.object.camera_add(location=(angle,-10,z))
    o=s.camera=b.context.object
    o.data.type='ORTHO'
    o.data.ortho_scale=scale
    o.rotation_euler=(-o.location).to_track_quat('-Z','Y').to_euler()
    o.rotation_euler.rotate_axis('Z',-.11)
    base=o.location.copy()
    if not (out/(name+'.png')).exists():
        s.render.image_settings.file_format='PNG'
        s.render.resolution_percentage=100
        s.cycles.samples=24
        s.render.filepath=str(out/(name+'.png'))
        b.ops.render.render(write_still=True)
    s.render.image_settings.file_format='WEBP'
    s.render.image_settings.quality=94
    s.render.resolution_percentage=68
    s.cycles.samples=12
    for i in range(-10,11):
        a=i*.054
        o.location=(base.x*m.cos(a)-base.y*m.sin(a),base.y*m.cos(a)+base.x*m.sin(a),base.z)
        o.rotation_euler=(-o.location).to_track_quat('-Z','Y').to_euler()
        o.rotation_euler.rotate_axis('Z',-.11)
        s.render.filepath=str(out/(name+str(i+10)+'.webp'))
        if Path(s.render.filepath).exists():continue
        b.ops.render.render(write_still=True)
def face(y,z):
    for i in [-1,1]:
        orb((i*.36,y,z),(.083,.05,.19),ice)
        for j in range(3):box((i*(.56+j*.075),y,z-.2),(.039,.035,.09),pink,.016,(0,.28,0))
    for j in range(-3,4):orb((j*.036,y,z-.18+j*j*.006),.03,ice)
reset()
ring((0,0,.16),1.23,.105,ink)
ring((0,0,.22),1.26,.055,silver)
box((0,0,-.12),(2.42,1.65,1.92),sun,.49)
box((0,-.61,-.1),(2.19,.62,1.53),red,.3)
box((0,-.7,-.1),(2.11,.54,1.45),ink,.265)
box((0,-.79,-.1),(1.95,.45,1.29),glass,.22)
face(-1.02,-.04)
for i in [-1,1]:
    for x,r,h,c in [(1.19,.62,.32,ink),(1.36,.55,.15,silver),(1.47,.5,.21,red),(1.58,.36,.06,sun),(1.62,.23,.06,ink)]:
        disc((x*i,0,-.14),r,h,c,Y)
    ring((1.66*i,0,-.14),.16,.026,ice,Y)
    orb((i*.64,-.18,-1.04),(.39,.55,.27),milk)
for j in range(5):box((.42+j*.099,-.22,.84),(.05,.38,.025),ink,.012)
render('beat',4.05,5,3.5)
reset()
box((0,0,0),(2.2,.76,3.04),blue,.29)
box((0,-.14,.04),(2.17,.6,2.98),milk,.24)
box((0,-.44,.54),(1.86,.16,1.49),ink,.079)
box((0,-.51,.54),(1.6,.1,1.19),glass,.05)
face(-.57,.59)
for a in [0,m.pi/2]:box((-.55,-.51,-.68),(.74,.18,.24),ink,.06,(0,a,0))
for j in range(2):
    for y,r,c in [(-.45,.21,silver),(-.53,.165,[pink,red][j])]:disc((.29+j*.45,y,-.8+j*.25),r,.14,c)
for j in range(5):box((.26+j*.13,-.44,-1.24),(.064,.03,.22),ink,.015,(0,-.3,0))
disc((-.66,0,1.54),.16,.1,sun,(0,0,0))
render('play',3.91,-4)
reset()
box((0,0,0),(3,1.35,2.03),mint,.33)
box((0,0,.59),(3.02,1.37,.96),milk,.27)
box((-.52,0,1.05),(1,.78,.46),ink,.13)
box((-.52,-.39,1.05),(.8,.11,.28),ice,.05)
disc((.87,0,1.11),.29,.2,red,(0,0,0))
for y,r,c in [(-.7,.94,ink),(-.81,.89,silver),(-.93,.81,ink),(-1.05,.76,red),(-1.12,.7,ink),(-1.19,.59,glass)]:
    disc((.22,y,-.12),r,.18,c)
ring((.22,-1.28,-.12),.48,.032,silver)
orb((.22,-1.28,-.12),(.4,.15,.4),glass)
disc((-1.09,-.71,.58),.175,.13,sun)
render('snap',4.3,5)
reset()
box((0,0,0),(2.48,2.48,2.48),pink,.46)
for i in [-1,1]:
    for j in [-1,1]:
        disc((i*.58,-1.24,j*.58),.238,.06,milk)
        disc((1.24,i*.59,j*.59),.222,.06,milk,Y)
    disc((1.24,0,i*.59),.222,.06,milk,Y)
    disc((i*.55,i*.55,1.24),.24,.06,milk,(0,0,0))
disc((0,-1.24,0),.24,.06,milk)
render('dice',4.65,6,7)
