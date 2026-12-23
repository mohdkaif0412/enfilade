"""Rooms, finishes and light for the project pictures. Builds on the furniture in tools/bake; same coordinates (x right, y up, z to the viewer)."""
import sys, os, math, random
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(os.path.dirname(HERE)); sys.path.insert(0, os.path.join(ROOT, 'tools/bake'))
import bpy
from lib import *; from furniture import *; from rooms import slab_with_holes, arch, quad, rug, plant, prune, skirting, drop
from light import lin, gpu, camera, COL
TEX, DRAWN, PUB = os.path.join(os.environ['ASSETS'], 'tex'), os.environ['DRAWN'], os.path.join(ROOT, 'public/textures')
P = math.pi

# finish: colour, roughness, picture, repeats per metre, how much of the picture's own colour to keep, relief, extras
def F(col, rough=.6, img=None, rep=1, keep=1, nor=None, bump=.5, **k): return dict(col=col, rough=rough, img=img, rep=rep, keep=keep, nor=nor, bump=bump, **k)
t = lambda n: f'{TEX}/{n}.jpg'; pub = lambda n: f'{PUB}/{n}.webp'
WOOD = dict(nor=t('teak_veneer_nor'), bump=.35, wood=1)
LINEN = dict(img=t('rough_linen_diff'), rep=2.6, keep=0, nor=t('rough_linen_nor'), bump=.7, sheen=.35, rough=.95)
PLASTER = dict(nor=t('clay_plaster_nor'), bump=.35, rough=.86, cloud=.055)
FIN = dict(
    teak=F('dcc4a8', .48, t('teak_veneer_diff'), 1.1, **WOOD), oak=F('fff6ea', .5, t('oak_veneer_01_diff'), .95, sat=.68, **WOOD), ash=F('fffaf0', .5, t('oak_veneer_01_diff'), .9, sat=.72, gain=1.3, **WOOD), walnut=F('8a6a58', .42, t('teak_veneer_diff'), 1.2, **WOOD),
    boards_oak=F('fff2e2', .42, t('oak_veneer_01_diff'), .9, sat=.62, **WOOD), boards_ash=F('fffaf2', .42, t('oak_veneer_01_diff'), .8, sat=.7, gain=1.35, **WOOD), boards_walnut=F('6d5143', .36, t('teak_veneer_diff'), 1.1, **WOOD), boards_teak=F('b39a82', .4, t('teak_veneer_diff'), 1.1, **WOOD),
    lime=F('ece5d6', **PLASTER), white=F('ecebe4', **PLASTER), clay_wall=F('c39480', **PLASTER), clay_deep=F('a87059', **PLASTER), ceiling=F('eeeae0', **PLASTER),
    concrete=F('b9b9b3', .85, t('concrete_wall_008_diff'), .42, .3, t('concrete_wall_008_nor'), 1, cloud=.12, span=(.25, .55)), slab=F('9a9a95', .7, t('concrete_floor_02_diff'), .42, .3, t('concrete_floor_02_nor'), .8, cloud=.12, span=(.15, .6)),
    terracotta=F('eee6de', .5, pub('terracotta_diff'), 1 / 2.4, sat=.72, nor=pub('terracotta_nor'), bump=.8), terrazzo=F('ffffff', .22, pub('terrazzo_diff'), 1 / 1.3), kota=F('ffffff', .3, pub('kota_diff'), 1 / 2.4, nor=pub('kota_nor'), bump=.6), kota_top=F('7b887e', .32, None, cloud=.18), cork=F('fbf6ee', .9, pub('cork_diff'), 1.0, sat=.72, nor=pub('cork_nor'), bump=.8),
    sofa=F('e6dcc8', **LINEN), linen=F('e6dcc8', **LINEN), cotton=F('f0ebdf', **{**LINEN, 'rep': 4, 'bump': .35}), sheet=F('f1ece0', **{**LINEN, 'rep': 4, 'bump': .3}), rust=F('a9553a', **LINEN), rust_wash=F('b3664c', **{**LINEN, 'rep': 3.2}), kota_c=F('5f6d5f', **LINEN), ochre=F('b98f4c', **LINEN), olive=F('7a7c52', **LINEN), throw=F('8b6552', **LINEN), wool=F('e6dcc6', **LINEN),
    felt_pale=F('d9d5c8', .98, cloud=.06, sheen=.5), felt_dark=F('55635c', .98, cloud=.06, sheen=.5), felt_clay=F('b5745c', .98, cloud=.06, sheen=.5), pale_rug=F('e2dac8', .98, t('wool_boucle_diff'), 1.6, 0, t('wool_boucle_nor'), 1, sheen=.4),
    green=F('24463a', .38, cloud=.05), steel=F('c9ccca', .3, metal=1), dark=F('1e2120', .45), brass=F('c79a4e', .24, metal=1, wear=.14), mirror=F('f0f2f0', .015, metal=1), enamel=F('fff3e0', .4), cord=F('2a2622'), screen=F('15181a', .12),
    kota_u=F('5f6d5f', **LINEN), pages=F('ece4d2', .95), paper_cover=F('e4dccb', .8), ink=F('3f5068', .8), mount=F('f3eee2', .95), soil=F('3a2a1f', 1), bark=F('6d5a45', .95), stem=F('6b5a40', .9), dryleaf=F('9a8a5a', .8), card=F('f1eee6', .92), cut=F('2c3a33', .9),
    glaze_white=F('ece6da', .22, cloud=.04), glaze_kota=F('74857a', .24, cloud=.1), glaze_rust=F('b4694a', .35, cloud=.08), glaze_ink=F('42536b', .24, cloud=.1), clay=F('b0644a', .85, cloud=.15), wicker=F('b98d5a', .8))

