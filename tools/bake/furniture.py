"""The pieces. Each function returns objects standing at the origin, facing the viewer (+z)."""
import math, random
from lib import *

W, D = 2.16, 0.9  # sofa

def sofa(prefix='sofa', wood='teak', cloth_m='sofa', pillows=('rust', 'kota', 'ochre'), throw='throw', tris=2000):
    leg = lambda x, z: beam((x * 1.012, 0, z * 1.03), (x, 0.19, z), 0.046, 0.046, 0.014, wood, 0.72, 3)
    a = W / 2 + 0.02
    parts = [block(W, 0.07, 0.045, 0.012, (0, 0.215, D / 2 - 0.03), wood, 0, 3), block(W, 0.07, 0.045, 0.012, (0, 0.215, -D / 2 + 0.03), wood, 0, 3)]
    parts += [block(W - 0.1, 0.018, 0.075, 0.004, (0, 0.225, z), wood, 0) for z in (-0.3, -0.18, -0.06, 0.06, 0.18, 0.3)]
    parts += [leg(sx * (W / 2 - 0.1), sz * (D / 2 - 0.09)) for sx in (-1, 1) for sz in (-1, 1)]
    for s in (-1, 1):
        parts += [block(0.045, 0.06, D - 0.05, 0.012, (s * (W / 2 - 0.02), 0.215, 0), wood, 2, 3),
                  block(0.105, 0.032, D - 0.04, 0.014, (s * a, 0.572, 0.005), wood, 2, 4),
                  beam((s * a, 0.2, D / 2 - 0.11), (s * a, 0.56, D / 2 - 0.09), 0.05, 0.05, 0.016, wood, 0.85, 3),
                  beam((s * a, 0.2, -D / 2 + 0.12), (s * a, 0.56, -D / 2 + 0.1), 0.05, 0.05, 0.016, wood, 0.85, 3)]
    parts += [beam((-W / 2 + 0.02, 0.66, -D / 2 + 0.02), (W / 2 - 0.02, 0.66, -D / 2 + 0.02), 0.04, 0.05, 0.016, wood, 1, 3)]
    parts += [beam((x, 0.22, -D / 2 + 0.045), (x, 0.65, -D / 2 + 0.02), 0.028, 0.022, 0.009, wood) for x in [i * 0.2 for i in range(-5, 6)]]
    frame = join(f'{prefix}_frame', *parts)
    cw = W / 2 - 0.03
    seat = cushion(cw, 0.15, D - 0.12, cloth_m, 2.0, 0.045, seed=3, name=f'{prefix}_seat', target=tris, crown=0.34)
    back = cushion(cw - 0.01, 0.44, 0.13, cloth_m, 1.7, 0.055, seed=6, name=f'{prefix}_back', target=tris, crown=0.62)
    out = [frame]
    for i, s in enumerate((-1, 1)):
        c = copy(seat, f'{prefix}_seat_{i}'); out.append(put(c, (s * (W / 4 - 0.012), 0.325, 0.035), (0, math.pi if i else 0, 0)))
        c = copy(back, f'{prefix}_back_{i}'); out.append(put(c, (s * (W / 4 - 0.012), 0.63, -D / 2 + 0.17), (-0.2 - 0.015 * i, math.pi if i else 0, 0.012 * s)))
    for o in (seat, back): bpy.data.objects.remove(o)
    if pillows:
        p = cushion(0.47, 0.47, 0.05, pillows[0], 5.0, 0.06, 0.024, 0.0035, 8, f'{prefix}_pillow_0', 30, 1500)
        q = copy(p, f'{prefix}_pillow_2'); q.data.materials[0] = mat(pillows[2])
        b = cushion(0.56, 0.33, 0.05, pillows[1], 5.0, 0.06, 0.024, 0.0035, 5, f'{prefix}_pillow_1', 30, 1300)
        out += [put(p, (-0.8, 0.645, 0.0), (-0.34, 0.24, 0.07)), put(b, (-0.4, 0.565, 0.11), (-0.42, -0.1, -0.03)), put(q, (0.76, 0.645, 0.005), (-0.33, -0.3, -0.06))]
    if throw:
        bpy.context.view_layer.update()
        t = drape(f'{prefix}_throw', 1.25, 0.52, (a - 0.12, 0.98, 0.17), [frame] + out[1:5], throw, frames=50, turn=0.1, bend=0.6, fringe=0.05, target=3000)
        out.append(t)
    return out

