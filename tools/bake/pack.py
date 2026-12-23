"""Exports the rooms for the site. blender -b -P pack.py -- <scene.blend> <bake dir> <out dir>"""
import sys, os, json, numpy as np; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy; from light import *
blend, src, out = sys.argv[sys.argv.index('--') + 1:][:3]; bpy.ops.wm.open_mainfile(filepath=blend); sc = bpy.context.scene
raw = lambda n: np.load(f'{src}/{n}.npy').astype(np.float32)
def fill(a, w):
    """Replaces texels no light could reach (gaps between islands, skin pressed against a neighbour) with the light around them."""
    if min(a.shape[:2]) < 4: return (a * w).sum((0, 1), keepdims=True) / max(w.sum(), 1e-6) + 0 * a
    H_, W_ = a.shape[:2]; pad = ((0, H_ % 2), (0, W_ % 2), (0, 0)); a = np.pad(a, pad, 'edge'); w = np.pad(w, pad, 'edge')
    h, k = a.shape[0] // 2, a.shape[1] // 2; aw = (a * w).reshape(h, 2, k, 2, -1).mean((1, 3)); ww = w.reshape(h, 2, k, 2, 1).mean((1, 3))
    up = fill(aw / np.maximum(ww, 1e-6), np.minimum(1, ww * 4)).repeat(2, 0).repeat(2, 1); return (a * w + up * (1 - w))[:H_, :W_]
def load(n):
    a = raw(n); key = {'eve': 'day'}.get(n.split('_')[-1]); ref = raw(n.replace('_eve', '_day')) if key else a
    if n.startswith('probe'): return a
    v = ref[..., :1] if not n.startswith('room') else ref.mean(-1, keepdims=True); lit = np.median(v[v > .02]); w = np.clip((v / lit - .03) / .12, 0, 1)
    return fill(a, w * w * (3 - 2 * w))
# light is stored as a square root, which keeps shadows smooth in 8 bits
def ceiling(names, ch, pc, cap): return float(min(cap, max(np.percentile(load(n)[..., ch], pc) for n in names)))
fam = ['walls', 'floor', 'living', 'rug']
SA = [ceiling([f'{n}_day' for n in fam] + ['walls_bare', 'floor_bare'], c, 99.9, k) for c, k in ((0, 3), (1, 3), (2, 2))]; SB = [ceiling([f'{n}_eve' for n in fam], c, 99.9, 6) for c in range(3)]
SR = [ceiling([f'room_{r}'], slice(None), 99.9, 6) for r in 'abc']
rng = np.random.default_rng(1)
def write(name, a, s):
    a = np.sqrt(np.clip(a / np.array(s, np.float32), 0, 1)); h, w = a.shape[:2]; a = np.round(np.clip(a * 255 + rng.random((h, w, 1)) - .5, 0, 255)) / 255
    im = bpy.data.images.new(name, w, h, alpha=False); im.colorspace_settings.name = 'Non-Color'; im.pixels.foreach_set(np.dstack([a, np.ones((h, w))]).astype(np.float32).ravel()); im.filepath_raw = f'{out}/{name}.png'; im.file_format = 'PNG'; im.save()
bare = {'walls': SA[:2] + [SA[1]], 'floor': SA[:2] + [SA[1]]}
for n in fam: write(f'{n}_day', load(f'{n}_day'), SA); write(f'{n}_eve', load(f'{n}_eve'), SB)
for n, s in bare.items(): write(f'{n}_bare', load(f'{n}_bare'), s)
solo = raw('living_bare'); w = np.clip((solo[..., :1] - .04) / .12, 0, 1); full_ = load('living_day')[..., [0, 1, 1]]; write('living_bare', solo * w + full_ * (1 - w), SA[:2] + [SA[1]])
for r, s in zip('abc', SR): write(f'room_{r}', load(f'room_{r}'), [s] * 3)

