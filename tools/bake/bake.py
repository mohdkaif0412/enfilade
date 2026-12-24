"""Bakes light for the web. blender -b -P bake.py -- <scene.blend> <out dir> <job,job,...> [size]
Living-room light is kept neutral and split into layers, one per colour channel, so the site can blend day into evening,
switch lamps on one at a time and swap any wall, floor or sofa colour."""
import sys, os, json, numpy as np; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy; from light import *
blend, out, jobs = sys.argv[sys.argv.index('--') + 1:][:3]; K = float(os.environ.get('K', 1))
bpy.ops.wm.open_mainfile(filepath=blend); sc = bpy.context.scene
grp = {}
for o in list(sc.objects):
    if 'group' not in o: continue
    if 'bulb' in o.name: bpy.data.objects.remove(o); continue  # the lamps are lights here; a bulb would only shade itself
    grp.setdefault(o['group'], []).append(o)
lights(); block_ = blockers(); gpu(int(os.environ.get('SPP', 384)))
R, G, B3 = (1, 0, 0), (0, 1, 0), (0, 0, 1)
def tint(**k):
    for n, c in k.items(): L[n].data.color = c
def joined(objs, name):
    """One copy of a whole group, so it bakes in a single pass."""
    cs = []
    for o in objs:
        c = o.copy(); c.data = o.data.copy(); sc.collection.objects.link(c); cs.append(c)
    active(*cs)
    if len(cs) > 1: bpy.ops.object.join()
    cs[0].name = name; return cs[0]
def target(o, image, attr=None):
    for m in o.data.materials:
        n = m.node_tree.nodes.get('TARGET') or m.node_tree.nodes.new('ShaderNodeTexImage'); n.name = 'TARGET'; n.image = image; m.node_tree.nodes.active = n
def bake(o, w, h, layer):
    im = bpy.data.images.new('bake', w, h, float_buffer=True, alpha=True); im.colorspace_settings.name = 'Non-Color'; target(o, im)
    o.data.uv_layers.active = o.data.uv_layers[layer]; active(o)
    bpy.ops.object.bake(type='DIFFUSE', pass_filter={'DIRECT', 'INDIRECT'}, margin=5, margin_type='EXTEND', use_clear=True)
    a = np.empty(w * h * 4, np.float32); im.pixels.foreach_get(a); bpy.data.images.remove(im); return denoise(a.reshape(h, w, 4))
def denoise(a):
    h, w = a.shape[:2]; im = bpy.data.images.new('dn', w, h, float_buffer=True, alpha=True); im.colorspace_settings.name = 'Non-Color'; b = a.copy(); b[..., 3] = 1; im.pixels.foreach_set(b.ravel()); im.update()
    s = bpy.data.scenes.new('dn'); s.render.resolution_x, s.render.resolution_y, s.render.resolution_percentage = w, h, 100; s.use_nodes = True; nt = s.node_tree; nt.nodes.clear()
    i = nt.nodes.new('CompositorNodeImage'); i.image = im; d = nt.nodes.new('CompositorNodeDenoise'); d.use_hdr = True; c = nt.nodes.new('CompositorNodeComposite'); nt.links.new(i.outputs[0], d.inputs[0]); nt.links.new(d.outputs[0], c.inputs[0])
    s.view_settings.view_transform = 'Raw'; s.render.image_settings.file_format = 'OPEN_EXR'; s.render.image_settings.color_depth = '32'; f = f'{out}/_dn_{os.getpid()}.exr'; s.render.filepath = f
    bpy.ops.render.render(write_still=True, scene=s.name); r = bpy.data.images.load(f, check_existing=False); r.colorspace_settings.name = 'Non-Color'; q = np.empty(w * h * 4, np.float32); r.pixels.foreach_get(q)
    bpy.data.images.remove(r); bpy.data.images.remove(im); bpy.data.scenes.remove(s); os.remove(f); return q.reshape(h, w, 4)
