"""The living room and the three rooms in line with its arch. Numbers match src/three/frame.ts."""
import math, random
from lib import *
from furniture import *

LW, LD, LH, T = 5.4, 4.2, 3.0, 0.22
AX, AW, AS = 1.6, 1.15, 1.72                     # arch: centre, width, springing height
NX, NW, NY, NS, ND = 0.52, 0.4, 1.05, 0.42, 0.15  # niche
WZ0, WZ1, WY0, WY1 = -1.25, 0.75, 0.7, 2.45       # window in the left wall
EW = 4.4; A, B_, C = (-2.62, -7.1), (-7.32, -11.1), (-11.32, -15.3)
X0, X1 = AX - EW / 2, AX + EW / 2
BWW, BWS = 1.7, 1.75                              # the bedroom's arched window
BACK = -LD / 2

def slab_with_holes(outline, holes, depth, bevel, m):
    """A flat outline with openings, given thickness and eased edges. Lies in x-y, front face at z = 0 (site axes)."""
    cu = bpy.data.curves.new('w', 'CURVE'); cu.dimensions = '2D'; cu.fill_mode = 'BOTH'
    for pts in [outline] + holes:
        s = cu.splines.new('POLY'); s.points.add(len(pts) - 1); s.use_cyclic_u = True
        for p, q in zip(s.points, pts): p.co = (q[0], q[1], 0, 1)
    cu.extrude = depth / 2 - bevel; cu.bevel_depth = bevel; cu.bevel_resolution = 2; cu.offset = -bevel
    o = bpy.data.objects.new('w', cu); bpy.context.scene.collection.objects.link(o); apply(o)
    o.data.transform(Matrix.Rotation(math.pi / 2, 4, 'X') @ Matrix.Translation((0, 0, -depth / 2)))
    bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(o.data); bm.free()
    metre_uv(o, 0); o.data.materials.clear(); o.data.materials.append(mat(m))
    active(o); bpy.ops.object.shade_smooth_by_angle(angle=0.6); apply(o); return o

def arch(cx, w, spring, base=0, n=40):
    r = w / 2; a = [(cx + r * math.cos(math.pi * i / n), spring + r * math.sin(math.pi * i / n)) for i in range(n + 1)]
    return [(cx + r, base)] + a + [(cx - r, base)]

def wall_outline(x0, x1, h, door=None):
    x0, x1, h = x0 - .06, x1 + .06, h + .06  # runs past the corner, so eased edges never leave a gap
    pts = [(x1, 0), (x1, h), (x0, h), (x0, 0)]
    return pts + (door[::-1] if door else [])

def drop(o, test):
    bm = bmesh.new(); bm.from_mesh(o.data); bm.faces.ensure_lookup_table()
    bmesh.ops.delete(bm, geom=[f for f in bm.faces if test(f.normal, f.calc_center_median())], context='FACES'); bm.to_mesh(o.data); bm.free(); return o

def quad(a, b, c, d, m, n=1):
    """Corners anticlockwise as seen from the lit side."""
    P = [B(p) for p in (a, b, c, d)]; bm = bmesh.new(); g = [[bm.verts.new(P[0].lerp(P[1], i / n).lerp(P[3].lerp(P[2], i / n), j / n)) for i in range(n + 1)] for j in range(n + 1)]
    for j in range(n):
        for i in range(n): bm.faces.new((g[j][i], g[j][i + 1], g[j + 1][i + 1], g[j + 1][i]))
    me = bpy.data.meshes.new('q'); bm.to_mesh(me); bm.free(); o = obj('q', me, m); metre_uv(o); return o

def skirting(runs, m, name, h=0.085, t=0.014):
    """[(from, to)] along walls at floor level; each is a slim board with an eased top."""
    out = []
    for p, q, n in runs:
        L = math.dist(p, q); mid = ((p[0] + q[0]) / 2 + n[0] * t / 2, h / 2, (p[1] + q[1]) / 2 + n[1] * t / 2)
        out.append(block(L if n[1] else t, h, t if n[1] else L, 0.005, mid, m, 0 if n[1] else 2))
    return join(name, *out)