def dress():
    """Turns every named material into a finished surface."""
    for m in bpy.data.materials:
        n = m.name; key = {'kota': 'kota_u', 'floor_kota': 'kota'}.get(n, n)
        if m.get('own') or m.get('done'): continue
        m['done'] = 1; m.use_nodes = True; nt = m.node_tree; N, K = nt.nodes, nt.links; N.clear(); out = N.new('ShaderNodeOutputMaterial'); b = N.new('ShaderNodeBsdfPrincipled'); K.new(b.outputs[0], out.inputs[0]); uv = N.new('ShaderNodeUVMap'); uv.uv_map = 'UVMap'
        def pic(path, rep=1, data=False):
            mp = N.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (rep, rep, 1); mp.inputs['Rotation'].default_value[2] = P / 2 if 'oak_veneer' in path else 0; K.new(uv.outputs[0], mp.inputs[0]); i = N.new('ShaderNodeTexImage'); i.image = bpy.data.images.load(path, check_existing=True); i.image.colorspace_settings.name = 'Non-Color' if data else 'sRGB'; K.new(mp.outputs[0], i.inputs[0]); return i
        def relief(path, rep, k): q = N.new('ShaderNodeNormalMap'); q.uv_map = 'UVMap'; q.inputs[0].default_value = k; K.new(pic(path, rep, True).outputs[0], q.inputs[1]); K.new(q.outputs[0], b.inputs['Normal'])
        def leafy(i, a=None):
            tr = N.new('ShaderNodeBsdfTranslucent'); g = N.new('ShaderNodeHueSaturation'); g.inputs['Saturation'].default_value = 1.15; g.inputs['Value'].default_value = 1.3; K.new(i.outputs[0], g.inputs['Color']); K.new(g.outputs[0], tr.inputs[0]); x = N.new('ShaderNodeMixShader'); x.inputs[0].default_value = .3; K.new(b.outputs[0], x.inputs[1]); K.new(tr.outputs[0], x.inputs[2]); K.new(x.outputs[0], out.inputs[0])
        if n in LEAF: i = pic(LEAF[n]); K.new(i.outputs[0], b.inputs['Base Color']); b.inputs['Roughness'].default_value = .42; leafy(i); continue
        if n in PIC: i = pic(PIC[n]); K.new(i.outputs[0], b.inputs['Base Color']); b.inputs['Roughness'].default_value = .85 if n != 'cabinet' else .5; continue
        if n.startswith('art_'):
            i = pic(f'{DRAWN}/art_c.png'); mp = i.inputs[0].links[0].from_node; mp.inputs['Scale'].default_value = (1 / 3, 1, 1); mp.inputs['Location'].default_value = (int(n[-1]) / 3, 0, 0); K.new(i.outputs[0], b.inputs['Base Color']); b.inputs['Roughness'].default_value = .85; continue
        if n in ('cane', 'cane_screen'):
            r = .5 if n == 'cane' else 12; i = pic(f'{DRAWN}/cane_c.png', r); i.image.alpha_mode = 'CHANNEL_PACKED'; K.new(i.outputs[0], b.inputs['Base Color']); b.inputs['Roughness'].default_value = .55; relief(f'{DRAWN}/cane_n.png', r, 1)
            tr = N.new('ShaderNodeBsdfTransparent'); x = N.new('ShaderNodeMixShader'); K.new(i.outputs[1], x.inputs[0]); K.new(tr.outputs[0], x.inputs[1]); K.new(b.outputs[0], x.inputs[2]); K.new(x.outputs[0], out.inputs[0]); continue
        if n == 'rug': i = pic(f'{DRAWN}/rug_c.png'); K.new(i.outputs[0], b.inputs['Base Color']); b.inputs['Roughness'].default_value = .97; b.inputs['Sheen Weight'].default_value = .3; continue
        if n in ('shade', 'linen_sheer', 'paper'):
            c = (*lin({'shade': 'f2e6cc', 'linen_sheer': 'f4eee2', 'paper': 'fbf5e8'}[n]), 1); b.inputs['Base Color'].default_value = c; b.inputs['Roughness'].default_value = .95; tr = N.new('ShaderNodeBsdfTranslucent'); tr.inputs[0].default_value = c; x = N.new('ShaderNodeMixShader'); x.inputs[0].default_value = .5; K.new(b.outputs[0], x.inputs[1]); K.new(tr.outputs[0], x.inputs[2]); K.new(x.outputs[0], out.inputs[0])
            if n != 'shade': relief(t('rough_linen_nor'), 2.4, .4)
            continue
        if n in ('bulb', 'globe'): b.inputs['Emission Color'].default_value = (1, .72, .42, 1); b.inputs['Emission Strength'].default_value = 14 if n == 'bulb' else 1.5; continue
        f = FIN.get(key)
        if not f: print('NO FINISH', n); f = F('b0a898')
        col = (*lin(f['col']), 1); b.inputs['Roughness'].default_value = f['rough']; b.inputs['Metallic'].default_value = f.get('metal', 0); src = None
        tc = N.new('ShaderNodeTexCoord'); wear = N.new('ShaderNodeTexNoise'); wear.inputs['Scale'].default_value = 3.1; wear.inputs['Detail'].default_value = 6; wear.inputs['Roughness'].default_value = .62; K.new(tc.outputs['Object'], wear.inputs[0])
        if f['img']:
            i = pic(f['img'], f['rep'])
            if f['keep'] < 1:  # keep the weave, not the colour
                g = N.new('ShaderNodeRGBToBW'); K.new(i.outputs[0], g.inputs[0]); r = N.new('ShaderNodeMapRange'); r.inputs[1].default_value, r.inputs[2].default_value = f.get('span', (.05, .75)); r.inputs[3].default_value, r.inputs[4].default_value = .78, 1.12; K.new(g.outputs[0], r.inputs[0]); fac = r.outputs[0]
            elif f.get('sat'): g = N.new('ShaderNodeHueSaturation'); g.inputs['Saturation'].default_value = f['sat']; g.inputs['Value'].default_value = f.get('gain', 1); K.new(i.outputs[0], g.inputs['Color']); fac = g.outputs[0]
            else: fac = i.outputs[0]
            mx = N.new('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.blend_type = 'MULTIPLY'; mx.inputs[0].default_value = 1; mx.inputs[6].default_value = col; K.new(fac, mx.inputs[7]); src = mx.outputs[2]
        if f.get('cloud'):
            r = N.new('ShaderNodeMapRange'); r.inputs[1].default_value, r.inputs[2].default_value = .3, .7; r.inputs[3].default_value, r.inputs[4].default_value = 1 - f['cloud'], 1 + f['cloud'] * .5; K.new(wear.outputs[0], r.inputs[0]); mx = N.new('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.blend_type = 'MULTIPLY'; mx.inputs[0].default_value = 1; mx.inputs[6].default_value = col
            if src: K.new(src, mx.inputs[6])
            K.new(r.outputs[0], mx.inputs[7]); src = mx.outputs[2]
        if f.get('wood'):  # no two boards the same
            oi = N.new('ShaderNodeAttribute'); oi.attribute_name = 'tone'; mx = N.new('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.blend_type = 'MULTIPLY'; mx.inputs[0].default_value = 1; r = N.new('ShaderNodeMapRange'); r.inputs[3].default_value, r.inputs[4].default_value = 1, .68; K.new(oi.outputs['Fac'], r.inputs[0]); K.new(src, mx.inputs[6]); K.new(r.outputs[0], mx.inputs[7]); src = mx.outputs[2]
        if src: K.new(src, b.inputs['Base Color'])
        else: b.inputs['Base Color'].default_value = col
        r = N.new('ShaderNodeMapRange'); r.inputs[1].default_value, r.inputs[2].default_value = .3, .7; w = f.get('wear', .09); r.inputs[3].default_value, r.inputs[4].default_value = max(.01, f['rough'] - w * (n != 'mirror')), min(1, f['rough'] + w * (n != 'mirror')); K.new(wear.outputs[0], r.inputs[0]); K.new(r.outputs[0], b.inputs['Roughness'])
        if f['nor']: relief(f['nor'], f['rep'] if f['img'] else .62, f['bump'])
        if f.get('sheen'): b.inputs['Sheen Weight'].default_value = f['sheen']; b.inputs['Sheen Roughness'].default_value = .5

def _t(m, pat):
    d = f"{os.environ['ASSETS']}/models/{m}/textures"; return next(f'{d}/{f}' for f in sorted(os.listdir(d)) if pat in f)
LEAF = dict(leaf_a=_t('pachira_aquatica_01', 'leaves_diff'), leaf_b=_t('potted_plant_02', 'leaves_diff'), leaf_c=_t('calathea_orbifolia_01', 'diff')); PIC = dict(pot_b=_t('potted_plant_02', 'pot_diff'), cabinet=_t('modern_wooden_cabinet', 'diff'))

SC = {}
def glow(name, a, b, c, d, col, power, tree=False):
    """What is outside a window. Only the camera and polished things see it; an area lamp does the lighting."""
    q = quad(a, b, c, d, name); m = q.data.materials[0]; m['own'] = 1; m.use_nodes = True; nt = m.node_tree; nt.nodes.clear(); o = nt.nodes.new('ShaderNodeOutputMaterial'); e = nt.nodes.new('ShaderNodeEmission'); nt.links.new(e.outputs[0], o.inputs[0]); e.inputs[1].default_value = power; e.inputs[0].default_value = (*col, 1)
    if tree:
        tc = nt.nodes.new('ShaderNodeTexCoord'); nz = nt.nodes.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = 1.1; nz.inputs['Detail'].default_value = 2; sp = nt.nodes.new('ShaderNodeSeparateXYZ'); nt.links.new(tc.outputs['Object'], nz.inputs[0]); nt.links.new(tc.outputs['Object'], sp.inputs[0])
        a1 = nt.nodes.new('ShaderNodeMath'); a1.operation = 'MULTIPLY_ADD'; a1.inputs[1].default_value = 2.2; a1.inputs[2].default_value = .5; nt.links.new(nz.outputs[0], a1.inputs[0]); s = nt.nodes.new('ShaderNodeMath'); s.operation = 'SUBTRACT'; nt.links.new(a1.outputs[0], s.inputs[0]); nt.links.new(sp.outputs[2], s.inputs[1])
        r = nt.nodes.new('ShaderNodeMapRange'); r.interpolation_type = 'SMOOTHSTEP'; r.inputs[1].default_value, r.inputs[2].default_value = -.35, .5; nt.links.new(s.outputs[0], r.inputs[0]); mx = nt.nodes.new('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.inputs[6].default_value = (*col, 1); mx.inputs[7].default_value = (.30, .42, .22, 1); nt.links.new(r.outputs[0], mx.inputs[0]); nt.links.new(mx.outputs[2], e.inputs[0])
    q.visible_diffuse = q.visible_shadow = False; return q

def room(w, d, h, wall, floor, front, back=(), left=(), right=(), door=None, sk='teak', bare=False, th=.24):
    """A closed room. Openings are (centre along the wall, sill, width, height); `door` is an outline cut to the floor in the back wall."""
    W2, D2 = w / 2, d / 2; L = front + D2; wall, floor = ('concrete', 'slab') if bare else (wall, floor); SC.update(w=w, d=d, h=h, front=front)
    rect = lambda c, y, ww, hh: [(c + ww / 2, y), (c + ww / 2, y + hh), (c - ww / 2, y + hh), (c - ww / 2, y)]
    base = lambda a, b: [(b + .05, -.03), (b + .05, h + .05), (a - .05, h + .05), (a - .05, -.03)]
    ol = base(-W2, W2)
    if door: ol = [(W2 + .05, 0), (W2 + .05, h + .05), (-W2 - .05, h + .05), (-W2 - .05, 0)] + door[::-1]
    bw = slab_with_holes(ol, [rect(*o) for o in back], th, .008, wall); bw.data.transform(Matrix.Translation(B((0, 0, -D2))))
    lw = slab_with_holes(base(-front, D2), [rect(-c, *r) for c, *r in left], th, .008, wall); lw.data.transform(Matrix.Rotation(P / 2, 4, 'Z')); lw.data.transform(Matrix.Translation((-W2, 0, 0)))
    rw = slab_with_holes(base(-D2, front), [rect(c, *r) for c, *r in right], th, .008, wall); rw.data.transform(Matrix.Rotation(-P / 2, 4, 'Z')); rw.data.transform(Matrix.Translation((W2, 0, 0)))
    c = 'concrete' if bare else 'ceiling'; quad((-W2, h, -D2), (W2, h, -D2), (W2, h, front), (-W2, h, front), c); quad((W2, 0, front), (-W2, 0, front), (-W2, h, front), (W2, h, front), wall)
    if floor: quad((-W2, 0, front), (W2, 0, front), (W2, 0, -D2 - th), (-W2, 0, -D2 - th), floor)
    if sk and not bare:
        gaps = sorted([(min(x for x, _ in door), max(x for x, _ in door))] if door else []); e = -W2; runs = []
        for a, b in gaps + [(W2, None)]: runs.append(((e, -D2), (a, -D2), (0, 1))); e = b
        skirting(runs + [((-W2, -D2), (-W2, front), (1, 0)), ((W2, -D2), (W2, front), (-1, 0))], sk, 'skirting', .09)

def boards(w, d, front, m, bw, th=.016):
    """Real boards, each cut from its own part of the log, no two quite the same colour."""
    r = random.Random(4); n = round(w / bw); s = w / n; out = []
    for i in range(n):
        z = -d / 2 - .24; ln = .5 + r.random() * 1.2
        while z < front:
            ln = min(ln, front - z); o = block(s - .0016, th, max(.05, ln - .0016), .0016, (-w / 2 + (i + .5) * s, th / 2, z + ln / 2), m, 2, 1); uv = o.data.uv_layers['UVMap'].data; a, b2 = r.random() * 7, r.random() * 7
            for l in uv: l.uv = (l.uv[0] + a, l.uv[1] + b2)
            at = o.data.attributes.new('tone', 'FLOAT', 'FACE'); v = r.random() ** 1.4; at.data.foreach_set('value', [v] * len(o.data.polygons)); out.append(o); z += ln; ln = 1.1 + r.random() * 1.1
    return join('boards', *out)

def window(side, c, y, w, h, m='teak', cols=2, transom=.72, depth=.12):
    """A timber casement with a sill, set in the thickness of the wall."""
    s = .055; p = [block(w, s, .07, .008, (0, y + v, 0), m, 0) for v in (s / 2, h - s / 2)] + [block(s, h, .07, .008, (u * (w / 2 - s / 2), y + h / 2, 0), m, 1) for u in (-1, 1)]
    p += [block(.036, h, .05, .006, (-w / 2 + w * (i + 1) / (cols + 1), y + h / 2, 0), m, 1) for i in range(cols)]
    if transom: p.append(block(w, .042, .056, .006, (0, y + h * transom, 0), m, 0))
    if y > .2: p.append(block(w + .1, .03, .3, .009, (0, y - .012, .1), m, 0))
    o = join('window', *p); W2, D2 = SC['w'] / 2, SC['d'] / 2
    at, rot = {'back': ((c, 0, -D2 - depth), 0), 'left': ((-W2 - depth, 0, c), P / 2), 'right': ((W2 + depth, 0, c), -P / 2)}[side]; put(o, at, (0, rot, 0))
    q = 1.5; k = W2 + 1.1
    if side == 'back': glow('outside', (c - w / 2 - q, y - q, -D2 - 1.3), (c + w / 2 + q, y - q, -D2 - 1.3), (c + w / 2 + q, y + h + q, -D2 - 1.3), (c - w / 2 - q, y + h + q, -D2 - 1.3), (.92, .96, 1), 3.2, True)
    else:
        x = -k if side == 'left' else k; a, b = (c + 4 * q, c - 4 * q) if side == 'left' else (c - 4 * q, c + 4 * q); glow('outside', (x, y - q, a), (x, y - q, b), (x, y + h + q, b), (x, y + h + q, a), (.92, .96, 1), 3.2, True)
    return o

def light(kind, at, power, col=(1, 1, 1), aim=None, size=(1, 1), angle=.012, radius=.03, spread=None, spec=True):
    l = bpy.data.lights.new('l', kind); l.energy = power; l.color = col
    if kind == 'AREA': l.shape = 'RECTANGLE'; l.size, l.size_y = size
    if kind == 'AREA' and spread: l.spread = spread
    if kind == 'SUN': l.angle = angle
    if kind == 'POINT': l.shadow_soft_size = radius
    o = bpy.data.objects.new('l', l); bpy.context.scene.collection.objects.link(o); o.location = B(at); o.visible_camera = False; o.visible_glossy = spec
    if aim: o.rotation_euler = (B(aim) - B(at)).to_track_quat('-Z', 'Y').to_euler()
    return o
def daylight(side, c, y, w, h, power):
    W2, D2 = SC['w'] / 2, SC['d'] / 2; k = .3; p = {'back': ((c, y + h / 2, -D2 - k), (c, y + h / 2 - .4, 5)), 'left': ((-W2 - k, y + h / 2, c), (9, y + h / 2 - 1.2, c)), 'right': ((W2 + k, y + h / 2, c), (-9, y + h / 2 - 1.2, c))}[side]
    light('AREA', p[0], power * w * h, (.9, .95, 1), p[1], (w, h), spec=False)
def sun(at, power, col=(1, .86, .68)): light('SUN', at, power, col, (0, 0, 0))
def bounce(power, col=(1, .95, .88)):
    """The pale card a photographer stands behind the camera."""
    f = SC['front']; light('AREA', (0, SC['h'] - .12, f - .7), power, col, (0, .9, -SC['d'] / 2), (SC['w'] * .8, 1.2), spec=False)
def lit(at, power=22, col=(1, .62, .32), radius=.035): light('POINT', at, power, col, radius=radius)

def bowl(r, m, at, k=.55): return put(lathe(curve_pts([(0, .012 * r / .15), (.4 * r, 0), (.52 * r, .01), (.84 * r, r * k * .5), (r, r * k), (r * .96, r * k), (.78 * r, r * k * .52), (.45 * r, .02), (0, .016)], 5), 72, m, sharp=2), at)
def stack(tones, at, turn=0, size=(.27, .2)): o, y = books('bk', tones, size=size); return put(o, at, (0, turn, 0))
def spines(at, n, seed, depth=.17, along='x', tones=('paper_cover', 'felt_clay', 'felt_dark', 'ochre', 'ink')):
    r = random.Random(seed); x = 0
    for i in range(n):
        w, h = r.uniform(.018, .04), r.uniform(.2, .27); o = block(w, h, depth, .003, (0, 0, 0), r.choice(tones), 1); put(o, (at[0] + (x + w / 2 if along == 'x' else 0), at[1] + h / 2, at[2] + (0 if along == 'x' else x + w / 2)), (0, 0 if along == 'x' else P / 2, 0)); x += w + .0015
def green(kind, h, at, turn=0, tris=60000): return put(prune(plant(kind, h, 'plant'), tris), at, (0, turn, 0))
def pots(at, h): return put(model('brass_pot_01', h, 'pot', None, 'brass'), at)
def urn(k, h, at, turn=0): return put(model(f'brass_vase_0{k}', h, 'urn', None, 'brass'), at, (0, turn, 0))
def vase(kind, h, m, at, twigs=0):
    v = jar(kind, h, m, None)
    if twigs: b = branch('twigs', twigs, 5); b.data.transform(Matrix.Translation((0, 0, h * .72))); put(b, at)
    return put(v, at)
def hang(o, w): return o
def group(objs, at, turn=0):
    """Moves several pieces together."""
    m = Matrix.Translation(B(at)) @ Matrix.Rotation(turn, 4, 'Z'); bpy.context.view_layer.update()
    for o in objs: o.matrix_world = m @ o.matrix_world
    return objs
