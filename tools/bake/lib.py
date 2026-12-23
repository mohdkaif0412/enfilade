"""Modelling helpers for the Enfilade rooms. Everything is written in the site's coordinates:
x to the right, y up, z towards the viewer, in metres. `B()` turns that into Blender's z-up space."""
import bpy, bmesh, math, os, random
from mathutils import Matrix, Quaternion, Vector

def B(p): return Vector((p[0], -p[2], p[1]))

def mat(name):
    return bpy.data.materials.get(name) or bpy.data.materials.new(name)

def obj(name, me, material=None):
    o = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(o)
    if material: me.materials.append(mat(material))
    return o

def active(*objs):
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs: o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]

def apply(o):
    active(o); bpy.ops.object.convert(target='MESH'); return o

def metre_uv(o, grain=None, off=0.0, rest=None):
    """Box-projected UVs in metres; U runs along the grain. `rest` projects from the shape before cloth was simulated."""
    me = o.data
    uv = me.uv_layers.get('UVMap') or me.uv_layers.new(name='UVMap')
    co = rest or [v.co.copy() for v in me.vertices]
    if grain is None:
        d = [max(c[i] for c in co) - min(c[i] for c in co) for i in range(3)]
        grain = d.index(max(d))
    for p in me.polygons:
        a = [co[i] for i in p.vertices]
        n = Vector((0, 0, 0))
        for i in range(1, len(a) - 1): n += (a[i] - a[0]).cross(a[i + 1] - a[0])
        n = [abs(x) for x in n]
        rem = [i for i in range(3) if i != n.index(max(n))]
        u = grain if grain in rem else rem[0]; v = [i for i in rem if i != u][0]
        for li, vi in zip(p.loop_indices, p.vertices):
            uv.data[li].uv = (co[vi][u] + off, co[vi][v] + off * 0.37)
    return o

def soften(o, angle=None):
    for p in o.data.polygons: p.use_smooth = True
    if angle:
        active(o); bpy.ops.object.shade_smooth_by_angle(angle=angle)
    else:
        m = o.modifiers.new('wn', 'WEIGHTED_NORMAL'); m.keep_sharp = True; m.weight = 80
    return apply(o)

FAR = [False]  # pieces only ever seen from across a room get simpler edges
def raw_block(w, h, d, r=0.006, seg=2, taper=1.0):
    if FAR[0]: seg = 1
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1)
    for v in bm.verts:
        k = taper if v.co.z < 0 else 1.0
        v.co = Vector((v.co.x * w * k, v.co.y * d * k, v.co.z * h))
    r = min(r, w / 2.1, h / 2.1, d / 2.1)
    if r > 0: bmesh.ops.bevel(bm, geom=bm.edges[:], offset=r, segments=seg, affect='EDGES', profile=0.5)
    me = bpy.data.meshes.new('block'); bm.to_mesh(me); bm.free()
    return obj('block', me)

def block(w, h, d, r=0.006, at=(0, 0, 0), m='teak', grain=None, seg=2):
    o = raw_block(w, h, d, r, seg)
    g = None if grain is None else (0, 2, 1)[grain]
    metre_uv(o, g, random.random() * 7)
    o.data.materials.append(mat(m)); o.data.transform(Matrix.Translation(B(at)))
    return soften(o)

def beam(p, q, w, d, r=0.006, m='teak', taper=1.0, seg=2):
    a, b = B(p), B(q); v = b - a
    o = raw_block(w, v.length, d, r, seg, taper)
    metre_uv(o, 2, random.random() * 7)
    o.data.materials.append(mat(m))
    o.data.transform(Matrix.Translation((a + b) / 2) @ Vector((0, 0, 1)).rotation_difference(v).to_matrix().to_4x4())
    return soften(o)

def lathe(pts, seg=48, m='brass', at=(0, 0, 0), sharp=0.6):
    if FAR[0]: seg = max(12, round(seg * .6))
    bm = bmesh.new(); rings = []
    for x, y in pts:
        rings.append([bm.verts.new((0, 0, y))] if x < 1e-6 else [bm.verts.new((x * math.cos(2 * math.pi * i / seg), x * math.sin(2 * math.pi * i / seg), y)) for i in range(seg)])
    uv = bm.loops.layers.uv.new('UVMap'); run = 0.0
    for k, (a, b) in enumerate(zip(rings, rings[1:])):
        step = math.dist(pts[k], pts[k + 1]); rad = max(pts[k][0], pts[k + 1][0])
        for i in range(seg):
            j = (i + 1) % seg
            vs = [a[i % len(a)], a[j % len(a)], b[j % len(b)], b[i % len(b)]]
            vs = [v for n, v in enumerate(vs) if v not in vs[:n]]
            if len(vs) < 3: continue
            f = bm.faces.new(vs)
            for l in f.loops:
                on_a = l.vert in a; col = i if (l.vert is a[i % len(a)] or l.vert is b[i % len(b)]) else i + 1
                l[uv].uv = (col / seg * 2 * math.pi * rad, run + (0 if on_a else step))
        run += step
    me = bpy.data.meshes.new('lathe'); bm.to_mesh(me); bm.free()
    o = obj('lathe', me, m); o.data.transform(Matrix.Translation(B(at)))
    return soften(o, sharp)

