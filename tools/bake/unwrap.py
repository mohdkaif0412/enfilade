import sys; sys.path.insert(0, __import__('os').path.dirname(__import__('os').path.abspath(__file__)))
import bpy; from lib import *
f=sys.argv[-1]; bpy.ops.wm.open_mainfile(filepath=f); G={}
for o in bpy.context.scene.objects: G.setdefault(o['group'],[]).append(o)
for g in ('walls','living','rug','room_a','room_b','room_c'):
    for o in G[g]:
        l=o.data.uv_layers.get('LM') or o.data.uv_layers.new(name='LM'); o.data.uv_layers.active=l
    active(*G[g]); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.uv.smart_project(angle_limit=1.15,island_margin=0.0,area_weight=0,correct_aspect=False,scale_to_bounds=False)
    bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.average_islands_scale(); bpy.ops.uv.pack_islands(rotate=True,margin_method='FRACTION',margin=.0025 if g!='walls' else .006,shape_method='AABB')
    bpy.ops.object.mode_set(mode='OBJECT'); 
    a=sum(p.area for o in G[g] for p in o.data.polygons); print('LM',g,'area',round(a,1),'m2')
    for o in G[g]: o.data.uv_layers.active=o.data.uv_layers['UVMap']
bpy.ops.wm.save_as_mainfile(filepath=f)