def window_frame():
    zc, w, h = (WZ0 + WZ1) / 2, WZ1 - WZ0, WY1 - WY0; t, dp, tr = 0.062, 0.085, 1.86
    p = [block(dp, t, w, .008, (0, WY0 + t / 2, zc), 'teak', 2), block(dp, t, w, .008, (0, WY1 - t / 2, zc), 'teak', 2), block(dp, h, t, .008, (0, WY0 + h / 2, WZ0 + t / 2), 'teak', 1), block(dp, h, t, .008, (0, WY0 + h / 2, WZ1 - t / 2), 'teak', 1), block(dp, .05, w, .008, (0, tr, zc), 'teak', 2)]
    for z in (zc - w / 6, zc + w / 6): p.append(block(dp * .8, tr - WY0, .038, .007, (0, (tr + WY0) / 2, z), 'teak', 1))
    p.append(block(.34, .034, w + .12, .01, (.075, WY0 - .012, zc), 'teak', 2, 3))
    for z in (WZ0 - .035, WZ1 + .035): p.append(block(.018, h + .07, .07, .006, (T * .55 + .009, WY0 + h / 2, z), 'teak', 1))
    p.append(block(.018, .07, w + .14, .006, (T * .55 + .009, WY1 + .035, zc), 'teak', 2))
    # eight-pointed star lattice
    x0, x1, y0, y1 = WZ0 + t, WZ1 - t, tr + .025, WY1 - t; nx, ny = 14, 4; cx, cy = (x1 - x0) / nx, (y1 - y0) / ny; holes = []; R = min(cx, cy) * .47
    for i in range(nx):
        for j in range(ny): holes.append([(x0 + (i + .5) * cx + math.cos(k / 16 * 2 * math.pi) * (R * .74 if k % 2 else R), y0 + (j + .5) * cy + math.sin(k / 16 * 2 * math.pi) * (R * .74 if k % 2 else R)) for k in range(16)])
    j = slab_with_holes([(x1, y0), (x1, y1), (x0, y1), (x0, y0)], holes, .02, 0, 'teak'); j.data.transform(Matrix.Rotation(-math.pi / 2, 4, 'Z')); j.data.transform(Matrix.Diagonal((1, 1, 1, 1))); p.append(j)
    j.data.transform(Matrix.Translation((0, 0, 0)))
    for v in j.data.vertices: v.co.y = v.co.y  # lattice runs along z of the site: x -> -y in Blender, set by the rotation above
    o = join('window', *p); o.data.transform(Matrix.Translation(B((-LW / 2 - T * .55, 0, 0)))); return o

def rug(name, L, W_, m='rug', fringe=True, thick=.011, cuts=0):
    o = block(L, thick, W_, .004, (0, thick / 2, 0), m, 0)
    if cuts:  # enough rows to roll it up
        bm = bmesh.new(); bm.from_mesh(o.data)
        for i in range(1, cuts): bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=((i / cuts - .5) * L * .99, 0, 0), plane_no=(1, 0, 0))
        bm.to_mesh(o.data); bm.free()
    uv = o.data.uv_layers['UVMap'].data
    for l in o.data.loops: c = o.data.vertices[l.vertex_index].co; uv[l.index].uv = (c.x / L + .5, c.y / W_ + .5)
    parts = [o]; r = random.Random(9)
    if fringe:
        for s in (-1, 1):
            for i in range(34 if FAR[0] else 62):
                y = -W_ / 2 + (i + .5) / (34 if FAR[0] else 62) * W_; x = s * (L / 2 - .004); w = r.uniform(-.008, .008)
                parts.append(tube([Vector((x, y, .007)), Vector((x + s * .022, y + w * .4, .006)), Vector((x + s * (.055 + r.random() * .016), y + w, .004))], .0036, 'wool', False, 0))
    return join(name, *parts)