def easy_chair(name='chair', wood='teak', cane='cane'):
    """Teak and cane, with the crossed legs of mid-century Chandigarh."""
    w = 0.56; p = []
    for s in (-1, 1):
        x = s * (w / 2 + 0.02); y = x * 0.93
        p += [beam((x, 0, 0.34), (x, 0.6, 0.06), 0.034, 0.066, 0.012, wood, 0.62, 3), beam((x, 0, -0.37), (x, 0.6, 0.0), 0.034, 0.066, 0.012, wood, 0.62, 3),
              block(0.066, 0.028, 0.6, 0.012, (x, 0.612, 0.0), wood, 2, 4),
              beam((y, 0.372, 0.325), (y, 0.3, -0.27), 0.03, 0.05, 0.01, wood, 1, 3), beam((y, 0.28, -0.24), (y, 0.88, -0.45), 0.03, 0.05, 0.01, wood, 1, 3)]
    cross = lambda y, z, h=0.046: beam((-w / 2, y, z), (w / 2, y, z), 0.03, h, 0.011, wood, 1, 3)
    p += [cross(0.372, 0.31), cross(0.3, -0.235), cross(0.865, -0.445), cross(0.435, -0.294), beam((-w / 2, 0.3, 0.2), (w / 2, 0.3, 0.2), 0.022, 0.022, 0.01, wood)]
    def sheet(length, dip, rot, at):
        bm = bmesh.new(); bmesh.ops.create_grid(bm, x_segments=10, y_segments=10, size=0.5); me = bpy.data.meshes.new('cane'); bm.to_mesh(me); bm.free()
        uv = me.uv_layers.new(name='UVMap')
        for l in me.loops: c = me.vertices[l.vertex_index].co; uv.data[l.index].uv = ((c.x + .5) * (w - .05) / 0.04, (c.y + .5) * round(length / 0.04))
        for v in me.vertices: x, y = v.co.x * 2, v.co.y * 2; v.co = Vector((v.co.x * (w - .05), v.co.y * length, -dip * (1 - x * x) * (1 - y * y)))
        for f in me.polygons: f.use_smooth = True
        return put(obj('cane', me, cane), at, rot)
    p += [sheet(0.545, 0.016, (0.121, 0, 0), (0, 0.352, 0.035)), sheet(0.445, 0.018, (math.pi / 2 - 0.335, 0, 0), (0, 0.65, -0.352))]
    for q in p: active(q); bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    return join(name, *p)

def dining_chair(name='diner', wood='teak', cane='cane', cloth_m=None):
    w = 0.44; p = []
    for s in (-1, 1):
        x = s * w * 0.45
        p += [beam((x * 1.05, 0, 0.2), (x, 0.44, 0.185), 0.032, 0.032, 0.011, wood, 0.7, 3), beam((x, 0, -0.24), (x, 0.44, -0.185), 0.03, 0.036, 0.011, wood, 0.7, 3),
              beam((x, 0.42, -0.184), (x * 0.96, 0.83, -0.265), 0.028, 0.034, 0.011, wood, 1, 3), block(0.026, 0.045, 0.36, 0.008, (x, 0.42, 0), wood, 2)]
    p += [block(w * .9, 0.045, 0.026, 0.008, (0, 0.42, 0.185), wood, 0), block(w * .9, 0.045, 0.026, 0.008, (0, 0.42, -0.185), wood, 0),
          beam((-w * .45, 0.815, -0.262), (w * .45, 0.815, -0.262), 0.024, 0.056, 0.01, wood, 1, 3), beam((-w * .43, 0.575, -0.215), (w * .43, 0.575, -0.215), 0.022, 0.032, 0.009, wood)]
    def flat(ww, l, rot, at):
        me = bpy.data.meshes.new('cane'); me.from_pydata([(-ww / 2, -l / 2, 0), (ww / 2, -l / 2, 0), (ww / 2, l / 2, 0), (-ww / 2, l / 2, 0)], [], [(0, 1, 2, 3)])
        uv = me.uv_layers.new(name='UVMap')
        for i, c in enumerate([(0, 0), (round(ww / .04), 0), (round(ww / .04), round(l / .04)), (0, round(l / .04))]): uv.data[i].uv = c
        o = put(obj('cane', me, cane), at, rot); active(o); bpy.ops.object.transform_apply(location=True, rotation=True, scale=True); return o
    p.append(flat(w * .84, 0.22, (math.pi / 2 - 0.2, 0, 0), (0, 0.695, -0.238)))
    if cloth_m: c = cushion(w * .92, 0.03, 0.38, cloth_m, 2.0, 0.03, 0.035, 0.003, 2, 'pad', 18, 500); c.location.z += 0.458; p.append(c); active(c); bpy.ops.object.transform_apply(location=True)
    else: p.append(flat(w * .86, 0.35, (0, 0, 0), (0, 0.441, 0)))
    return join(name, *p)