# reflections: five views of the rooms, each blurred for four degrees of polish, in one picture
W, H = 256, 128; yy, xx = np.mgrid[0:H, 0:W]; lat, lon = ((yy + .5) / H - .5) * np.pi, ((xx + .5) / W - .5) * 2 * np.pi
D = np.dstack([np.cos(lat) * np.sin(lon), np.sin(lat), -np.cos(lat) * np.cos(lon)]).reshape(-1, 3).astype(np.float32); area = np.cos(lat).reshape(-1).astype(np.float32)
def blur(a, power):
    s = a.reshape(H // 2, 2, W // 2, 2, 3).mean((1, 3)); y, x = np.mgrid[0:H // 2, 0:W // 2]; la, lo = ((y + .5) / (H // 2) - .5) * np.pi, ((x + .5) / (W // 2) - .5) * 2 * np.pi
    d = np.dstack([np.cos(la) * np.sin(lo), np.sin(la), -np.cos(la) * np.cos(lo)]).reshape(-1, 3).astype(np.float32); ar = np.cos(la).reshape(-1).astype(np.float32); v = s.reshape(-1, 3); r = np.empty((H * W, 3), np.float32)
    for i in range(0, H * W, 2048): w = np.exp((D[i:i + 2048] @ d.T - 1) * power) * ar; r[i:i + 2048] = (w @ v) / w.sum(1, keepdims=True)
    return r.reshape(H, W, 3)
rows = []
for n in ('day', 'eve', 'a', 'b', 'c'):
    a = np.minimum(load('probe_' + n), 14).reshape(H, 2, W, 2, 3).mean((1, 3)); rows.append(np.hstack([a, blur(a, 90), blur(a, 18), blur(a, 4)]))
SP = 8.0; write('probes', np.vstack(rows), [SP] * 3)

ATLAS = {'art_0': 0, 'art_1': 1, 'art_2': 2}
CLOTH = ('rust', 'kota', 'ochre', 'throw', 'sheet', 'linen', 'rust_wash', 'wool', 'jute')
SOLID = dict(pages=.95, paper_cover=.8, ink=.8, cord=.6, glaze_white=.32, glaze_kota=.34, glaze_rust=.4, glaze_ink=.32, clay=.85, soil=1, bark=.95, stem=.9, dryleaf=.8, mount=.95, paint_a=.6, globe=.3)
V = np.load(f'{src}/plants.npz')
def finish(o):
    me = o.data; mats = [m.name for m in me.materials]; n = len(me.vertices); tint = np.ones((len(me.loops), 4), np.float32); uv = me.uv_layers['UVMap'].data
    for p in me.polygons:
        m = mats[p.material_index]; book = o.name.startswith('books') and m in ('rust', 'kota', 'ochre')
        for l in p.loop_indices:
            if m in ATLAS: uv[l].uv = ((uv[l].uv[0] + ATLAS[m]) / 3, uv[l].uv[1])
            if m in CLOTH or m in SOLID: tint[l] = (*lin(COL[m]), .8 if book else SOLID.get(m, .95))
    a = me.attributes.new('_TINT', 'FLOAT_COLOR', 'CORNER'); a.data.foreach_set('color', tint.ravel())
    for i, m in enumerate(mats):
        book = o.name.startswith('books') and m in ('rust', 'kota', 'ochre')
        me.materials[i] = mat('art' if m in ATLAS else 'solid' if m in SOLID or book else 'cloth' if m in CLOTH else m)
    if o.name + '_a' in V:
        for k, s in (('a', SA), ('b', SB)):
            if o.name + '_' + k not in V: continue
            room = o['group'][5] if o['group'].startswith('room') else None; s = [SR['abc'.index(room)]] * 3 if room else s
            c = np.sqrt(np.clip(V[f'{o.name}_{k}'] / np.array(s), 0, 1)).astype(np.float32); t = me.attributes.new('_L' + k.upper(), 'FLOAT_VECTOR', 'POINT'); t.data.foreach_set('vector', c.ravel())
        me.uv_layers.remove(me.uv_layers['LM']) if 'LM' in me.uv_layers else None
        for c in [c.name for c in me.color_attributes if c.name in 'des']: me.color_attributes.remove(me.color_attributes[c])
def dedupe(o):
    """Merges slots that now share a material, so each is one draw."""
    me = o.data; names = [m.name for m in me.materials]; uniq = list(dict.fromkeys(names)); idx = [uniq.index(names[p.material_index]) for p in me.polygons]
    me.materials.clear(); [me.materials.append(mat(u)) for u in uniq]; me.polygons.foreach_set('material_index', idx)
G = {}
for o in list(sc.objects):
    if o.type == 'MESH' and 'group' in o: finish(o); G.setdefault(o['group'], []).append(o)
def merge(name, objs, pivot):
    active(*objs)
    if len(objs) > 1: bpy.ops.object.join()
    o = objs[0]; o.name = o.data.name = name; bpy.ops.object.transform_apply(location=True, rotation=True, scale=True); dedupe(o); p = pivot; o['pivot'] = [round(p.x, 4), round(p.z, 4), round(-p.y, 4)]; return o
SETS = {'lamp': 'lamp_', 'pendant': 'pendant', 'sconce': 'sconce', 'frames': 'frame_', 'curtains': ('curtain', 'rod')}
L = {o.name: o for o in G['living']}; final = []
for n, pre in SETS.items(): objs = [L.pop(k) for k in list(L) if k.startswith(pre)]; final.append(merge(n, objs, objs[0].matrix_world.translation.copy()))
for g in ('walls', 'floor', 'rug', 'living_plants'): L.update({o.name: o for o in G[g]})
for n, o in list(L.items()): final.append(merge(n, [o], o.matrix_world.translation.copy()))
rooms = []
for r in 'abc':
    ps = G[f'room_{r}_plants']; rooms.append(merge(f'room_{r}', G[f'room_{r}'], Vector())); rooms += [merge(f'plants_{r}', ps, Vector())]
def export(path, objs):
    for m in bpy.data.materials: m.use_nodes = False
    active(*objs); bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', use_selection=True, export_yup=True, export_apply=True, export_materials='EXPORT', export_image_format='NONE', export_attributes=True, export_extras=True, export_animations=False, export_normals=True, export_tangents=False, export_vertex_color='NONE')
export(f'{out}/living.glb', final); export(f'{out}/rooms.glb', rooms)
json.dump(dict(day=SA, eve=SB, rooms=SR, probe=SP), open(f'{out}/light.json', 'w')); print('PACKED', SA, SB, SR)