def plant(kind, height, name):
    """Plants keep whole leaves: some are taken away rather than every leaf being simplified."""
    if kind == 'monstera':
        o = model('potted_plant_02', height, name, None, {'potted_plant_02_leaves': 'leaf_b', 'potted_plant_02_pot': 'pot_b'})
    elif kind == 'pachira':
        o = model('pachira_aquatica_01', None, name, None, {'pachira_aquatica_01_leaves': 'leaf_a', 'pachira_aquatica_01_bark': 'bark'}, ('pachira_aquatica_01_leaves_c', 'pachira_aquatica_01_bark_c'))
        pot = model('planter_pot_clay', .30, 'pot', 900, 'clay'); pot.data.transform(Matrix.Diagonal((1.05, 1.05, 1, 1)))
        soil = lathe([(0, .255), (.15, .25)], 24, 'soil'); o.data.transform(Matrix.Translation((0, 0, .25))); o = join(name, o, pot, soil)
        top = max(v.co.z for v in o.data.vertices); o.data.transform(Matrix.Scale(height / top, 4))
    else:
        o = model('calathea_orbifolia_01', None, name, None, {'calathea_orbifolia_01': 'leaf_c'}, ('calathea_orbifolia_01_a',))
        pot = model('ceramic_vase_02', .3, 'pot', 900, 'glaze_white'); drop(pot, lambda n, c: c.z > .23); soil = lathe([(0, .222), (.088, .218)], 24, 'soil')
        o.data.transform(Matrix.Translation((0, 0, .2))); o = join(name, o, pot, soil); top = max(v.co.z for v in o.data.vertices); o.data.transform(Matrix.Scale(height / top, 4))
    return o

def prune(o, tris, keep_mats=('leaf_a', 'leaf_b', 'leaf_c')):
    """Removes whole leaves at random, then simplifies pots and soil."""
    rnd = random.Random(3); bm = bmesh.new(); bm.from_mesh(o.data); bm.faces.ensure_lookup_table(); seen = set(); isl = []
    leafy = {i for i, m in enumerate(o.data.materials) if m.name in keep_mats}
    for f in bm.faces:
        if f.index in seen or f.material_index not in leafy: continue
        st = [f]; seen.add(f.index); g = []
        while st:
            q = st.pop(); g.append(q)
            for e in q.edges:
                for h in e.link_faces:
                    if h.index not in seen: seen.add(h.index); st.append(h)
        isl.append(g)
    n = sum(len(g) for g in isl); big = max(len(g) for g in isl); print('leaves', o.name, len(isl), 'biggest', big, 'of', n)
    rnd.shuffle(isl); kill = []
    if big < n * .25:
        for g in isl:
            if n <= tris: break
            kill += g; n -= len(g)
        bmesh.ops.delete(bm, geom=kill, context='FACES')
    bm.to_mesh(o.data); bm.free()
    rest = [p for p in o.data.polygons if p.material_index not in leafy]
    leaves = len(o.data.polygons) - len(rest)
    if leaves > tris * 1.3:
        vg = o.vertex_groups.new(name='soft'); vg.add(list({v for p in o.data.polygons if p.material_index in leafy for v in p.vertices}), 1.0, 'REPLACE')
        active(o); d = o.modifiers.new('d', 'DECIMATE'); d.vertex_group = 'soft'; d.ratio = 1 - (leaves - tris) / len(o.data.polygons); apply(o); o.vertex_groups.clear(); rest = [p for p in o.data.polygons if p.material_index not in leafy]
    if len(rest) > 1600:
        vg = o.vertex_groups.new(name='hard'); vs = {v for p in rest for v in p.vertices}; vg.add(list(vs), 1.0, 'REPLACE')
        active(o); d = o.modifiers.new('d', 'DECIMATE'); d.vertex_group = 'hard'; d.ratio = max(.05, 1 - (len(rest) - 1500) / len(o.data.polygons)); apply(o); o.vertex_groups.clear()
    return o