def coffee_table(wood='teak'):
    prof = [(0, 0.327), (0.40, 0.327), (0.452, 0.338), (0.468, 0.349), (0.471, 0.357), (0.466, 0.364), (0.455, 0.367), (0, 0.367)]
    top = lathe(prof, 80, wood, sharp=1.0); uv = top.data.uv_layers['UVMap'].data
    for l in top.data.loops: c = top.data.vertices[l.vertex_index].co; uv[l.index].uv = (c.x * 1.32, c.y * .86)
    top.data.transform(Matrix.Diagonal((1.32, .86, 1, 1))); top.name = 'table_top'
    legs = []
    for i in range(3):
        a = i / 3 * 2 * math.pi + 0.52
        legs.append(beam((math.cos(a) * .44, 0, math.sin(a) * .29), (math.cos(a) * .32, .335, math.sin(a) * .21), 0.056, 0.048, 0.014, wood, .62, 3))
    legs.append(lathe([(0, .30), (.3, .30), (.31, .306), (.31, .324), (0, .33)], 48, wood)); legs[-1].data.transform(Matrix.Diagonal((1.2, .8, 1, 1)))
    return top, join('table_legs', *legs)

def books(name, tones, at=(0, 0, 0), turn=0, size=(.27, .2)):
    """Hardbacks with a cover, a rounded spine and set-back pages."""
    out = []; y = 0; r = random.Random(len(tones) * 7)
    for i, t in enumerate(tones):
        h = [.03, .022, .036, .026][i % 4]; w = size[0] - .022 * i - r.random() * .01; d = size[1] - .014 * i
        g = [block(w, .0028, d, .001, (0, y + .0014, 0), t), block(w, .0028, d, .001, (0, y + h - .0014, 0), t), block(w - .008, h - .0056, d - .01, .001, (.0, y + h / 2, 0), 'pages', 0), block(w, h, .004, .0018, (0, y + h / 2, d / 2 - .001), t, 0, 3)]
        out.append(put(join('b', *g), (r.uniform(-.008, .008), 0, r.uniform(-.006, .006)), (0, r.uniform(-.16, .16), 0))); y += h
    for q in out: active(q); bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    o = join(name, *out); put(o, at, (0, turn, 0)); return o, y

def floor_lamp(prefix='lamp'):
    body = [lathe([(0, 0), (.142, 0), (.15, .004), (.151, .012), (.144, .02), (.04, .027), (.016, .038), (.0095, .07)], 64), lathe([(.0095, .05), (.0095, 1.40)], 20),
            lathe([(0, .655), (.013, .657), (.018, .668), (.018, .682), (.013, .693), (0, .695)], 28), lathe([(0, 1.385), (.02, 1.388), (.022, 1.43), (.013, 1.445), (0, 1.446)], 28)]
    ring = lambda r, y: tube([Vector((r * math.cos(t / 40 * 2 * math.pi), r * math.sin(t / 40 * 2 * math.pi), y)) for t in range(40)], .0022, 'brass', True, 1)
    body += [ring(.217, 1.342), ring(.135, 1.622)]
    body += [tube([Vector((0, 0, 1.44)), Vector((math.cos(a) * .135, math.sin(a) * .135, 1.6))], .0016, 'brass', False, 0) for a in (0, 2.1, 4.2)]
    shade = lathe([(.2165, 1.341), (.1765, 1.482), (.1355, 1.623)], 64, 'shade', sharp=2)
    bulb = lathe(curve_pts([(0, 1.44), (.014, 1.445), (.018, 1.465), (.03, 1.497), (.026, 1.52), (.0, 1.532)], 2), 16, 'bulb', sharp=2)
    return join(f'{prefix}_body', *body), join(f'{prefix}_shade', shade), join(f'{prefix}_bulb', bulb)

