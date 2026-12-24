"""Evens out the light along sewn seams. blender -b -P mend.py -- <scene.blend> <light dir>
Piping is sunk into its cushion, so some texels lie inside the cloth and come out black; smoothing between texels then
draws dark specks along the seam. Each such texel takes the light of the visible cloth around it instead."""
import sys, os, numpy as np; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy; from mathutils import Vector, kdtree
blend, out = sys.argv[sys.argv.index('--') + 1:][:2]; bpy.ops.wm.open_mainfile(filepath=blend)
SOFT = ('sofa_seat', 'sofa_back', 'sofa_pillow', 'sofa_b', 'mattress', 'bedpillow'); WOOD = ('teak', 'oak', 'brass'); REACH = .04; DARK = .8; EDGE = 2.6
raw = lambda n: f'{out}/{n}.npy' if not os.path.exists(f'{out}/raw_{n}.npy') else f'{out}/raw_{n}.npy'
def texels(o, w, h, all=False):
    """Every texel the object touches, with the place and direction it stands for."""
    me = o.data; me.calc_loop_triangles(); uv = me.uv_layers['LM'].data; M = o.matrix_world; N = M.to_3x3(); P = {}
    wood = [m.name in WOOD for m in me.materials]
    for t in me.loop_triangles:
        if wood[t.material_index] and not all: continue
        a, b, c = (np.array(uv[l].uv) * (w, h) - .5 for l in t.loops); d = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1])
        if abs(d) < 1e-9: continue
        x0, y0 = np.floor(np.minimum(np.minimum(a, b), c) - EDGE).astype(int); x1, y1 = np.ceil(np.maximum(np.maximum(a, b), c) + EDGE).astype(int)
        p = [M @ me.vertices[v].co for v in t.vertices]; n = (N @ t.normal).normalized()
        for y in range(max(0, y0), min(h, y1 + 1)):
            for x in range(max(0, x0), min(w, x1 + 1)):
                v = ((x - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (y - a[1])) / d; q = ((b[0] - a[0]) * (y - a[1]) - (x - a[0]) * (b[1] - a[1])) / d; u = 1 - v - q; k = np.clip([u, v, q], 0, 1); k /= k.sum()
                r = np.hypot(*(a * k[0] + b * k[1] + c * k[2] - (x, y)))
                if r <= EDGE and (r, ) < P.get((y, x), (9, )): P[y, x] = (r, p[0] * k[0] + p[1] * k[1] + p[2] * k[2], n)
    return P
def mend(group, names):
    A = {n: np.load(raw(n)).astype(np.float32) for n in names}; h, w = A[names[0]].shape[:2]; O = {n: a.copy() for n, a in A.items()}
    for n in names:
        if not os.path.exists(f'{out}/raw_{n}.npy'): np.save(f'{out}/raw_{n}.npy', A[n].astype(np.float16))
    objs = [o for o in bpy.context.scene.objects if o.get('group') == group]; near_other = {}
    for o in objs:  # a texel belongs to whichever object lies closest to it
        for k, v in texels(o, w, h, True).items():
            if v[0] < near_other.get(k, (9, ))[0]: near_other[k] = (v[0], o.name)
    for o in objs:
        if not o.name.startswith(SOFT): continue
        P = {k: v for k, v in texels(o, w, h).items() if near_other[k][1] == o.name}; keys = list(P); kd = kdtree.KDTree(len(keys)); [kd.insert(P[k][1], i) for i, k in enumerate(keys)]; kd.balance()
        iy, ix = np.array(keys).T; nor = np.array([P[k][2] for k in keys]); key = A[names[0]][iy, ix]; key = key[:, 0] if group == 'living' else key.mean(1); fixed = 0
        for i, k in enumerate(keys):
            j = np.array([f[1] for f in kd.find_range(P[k][1], REACH)]); near = j[nor[j] @ nor[i] > .2]
            if len(near) < 4: near = j
            v = key[near]; m = np.quantile(v, .7)
            if key[i] < DARK * m:
                good = near[v >= .8 * m]; fixed += 1
                for n in names: O[n][iy[i], ix[i]] = A[n][iy[good], ix[good]].mean(0)
        print('MEND', group, o.name, len(keys), 'texels', fixed, 'refilled', flush=True)
    for n in names: np.save(f'{out}/{n}.npy', O[n].astype(np.float16))
mend('living', ['living_day', 'living_eve', 'living_bare'])
for r in 'abc': mend('room_' + r, ['room_' + r])