def living():
    """Returns {group: [objects]}. Every object's origin is where it settles from."""
    G = {}
    # shell: the back wall is thick, so the arch and niche have real depth
    outline = wall_outline(-LW / 2, LW / 2, LH, arch(AX, AW, AS))
    back = slab_with_holes(outline, [arch(NX, NW, NY + NS, NY)], .52, .012, 'wall'); back.data.transform(Matrix.Translation(B((0, 0, BACK))))
    drop(back, lambda n, c: n.y > .9 or abs(c.x) > LW / 2 + .001 or c.z > LH + .001)
    left = slab_with_holes([(LD / 2 + .06, 0), (LD / 2 + .06, LH + .06), (-LD / 2 - .06, LH + .06), (-LD / 2 - .06, 0)], [[(-WZ0, WY0), (-WZ1, WY0), (-WZ1, WY1), (-WZ0, WY1)]], T, .01, 'wall')
    left.data.transform(Matrix.Rotation(math.pi / 2, 4, 'Z')); left.data.transform(Matrix.Translation((-LW / 2, 0, 0)))
    drop(left, lambda n, c: n.x < -.9 or c.z > LH + .002 or c.z < .001 or abs(c.y) > LD / 2 + .002)
    f = LD / 2; niche = quad((NX - .22, NY - .02, BACK - ND), (NX + .22, NY - .02, BACK - ND), (NX + .22, NY + .7, BACK - ND), (NX - .22, NY + .7, BACK - ND), 'wall')
    right = quad((LW / 2, 0, BACK), (LW / 2, 0, f), (LW / 2, LH, f), (LW / 2, LH, BACK), 'wall', 4); ceil = quad((-LW / 2, LH, BACK), (LW / 2, LH, BACK), (LW / 2, LH, f), (-LW / 2, LH, f), 'wall', 4)
    G['walls'] = [join('walls', back, left, niche, right, ceil)]
    fl = quad((-LW / 2, 0.02, f), (LW / 2, 0.02, f), (LW / 2, 0.02, A[0]), (-LW / 2, 0.02, A[0]), 'floor'); fl.name = 'floor'
    uv = fl.data.uv_layers['UVMap'].data
    for l in fl.data.loops: c = fl.data.vertices[l.vertex_index].co; uv[l.index].uv = ((c.x + LW / 2) / LW, (c.y + f) / (f - A[0]))
    G['floor'] = [fl]
    ax0, ax1 = AX - AW / 2, AX + AW / 2; F = .02
    sk = skirting([((-LW / 2, BACK), (ax0, BACK), (0, 1)), ((ax1, BACK), (LW / 2, BACK), (0, 1)), ((-LW / 2, BACK), (-LW / 2, f), (1, 0)), ((LW / 2, BACK), (LW / 2, f), (-1, 0)), ((ax0, BACK - .5), (ax0, BACK), (1, 0)), ((ax1, BACK - .5), (ax1, BACK), (-1, 0))], 'teak', 'skirting'); put(sk, (0, F, 0))
    S = [sk, window_frame()]
    sofa_at = (-.98, F, -1.42); so = sofa()
    for o in so: put(o, sofa_at)
    S += so
    top, legs = coffee_table(); tb = (-.62, F + .012, -.12)
    for o in (top, legs): put(o, tb); S.append(o)
    bk, bh = books('books', ['kota', 'paper_cover', 'rust']); put(bk, (tb[0] + .3, tb[1] + .367, tb[2] + .06), (0, .35, 0)); S.append(bk)
    pot = model('brass_pot_01', .13, 'pot', 1500, 'brass'); put(pot, (tb[0] - .27, tb[1] + .367, tb[2] - .06)); S.append(pot)
    bowl = lathe(curve_pts([(0, .004), (.03, 0), (.042, .006), (.07, .022), (.098, .05), (.106, .066), (.102, .066), (.09, .048), (.06, .02), (0, .012)], 2), 36, 'glaze_kota', sharp=2); bowl.name = 'bowl'; put(bowl, (tb[0] + .02, tb[1] + .367, tb[2] + .13)); S.append(bowl)
    S.append(put(easy_chair(), (1.02, F, .12), (0, -.92, 0)))
    for o in floor_lamp(): S.append(put(o, (-2.3, F, -1.56)))
    for o in pendant('pendant', 1.16): S.append(put(o, (-.62, 1.72, -.12)))
    for o in sconce(): S.append(put(o, (NX, 1.95, BACK)))
    S.append(put(model('brass_vase_03', .3, 'vase', 1500, 'brass'), (NX, NY + .012, BACK - .075)))
    for i, (x, a) in enumerate(((-1.72, 'art_0'), (-1.17, 'art_2'))): S.append(put(framed(f'frame_{i}', .4, .54, a), (x, 1.66, BACK)))
    for i, z in enumerate((-1.47, .93)): c = curtain(f'curtain_{i}', .5, 2.52, 6, seed=i + 2); put(c, (-LW / 2 + .1, 2.585, z), (0, math.pi / 2, 0)); S.append(c)
    rod = tube([B((-LW / 2 + .1, 2.6, -1.82)), B((-LW / 2 + .1, 2.6, 1.3))], .011, 'brass', False, 3)
    ends = [lathe([(0, -.02), (.017, -.012), (.02, 0), (.017, .012), (0, .02)], 16, at=(-LW / 2 + .1, 2.6, z)) for z in (-1.83, 1.31)]
    br = [tube([B((-LW / 2, 2.6, z)), B((-LW / 2 + .1, 2.6, z))], .007, 'brass', False, 1) for z in (-1.74, 1.22)]
    S.append(join('rod', rod, *ends, *br)); G['living'] = S
    G['living_plants'] = [put(prune(plant('monstera', .95, 'plant_a'), 7000), (2.3, F, -1.32), (0, .6, 0)), put(prune(plant('pachira', 1.4, 'plant_b'), 6000), (-2.24, F, 1.42), (0, 2.1, 0))]
    rg = rug('rug', 2.75, 1.75, cuts=110); put(rg, (-.5, F, -.02), (0, .02, 0)); G['rug'] = [rg]
    return G