def pendant(prefix='pendant', cord=1.2, metal='brass'):
    out_c = [(.238, .002), (.2405, .0), (.2425, .003), (.2405, .01), (.234, .038), (.206, .092), (.142, .141), (.072, .167), (.03, .177)]
    dome = [lathe([(.236, .004)] + out_c[:3] + curve_pts(out_c[3:], 3) + [(.026, .18), (.026, .222), (.022, .23), (.008, .238), (.005, .26)], 60, metal),
            lathe([(.0032, .25), (.0032, .238 + cord)], 6, 'cord')]
    inner = lathe(curve_pts([(.024, .166), (.07, .16), (.139, .134), (.202, .087), (.2305, .036), (.236, .004)], 2), 60, 'enamel', sharp=2)
    bulb = lathe(curve_pts([(0, .012), (.02, .016), (.032, .038), (.03, .06), (.016, .09), (.014, .125), (.02, .166)], 2), 20, 'bulb', sharp=2)
    return join(prefix, *dome), join(f'{prefix}_inner', inner), join(f'{prefix}_bulb', bulb)

def sconce(prefix='sconce'):
    plate = lathe([(0, 0), (.052, 0), (.056, .003), (.055, .01), (.046, .015), (.012, .018)], 48); plate.data.transform(Matrix.Rotation(math.pi / 2, 4, 'X'))
    arm = tube([Vector((0, -.01, 0)), Vector((0, -.05, .004)), Vector((0, -.085, .018)), Vector((0, -.105, .045))], .0065, 'brass', False, 3)
    cup = lathe([(.030, -.052), (.0335, -.053), (.0355, -.05), (.0375, 0), (.032, .012), (.014, .02), (0, .022)], 40); cup.data.transform(Matrix.Translation((0, -.105, .035)))
    bulb = lathe(curve_pts([(0, -.062), (.018, -.056), (.025, -.036), (.018, -.012), (.014, .005)], 2), 16, 'bulb', sharp=2); bulb.data.transform(Matrix.Translation((0, -.105, .035)))
    return join(prefix, plate, arm, cup), join(f'{prefix}_bulb', bulb)

def framed(name, w, h, art, rim='oak', mount=.055):
    """A framed print facing +z with its back at z = 0."""
    t = .022
    p = [block(w + t * 2, t, .028, .003, (0, s * (h / 2 + t / 2), .014), rim, 0) for s in (-1, 1)] + [block(t, h, .028, .003, (s * (w / 2 + t / 2), 0, .014), rim, 1) for s in (-1, 1)]
    def sheet(ww, hh, z, m, full):
        me = bpy.data.meshes.new('sheet'); me.from_pydata([(-ww / 2, -z, -hh / 2), (ww / 2, -z, -hh / 2), (ww / 2, -z, hh / 2), (-ww / 2, -z, hh / 2)], [], [(0, 1, 2, 3)])
        uv = me.uv_layers.new(name='UVMap')
        for i, c in enumerate([(0, 0), (1, 0), (1, 1), (0, 1)]): uv.data[i].uv = c if full else (c[0] * ww, c[1] * hh)
        return obj('sheet', me, m)
    p += [sheet(w, h, .010, 'mount', False), sheet(w - mount * 2, h - mount * 2, .0115, art, True)]
    return join(name, *p)

def jar(kind, height, m, tris=900, name='jar'):
    return model(f'ceramic_vase_0{kind}', height, name, tris, m)

def branch(name, h=.55, seed=2, m='stem', leaf='dryleaf', n=5):
    """Dry stems for a vase: arching twigs with small paired leaves."""
    r = random.Random(seed); p = []
    for k in range(n):
        a = r.uniform(0, 6.28); lean = r.uniform(.12, .34); hh = h * r.uniform(.7, 1); pts = []
        for i in range(9):
            t = i / 8; pts.append(Vector((math.cos(a) * lean * t * t, math.sin(a) * lean * t * t, hh * t)) + Vector((r.uniform(-.004, .004), r.uniform(-.004, .004), 0)))
        p.append(tube(pts, .0018, m, False, 0))
        for i in range(3, 9):
            for s in (-1, 1):
                q = pts[i]; L = r.uniform(.035, .06); yaw = a + s * r.uniform(.7, 1.5); up = r.uniform(.2, .9)
                f = Vector((math.cos(yaw) * math.cos(up), math.sin(yaw) * math.cos(up), math.sin(up))); sd = f.cross(Vector((0, 0, 1))).normalized() * L * .26
                me = bpy.data.meshes.new('l'); me.from_pydata([q, q + f * L * .45 + sd, q + f * L, q + f * L * .45 - sd], [], [(0, 1, 2, 3)]); uv = me.uv_layers.new(name='UVMap')
                for z, c in enumerate([(0, .5), (.5, 1), (1, .5), (.5, 0)]): uv.data[z].uv = c
                p.append(obj('l', me, leaf))
    return join(name, *p)