def curve_pts(ctrl, n=10):
    """Smooth profile through control points (Catmull-Rom)."""
    out = []; P = [ctrl[0]] + list(ctrl) + [ctrl[-1]]
    for i in range(1, len(P) - 2):
        for k in range(n):
            t = k / n; a, b, c, d = P[i - 1], P[i], P[i + 1], P[i + 2]
            out.append(tuple(0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3) for j in range(2)))
    return out + [ctrl[-1]]

def tube(points, r, m='brass', closed=False, res=3, uvk=1.0):
    """Tube through points already in Blender space."""
    cu = bpy.data.curves.new('tube', 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = r; cu.bevel_resolution = res; cu.use_fill_caps = True
    s = cu.splines.new('POLY'); s.points.add(len(points) - 1); s.use_cyclic_u = closed
    for pt, p in zip(s.points, points): pt.co = (*p, 1)
    o = bpy.data.objects.new('tube', cu); bpy.context.scene.collection.objects.link(o); apply(o)
    metre_uv(o); o.data.materials.clear(); o.data.materials.append(mat(m))
    for p in o.data.polygons: p.use_smooth = True
    return o

def join(name, *objs):
    objs = [o for o in objs if o]
    active(*objs)
    if len(objs) > 1: bpy.ops.object.join()
    o = objs[0]; o.name = o.data.name = name
    return o

def put(o, at=(0, 0, 0), rot=(0, 0, 0), k=1.0):
    """Places an object with the site's Euler XYZ rotation, keeping its origin as the pivot."""
    from mathutils import Euler
    r = Euler(rot, 'XYZ').to_matrix().to_4x4(); C = Matrix(((1, 0, 0, 0), (0, 0, -1, 0), (0, 1, 0, 0), (0, 0, 0, 1)))
    o.matrix_world = Matrix.Translation(B(at)) @ C @ r @ C.inverted() @ Matrix.Scale(k, 4) @ o.matrix_world
    return o

def copy(o, name):
    n = o.copy(); n.data = o.data.copy(); n.name = n.data.name = name
    bpy.context.scene.collection.objects.link(n); return n

def simulate(frames):
    sc = bpy.context.scene; sc.frame_start, sc.frame_end = 1, frames
    for o in sc.objects:
        for m in o.modifiers:
            if m.type == 'CLOTH': m.point_cache.frame_start, m.point_cache.frame_end = 1, frames
    for f in range(1, frames + 1): sc.frame_set(f)

def cloth(o, *, pressure=0, gravity=1.0, shrink=0.0, stiff=15, bend=0.5, mass=0.3, collide=False, pin=None, thick=0.004):
    m = o.modifiers.new('cloth', 'CLOTH'); s = m.settings
    s.quality = 8; s.mass = mass; s.tension_stiffness = s.compression_stiffness = stiff; s.shear_stiffness = stiff / 3; s.bending_stiffness = bend; s.air_damping = 1.5
    s.shrink_min = shrink; s.effector_weights.gravity = gravity
    if pressure: s.use_pressure = True; s.uniform_pressure_force = pressure
    if pin: s.vertex_group_mass = pin
    m.collision_settings.use_collision = collide; m.collision_settings.distance_min = thick; m.collision_settings.collision_quality = 4
    return m

def bake_shape(o):
    dg = bpy.context.evaluated_depsgraph_get(); ev = o.evaluated_get(dg)
    co = [v.co.copy() for v in ev.data.vertices]
    o.modifiers.clear()
    for v, c in zip(o.data.vertices, co): v.co = c
    o.data.update(); return o

def cushion(w, h, d, m, pressure=2.5, grow=0.05, cell=0.03, pipe=0.0045, seed=1, name='cushion', frames=26, target=2200, crown=1.0):
    """An upholstered cushion: panels sewn into a box, filled with air until the cloth pulls and creases at the seams."""
    rnd = random.Random(seed); bm = bmesh.new()
    n = [max(3, round(s / cell)) for s in (w, d, h)]
    bmesh.ops.create_cube(bm, size=1)
    for ax, cuts in enumerate(n):
        es = [e for e in bm.edges if abs((e.verts[0].co - e.verts[1].co)[ax]) > 1e-4 and all(abs((e.verts[0].co - e.verts[1].co)[k]) < 1e-4 for k in range(3) if k != ax)]
        bmesh.ops.subdivide_edges(bm, edges=es, cuts=cuts - 1, use_grid_fill=True)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
    for v in bm.verts: v.co = Vector((v.co.x * w, v.co.y * d, v.co.z * h))
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    o = obj(name, me); rest = [v.co.copy() for v in me.vertices]
    thin = min(range(3), key=lambda i: (w, d, h)[i]); half = (w / 2, d / 2, h / 2)[thin]
    a, b = [i for i in range(3) if i != thin]; ha, hb = [(w / 2, d / 2, h / 2)[i] for i in (a, b)]
    loops = []
    for s in (-1, 1):
        ring = [v.index for v in me.vertices if abs(v.co[thin] - s * half) < 1e-4 and (abs(abs(v.co[a]) - ha) < 1e-4 or abs(abs(v.co[b]) - hb) < 1e-4)]
        ring.sort(key=lambda i: math.atan2(rest[i][b] / hb, rest[i][a] / ha)); loops.append(ring)
    for v in me.vertices: v.co += Vector((rnd.random() - .5, rnd.random() - .5, rnd.random() - .5)) * 0.002
    cloth(o, pressure=pressure, gravity=0.0, shrink=-grow, stiff=12, bend=0.25)
    simulate(frames); bake_shape(o)
    c = sum((v.co for v in me.vertices), Vector()) / len(me.vertices)
    for v in me.vertices: v.co -= c
    # filling settles, so the crown is lower than the air pressure alone would make it
    for v in me.vertices:
        z = v.co[thin]; edge = half * 0.8
        if abs(z) > edge: v.co[thin] = math.copysign(edge + (abs(z) - edge) * crown, z)
    metre_uv(o, 0, seed * 0.31, rest); me.materials.append(mat(m))
    for p in me.polygons: p.use_smooth = True
    seams = [tube([me.vertices[i].co.copy() for i in r[::2]], pipe, m, True, 1) for r in loops] if pipe and not FAR[0] else []
    k = target / max(1, sum(len(p.vertices) - 2 for p in me.polygons))
    if k < 1:
        dm = o.modifiers.new('d', 'DECIMATE'); dm.ratio = k; apply(o)
    return join(name, o, *seams)

def drape(name, w, d, at, over, m, cell=0.022, frames=45, turn=0.0, tilt=0.0, bend=0.3, thick=0.006, target=3500, mass=0.35, fringe=0):
    """A flat cloth let fall over other objects."""
    bm = bmesh.new(); bmesh.ops.create_grid(bm, x_segments=round(w / cell), y_segments=round(d / cell), size=0.5)
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    for v in me.vertices: v.co = Vector((v.co.x * w, v.co.y * d, 0.004 * math.sin(v.co.x * 19) * math.cos(v.co.y * 23)))
    rest = [Vector((v.co.x, v.co.y, 0)) for v in me.vertices]
    o = obj(name, me); me.transform(Matrix.Translation(B(at)) @ Matrix.Rotation(turn, 4, 'Z') @ Matrix.Rotation(tilt, 4, 'Y'))
    for c in over:
        c.modifiers.new('hit', 'COLLISION'); c.collision.thickness_outer = 0.006; c.collision.cloth_friction = 22
    cl = cloth(o, stiff=14, bend=bend, mass=mass, collide=True, thick=thick)
    cl.collision_settings.use_self_collision = True; cl.collision_settings.self_distance_min = 0.006
    simulate(frames); bake_shape(o)
    for c in over: c.modifiers.remove(c.modifiers['hit'])
    metre_uv(o, 0, 0.2, rest); me.materials.append(mat(m))
    for p in me.polygons: p.use_smooth = True
    ends = []
    if fringe:
        edge = max(r.x for r in rest); rnd = random.Random(4)
        for s in (-1, 1):
            row = sorted([i for i, r in enumerate(rest) if abs(r.x - s * edge) < 1e-4], key=lambda i: rest[i].y)
            for i in row[::2]:
                p = me.vertices[i].co.copy(); ends.append(tube([p, p + Vector((rnd.uniform(-.006, .006), rnd.uniform(-.006, .006), -fringe * .5)), p + Vector((rnd.uniform(-.012, .012), rnd.uniform(-.012, .012), -fringe))], 0.0028, m, False, 0))
    sm = o.modifiers.new('s', 'SMOOTH'); sm.factor = 0.4; sm.iterations = 2
    k = target / max(1, sum(len(p.vertices) - 2 for p in me.polygons))
    if k < 1:  # the hem keeps every point, so it stays a clean line
        hem = {v for e in o.data.edges for v in e.vertices if e.use_edge_sharp} or {i for i, r in enumerate(rest) if abs(abs(r.x) - w / 2) < 1e-3 or abs(abs(r.y) - d / 2) < 1e-3}
        vg = o.vertex_groups.new(name='in'); vg.add([i for i in range(len(rest)) if i not in hem], 1.0, 'REPLACE'); dm = o.modifiers.new('d', 'DECIMATE'); dm.ratio = k; dm.vertex_group = 'in'; dm.vertex_group_factor = 10
    apply(o); o.vertex_groups.clear()
    return join(name, o, *ends)

def curtain(name, w, h, folds, m='linen_sheer', seed=1, cols=9, rows=14):
    """Pleated linen hanging from a rod: tight pleats at the top that relax and wander towards the hem. Origin at the top centre."""
    rnd = random.Random(seed); bm = bmesh.new(); uv = bm.loops.layers.uv.new('UVMap'); nx = folds * cols; g = []
    ph = [rnd.uniform(-.5, .5) for _ in range(folds + 1)]; am = [rnd.uniform(.75, 1.25) for _ in range(folds + 1)]
    for j in range(rows + 1):
        t = j / rows; row = []
        for i in range(nx + 1):
            s = i / nx; f = s * folds; k = int(min(f, folds - 1)); u = f - k; u2 = u * u * (3 - 2 * u)
            a = am[k] * (1 - u2) + am[k + 1] * u2; p = ph[k] * (1 - u2) + ph[k + 1] * u2
            depth = (0.028 + 0.022 * t) * a
            y = math.sin((f + p * t * 0.5) * 2 * math.pi) * depth + 0.012 * math.sin(s * 5 + t * 3) * t
            x = (s - .5) * w * (1 + 0.05 * t) + math.cos((f + p * t) * 4 * math.pi) * 0.006
            row.append(bm.verts.new((x, y, -t * h)))
        g.append(row)
    for j in range(rows):
        for i in range(nx):
            f = bm.faces.new((g[j][i], g[j + 1][i], g[j + 1][i + 1], g[j][i + 1])); f.smooth = True
            for l, (a, b) in zip(f.loops, ((i, j), (i, j + 1), (i + 1, j + 1), (i + 1, j))): l[uv].uv = (a / nx * w * 2.1, b / rows * h)
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    return obj(name, me, m)

ASSETS = os.environ.get('ASSETS', '')
def model(src, height=None, name=None, tris=None, rename=None, keep=None):
    """A Poly Haven model, joined, stood on its base at the origin and simplified for the web."""
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=f'{ASSETS}/models/{src}/{src}.gltf')
    new = [o for o in bpy.data.objects if o not in before]
    ms = [o for o in new if o.type == 'MESH' and (not keep or o.name.startswith(keep))]
    for o in new: o.animation_data_clear()
    for o in ms:
        mw = o.matrix_world.copy(); o.parent = None; o.data.transform(mw); o.matrix_world = Matrix()
    for o in new:
        if o not in ms: bpy.data.objects.remove(o)
    o = join(name or src, *ms)
    for l in [l for l in o.data.uv_layers][1:]: o.data.uv_layers.remove(l)
    o.data.uv_layers[0].name = 'UVMap'
    lo = [min(v.co[i] for v in o.data.vertices) for i in range(3)]; hi = [max(v.co[i] for v in o.data.vertices) for i in range(3)]
    k = height / (hi[2] - lo[2]) if height else 1
    o.data.transform(Matrix.Scale(k, 4) @ Matrix.Translation((-(lo[0] + hi[0]) / 2, -(lo[1] + hi[1]) / 2, -lo[2])))
    n = sum(len(p.vertices) - 2 for p in o.data.polygons)
    if tris and n > tris: d = o.modifiers.new('d', 'DECIMATE'); d.ratio = tris / n; apply(o)
    for i, s in enumerate(o.data.materials):
        if rename: o.data.materials[i] = mat(rename if isinstance(rename, str) else rename.get(s.name.split('.')[0], s.name))
    return o
