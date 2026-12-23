import sys; sys.path.insert(0, __import__('os').path.dirname(__import__('os').path.abspath(__file__)))
import bpy; bpy.ops.wm.read_factory_settings(use_empty=True)
from rooms import *; import time; t=time.time()
import random; random.seed(1); G=living(); print('living',time.time()-t)
for f in (room_a,room_b,room_c): S,P=f(); G[f.__name__]=S; G[f.__name__+'_plants']=P; print(f.__name__,time.time()-t)
for k,v in G.items():
    tr={o.name:sum(len(p.vertices)-2 for p in o.data.polygons) for o in v}; print('GROUP',k,sum(tr.values()),tr)
    for o in v: o['group']=k
bpy.ops.wm.save_as_mainfile(filepath=sys.argv[-1])