def room_shell(k, z, door_w, spring, square=False, last=False):
    z0, z1 = z; m = f'wall_{k}'; dz = .22
    door = [(AX + door_w / 2, 0), (AX + door_w / 2, spring), (AX - door_w / 2, spring), (AX - door_w / 2, 0)] if square else arch(AX, door_w, spring, 0, 44)
    end = slab_with_holes(wall_outline(X0, X1, LH, door), [], dz, .012, m); end.data.transform(Matrix.Translation(B((0, 0, z1))))
    drop(end, lambda n, c: (n.y > .9) or abs(c.x - AX) > EW / 2 + .002 or c.z > LH + .002)
    for p in end.data.polygons:
        if abs(p.center.x - AX) < door_w / 2 + .013 and p.normal.y > -.7: p.material_index = 1
    end.data.materials.append(mat('reveal'))
    p = [end, quad((X0, 0, z0), (X0, 0, z1), (X0, LH, z1), (X0, LH, z0), m, 3), quad((X1, 0, z1), (X1, 0, z0), (X1, LH, z0), (X1, LH, z1), m, 3),
         quad((X0, LH, z1), (X1, LH, z1), (X1, LH, z0), (X0, LH, z0), 'ceiling', 3), quad((X0, 0, z0), (X1, 0, z0), (X1, 0, z1 - dz), (X0, 0, z1 - dz), f'floor_{k}', 3)]
    a, b = AX - door_w / 2, AX + door_w / 2; w = .055 if square else 0
    runs = [((X0, z1), (a - w, z1), (0, 1)), ((b + w, z1), (X1, z1), (0, 1)), ((X0, z1), (X0, z0), (1, 0)), ((X1, z1), (X1, z0), (-1, 0))]
    return [join(f'shell_{k}', *p), skirting(runs, {'a': 'paint_a', 'b': 'teak', 'c': 'oak'}[k], f'skirting_{k}')]