def save(name, a): os.path.exists(f'{out}/raw_{name}.npy') and os.remove(f'{out}/raw_{name}.npy'); np.save(f'{out}/{name}.npy', a[..., :3].astype(np.float16)); print('BAKED', name, a.shape, 'p50', np.percentile(a[..., :3], 50, axis=(0, 1)).round(3), 'p99.8', np.percentile(a[..., :3], 99.8, axis=(0, 1)).round(2), flush=True)
def hide(names, v=True):
    for g in names:
        for o in grp.get(g, []): o.hide_render = v
def verts(o, w):
    """Light stored on vertices, for leaves."""
    at = o.data.color_attributes.new(w, 'FLOAT_COLOR', 'POINT'); o.data.color_attributes.active_color = at; active(o); sc.render.bake.target = 'VERTEX_COLORS'
    bpy.ops.object.bake(type='DIFFUSE', pass_filter={'DIRECT', 'INDIRECT'}); sc.render.bake.target = 'IMAGE_TEXTURES'
    a = np.empty(len(o.data.vertices) * 4, np.float32); at.data.foreach_get('color', a); return a.reshape(-1, 4)[:, :3]
ALLR = ['room_a', 'room_b', 'room_c', 'room_a_plants', 'room_b_plants', 'room_c_plants']
def day(): only(*LIVING_DAY); tint(sky=R, fill=R, archday=R, sun=G); hide(ALLR)
def eve(): only(*LIVING_EVE); tint(pendant=R, floorlamp=G, sconce=B3, spill=B3); hide(ALLR)
z = lambda v: int(v * K)
for j in jobs.split(','):
    shade(not j.startswith('room')); hide(grp, False); hide(['rug'], False)
    if j == 'floor':
        f = grp['floor'][0]; w, h = z(1152), z(1008)
        day(); hide(['rug']); a = bake(f, w, h, 'UVMap')
        window = [o for o in grp['living'] if o.name == 'window']; hide(['living', 'living_plants']); c = bake(f, w, h, 'UVMap')
        for o in window: o.hide_render = False
        d = bake(f, w, h, 'UVMap'); c[..., 2] = d[..., 1]; hide(['living', 'living_plants'], False)
        eve(); tint(spill=B3); L['spill'].hide_render = True; e = bake(f, w, h, 'UVMap'); only('spill'); s = bake(f, w, h, 'UVMap'); a[..., 2] = s[..., 2]
        save('floor_day', a); save('floor_bare', c); save('floor_eve', e)
    elif j in ('walls', 'living', 'rug'):
        o = joined(grp[j], 'bk_' + j); hide([j]); n = {'walls': 1024, 'living': 1024, 'rug': 512}[j]; n = z(n)
        if j == 'walls': hide(['floor'], False)
        day(); hide([j]); a = bake(o, n, n, 'LM'); eve(); hide([j]); L['spill'].hide_render = True; e = bake(o, n, n, 'LM'); only('spill'); s = bake(o, n, n, 'LM'); a[..., 2] = s[..., 2]; save(j + '_day', a); save(j + '_eve', e)
        if j == 'walls':
            day(); hide(['living', 'living_plants', 'rug', 'walls']); c = bake(o, n, n, 'LM')
            for q in grp['living']: q.hide_render = q.name != 'window'
            d = bake(o, n, n, 'LM'); c[..., 2] = d[..., 1]; save('walls_bare', c)
        bpy.data.objects.remove(o)
    elif j == 'solo':
        # the large pieces before cushions, books and lamps cast anything on them
        late = ('sofa_pillow', 'sofa_throw', 'books', 'pot', 'bowl', 'lamp', 'pendant', 'vase', 'plant'); keep = [o for o in grp['living'] if not o.name.startswith(late)]
        o = joined(keep, 'bk_solo'); day(); hide(['living', 'living_plants']); a = bake(o, z(1024), z(1024), 'LM'); a[..., 2] = a[..., 1]; save('living_bare', a); bpy.data.objects.remove(o)
    elif j in ('room_a', 'room_b', 'room_c'):
        only(*ROOMS); hide(['walls', 'floor', 'living', 'living_plants', 'rug']); o = joined(grp[j], 'bk'); hide([j]); a = bake(o, z(1024), z(1024), 'LM'); save(j, a); bpy.data.objects.remove(o)
    elif j == 'plants':
        res = {}
        for o in grp['living_plants']:
            shade(True); day(); a = verts(o, 'd'); eve(); L['spill'].hide_render = True; e = verts(o, 'e'); only('spill'); s = verts(o, 's'); a[:, 2] = s[:, 2]; res[o.name + '_a'] = a; res[o.name + '_b'] = e
        shade(False); hide(grp, False); only(*ROOMS); hide(['walls', 'floor', 'living', 'living_plants', 'rug'])
        for r in 'abc':
            for o in grp[f'room_{r}_plants']: res[o.name + '_a'] = verts(o, 'd')
        np.savez(f'{out}/plants.npz', **res); print('BAKED plants', {k: (len(v), v.max().round(2), np.median(v).round(2)) for k, v in res.items()})
    elif j == 'probes':
        # what polished things reflect: the room seen from its middle, by day, by evening, and each room beyond
        c = bpy.data.cameras.new('p'); c.type = 'PANO'; c.panorama_type = 'EQUIRECTANGULAR'; co = bpy.data.objects.new('p', c); sc.collection.objects.link(co); sc.camera = co; co.rotation_euler = (math.pi / 2, 0, 0)
        sc.render.resolution_x, sc.render.resolution_y = 512, 256; sc.cycles.samples = 256; sc.view_settings.view_transform = 'Raw'; sc.render.image_settings.file_format = 'OPEN_EXR'; shade(False)
        win = quad((-LW / 2 - .3, WY0, WZ1), (-LW / 2 - .3, WY0, WZ0), (-LW / 2 - .3, WY1, WZ0), (-LW / 2 - .3, WY1, WZ1), 'pane'); w2 = quad((AX - 1.2, 0, C[1] - .4), (AX + 1.2, 0, C[1] - .4), (AX + 1.2, 2.8, C[1] - .4), (AX - 1.2, 2.8, C[1] - .4), 'pane'); m = mat('pane'); m.use_nodes = True; m.node_tree.nodes.clear(); em = m.node_tree.nodes.new('ShaderNodeEmission'); ou = m.node_tree.nodes.new('ShaderNodeOutputMaterial'); m.node_tree.links.new(em.outputs[0], ou.inputs[0])
        for q in (win, w2): q.visible_diffuse = q.visible_shadow = False
        tint(sky=(.86, .94, 1), fill=(1, .97, .92), archday=(1, .97, .9), sun=(1, .93, .8), pendant=(1, .66, .36), floorlamp=(1, .66, .36), sconce=(1, .66, .36), spill=(1, .8, .6))
        def shot(name, at, p, col):
            co.location = B(at); em.inputs[1].default_value = p; em.inputs[0].default_value = (*col, 1); sc.render.filepath = f'{out}/{name}.exr'; bpy.ops.render.render(write_still=True); im = bpy.data.images.load(sc.render.filepath, check_existing=False); a = np.empty(512 * 256 * 4, np.float32); im.pixels.foreach_get(a); a = a.reshape(256, 512, 4); np.save(f'{out}/{name}.npy', a[..., :3]); print('BAKED', name, a.max())
        hide(ALLR); only(*LIVING_DAY); shot('probe_day', (.2, 1.3, 1.2), 7, (.9, .96, 1)); only(*LIVING_EVE); shot('probe_eve', (.2, 1.3, 1.2), .22, (.4, .55, 1))
        hide(ALLR, False); only(*ROOMS)
        for r, zz in (('a', -4.4), ('b', -9), ('c', -13)): shot('probe_' + r, (AX + .2, 1.3, zz), 6, (.95, .97, 1))