def room_a():
    FAR[0] = True
    S = room_shell('a', A, AW, 2.28, True); dw = AW / 2; z = A[1]
    S.append(join('doorframe', *[block(.04, 2.28, .27, .006, (AX + s * (dw - .018), 1.14, z - .11), 'teak', 1) for s in (-1, 1)], block(dw * 2, .04, .27, .006, (AX, 2.262, z - .11), 'teak', 0),
        *[block(.095, 2.36, .024, .008, (AX + s * (dw + .04), 1.18, z + .012), 'teak', 1, 3) for s in (-1, 1)], block(dw * 2 + .2, .1, .028, .008, (AX, 2.352, z + .014), 'teak', 0, 3)))
    tx, tz = AX - 1.3, (A[0] + A[1]) / 2 - .1
    apron = [block(.7, .07, .02, .004, (0, .69, s * .72), 'teak', 0) for s in (-1, 1)] + [block(.02, .07, 1.4, .004, (s * .34, .69, 0), 'teak', 2) for s in (-1, 1)]
    S.append(put(join('dining', block(.88, .032, 1.75, .012, (0, .742, 0), 'teak', 2, 4), *apron, *[beam((sx * .39, 0, sz * .8), (sx * .35, .73, sz * .73), .05, .05, .016, 'teak', .65, 3) for sx in (-1, 1) for sz in (-1, 1)]), (tx, 0, tz)))
    base = dining_chair('diner', cloth_m='linen')
    for i, (dx, d, s) in enumerate(((.66, .42, -1), (.7, -.44, -1), (-.62, .42, 1), (-.62, -.42, 1))): S.append(put(copy(base, f'diner_{i}'), (tx + dx, 0, tz + d), (0, s * math.pi / 2 + (i - 1.4) * .09, 0)))
    bpy.data.objects.remove(base)
    v = jar(2, .24, 'glaze_white', 1100, 'jar_a'); br = branch('twigs', .6, 5); br.data.transform(Matrix.Translation((0, 0, .17))); S.append(put(join('jar_a', v, br), (tx + .02, .758, tz + .28)))
    bowl = lathe(curve_pts([(0, .004), (.07, 0), (.09, .01), (.15, .05), (.185, .1), (.176, .1), (.14, .05), (.08, .018), (0, .014)], 2), 40, 'glaze_rust', sharp=2); S.append(put(bowl, (tx + .08, .758, tz - .3))); bowl.name = 'bowl_a'
    for o in pendant('pendant_a', 1.0): S.append(put(o, (tx, 1.66, tz)))
    cab = model('modern_wooden_cabinet', None, 'cabinet', 4200, 'cabinet'); cab.data.transform(Matrix.Diagonal((.82, .84, 1.06, 1))); S.append(put(cab, (X1 - .24, 0, tz - .12), (0, -math.pi / 2, 0))); h = .725
    S += [put(jar(4, .36, 'glaze_rust', 1000, 'jar_b'), (X1 - .25, h, tz - .78)), put(jar(1, .27, 'glaze_white', 1000, 'jar_c'), (X1 - .2, h, tz - .54))]
    b, bh = books('books_a', ['ink', 'paper_cover', 'ochre']); S.append(put(b, (X1 - .24, h, tz + .35), (0, 1.35, 0))); S.append(put(framed('frame_a0', .56, .75, 'art_1'), (AX + 1.32, 1.66, z)))
    S.append(put(framed('frame_a1', .5, .67, 'art_2'), (X1, 1.62, tz - .1), (0, -math.pi / 2, 0)))
    P = [put(prune(plant('monstera', 1.05, 'plant_c'), 4200), (X1 - .45, 0, A[1] + .48), (0, .7, 0))]
    return S, P

def room_b():
    S = room_shell('b', B_, AW, AS); zc = sum(B_) / 2; at = (X0 + .52, 0, zc)
    so = sofa('sofa_b', 'teak', 'linen', ('kota', 'rust', 'ochre'), None, 900)
    C4 = [put(o, at, (0, 0, 0)) for o in so]
    j = join('sofa_b', *C4); j.data.transform(Matrix.Translation(-j.location) @ Matrix.Translation(j.location)); active(j); bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    j.data.transform(Matrix.Translation(B(at)) @ Matrix.Rotation(math.pi / 2, 4, 'Z') @ Matrix.Translation(-B(at))); S.append(j)
    S.append(put(rug('rug_b', 2.6, 1.65), (AX + .05, .001, zc), (0, math.pi / 2, 0)))
    for i, y in enumerate((1.3, 1.78)):
        S.append(block(.25, .032, 1.55, .006, (X1 - .125, y, zc + .3), 'teak', 2)); S[-1].name = f'shelf_{i}'
        for s in (-1, 1): S.append(join(f'bracket_{i}{s}', block(.2, .014, .014, .003, (X1 - .1, y - .023, zc + .3 + s * .58), 'brass'), block(.012, .12, .014, .003, (X1 - .006, y - .08, zc + .3 + s * .58), 'brass')))
    S += [put(jar(2, .22, 'glaze_white', 800, 'jar_d'), (X1 - .13, 1.316, zc - .2)), put(jar(4, .27, 'glaze_kota', 800, 'jar_e'), (X1 - .13, 1.796, zc + .75)), put(model('brass_pot_01', .15, 'pot_b2', 1000, 'brass'), (X1 - .13, 1.796, zc + .25)), put(jar(1, .23, 'glaze_ink', 800, 'jar_f'), (X1 - .13, 1.316, zc + .72))]
    b, _ = books('books_b', ['rust', 'paper_cover', 'kota', 'ink']); S.append(put(b, (X1 - .13, 1.316, zc + .32), (0, 1.5, 0))); r = random.Random(5); row = []; z = zc - .38
    for i in range(8):
        t = r.uniform(.018, .034); hh = r.uniform(.17, .23); row.append(block(.15, hh, t, .002, (X1 - .12, 1.796 + hh / 2, z + t / 2), ['ink', 'paper_cover', 'rust', 'kota', 'ochre', 'paper_cover', 'ink', 'rust'][i])); z += t + .001
    S.append(join('books_b2', *row)); L = (AX + 1.72, 0, B_[1] + .72)
    for o in floor_lamp('lamp_b'): S.append(put(o, L))
    for i, d in enumerate((-.42, .42)): S.append(put(framed(f'frame_b{i}', .46, .62, f'art_{i}'), (X0, 1.62, zc + d), (0, math.pi / 2, 0)))
    P = [put(prune(plant('pachira', 1.5, 'plant_d'), 4200), (X0 + .5, 0, B_[1] + .5), (0, 1.2, 0))]
    return S, P

def room_c():
    S = room_shell('c', C, BWW, BWS, last=True); z = C[1]; r = BWW / 2; zf = z - .11; zc = C[0] - 2.05
    ring = slab_with_holes(arch(AX, BWW + .004, BWS, 0, 44), [arch(AX, BWW - .11, BWS, .055, 44)], .062, .006, 'oak'); ring.data.transform(Matrix.Translation(B((0, 0, zf + .031))))
    bars = [block(.032, BWS + r * .92, .036, .006, (AX + s * r / 3, (BWS + r * .92) / 2, zf), 'oak', 1) for s in (-1, 1)] + [block(BWW - .09 if y < BWS else 2 * math.sqrt(r * r - (y - BWS) ** 2) - .07, .032, .036, .006, (AX, y, zf), 'oak', 0) for y in (.65, 1.3, 1.95)]
    S.append(join('window_c', ring, *bars, block(BWW + .1, .03, .3, .008, (AX, .012, z - .06), 'oak', 0)))
    for i, s in enumerate((-1, 1)): S.append(put(curtain(f'curtain_c{i}', .5, 2.62, 6, seed=i + 5), (AX + s * 1.17, 2.655, z + .1)))
    S.append(join('rod_c', tube([B((AX - 1.6, 2.67, z + .1)), B((AX + 1.6, 2.67, z + .1))], .012, 'brass', False, 3), *[tube([B((AX + s * 1.5, 2.67, z)), B((AX + s * 1.5, 2.67, z + .1))], .007, 'brass', False, 1) for s in (-1, 1)]))
    bx = X0 + 1.08
    slats = [block(.024, .62, .05, .006, (-1.02, .72, q * .16), 'oak', 1) for q in range(-5, 6)]
    S.append(put(join('bed', block(2.06, .12, .05, .012, (0, .27, .84), 'oak', 0, 3), block(2.06, .12, .05, .012, (0, .27, -.84), 'oak', 0, 3), block(.05, .12, 1.72, .012, (1.02, .27, 0), 'oak', 2, 3), block(1.96, .03, 1.64, .004, (0, .25, 0), 'oak'), block(.05, .06, 1.8, .016, (-1.02, 1.05, 0), 'oak', 2, 3), *slats,
        *[beam((-1.02, 0, s * .86), (-1.02, 1.06, s * .86), .05, .05, .016, 'oak', .8, 3) for s in (-1, 1)], *[beam((1.0, 0, s * .82), (.98, .3, s * .82), .055, .055, .016, 'oak', .7, 3) for s in (-1, 1)]), (bx, 0, zc)))
    mt = cushion(1.95, .2, 1.62, 'sheet', 1.0, .02, .06, .005, 2, 'mattress', 20, 1600, .3); put(mt, (bx + .02, .39, zc)); S.append(mt)
    pl = [cushion(.44, .08, .68, 'sheet', 4.5, .07, .032, .003, 11 + i, f'bedpillow_{i}', 28, 1300) for i in range(2)]
    for i, p in enumerate(pl): S.append(put(p, (bx - .68, .59, zc + (-.4, .41)[i]), (0, (.05, -.07)[i], .32)))
    sm = cushion(.3, .07, .46, 'ochre', 4.5, .06, .026, .003, 9, 'bedpillow_2', 28, 1100); S.append(put(sm, (bx - .4, .66, zc + .02), (0, .1, .75))); bpy.context.view_layer.update()
    floor = quad((X0, 0, C[0]), (X1, 0, C[0]), (X1, 0, z), (X0, 0, z), 'tmp'); bed = bpy.data.objects['bed']
    cv = drape('cover', 1.35, 2.2, (bx + .42, .8, zc), [mt, bed, floor], 'rust_wash', .03, 48, .03, 0, .5, .006, 3200, .4); S.append(cv); bpy.data.objects.remove(floor)
    S.append(put(join('stool', lathe([(0, .43), (.17, .43), (.178, .436), (.178, .452), (.17, .458), (0, .46)], 40, 'oak'), *[beam((math.cos(a) * .19, 0, math.sin(a) * .19), (math.cos(a) * .12, .435, math.sin(a) * .12), .034, .034, .014, 'oak', .7, 3) for a in (.6, 2.7, 4.8)]), (X0 + .4, 0, zc + 1.2)))
    S.append(put(jar(2, .2, 'glaze_white', 800, 'jar_g'), (X0 + .37, .46, zc + 1.17))); b, _ = books('books_c', ['kota', 'paper_cover'], size=(.2, .14)); S.append(put(b, (X0 + .47, .46, zc + 1.29), (0, .5, 0)))
    S.append(put(easy_chair('chair_c', 'oak'), (AX + 1.38, 0, C[0] - 2.35), (0, -1.0, 0))); S.append(put(rug('rug_c', 1.9, 1.15, 'jute', False, .014), (AX + .72, .001, zc + .1), (0, .04, 0)))
    lp = model('modern_ceiling_lamp_01', None, 'globe', 1400, {'modern_ceiling_lamp_01_glass': 'globe', 'modern_ceiling_globe': 'globe', 'modern_ceiling_lamp_01': 'brass'}); S.append(put(lp, (AX + 1.35, LH - .95, C[0] - 1.5)))
    S.append(put(framed('frame_c0', .52, .7, 'art_0'), (X0, 1.72, zc), (0, math.pi / 2, 0)))
    P = [put(prune(plant('calathea', .82, 'plant_e'), 5000), (X1 - .42, 0, z + .5), (0, 2.4, 0))]
    return S, P
