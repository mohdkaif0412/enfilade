"""The six concept rooms and the process model. Every set returns nothing: it fills the scene."""
from kit import *

VIEWS = {  # from, to, vertical angle. Heights are standing or sitting eye level; lenses 28 to 50 mm.
    'the-courtyard-flat': dict(main=((.95, 1.3, 4.15), (-.1, 1.12, -2), 42), detail=((1.25, 1.12, 1.25), (-.62, .74, -.95), 36), wide=((-2.0, 1.25, 2.3), (1.55, .82, -1.7), 42)),
    'monsoon-kitchen': dict(main=((.82, 1.42, 3.5), (-.3, 1.12, -2), 45), detail=((.35, 1.42, .3), (-1.5, 1.2, -1.02), 39), wide=((-.62, 1.4, 1.9), (.5, 1.05, -2.4), 45)),
    'house-of-cane': dict(main=((1.4, 1.4, 5.2), (-.25, 1.45, -2.5), 45), detail=((1.7, 1.2, 1.55), (.4, .98, -2.6), 38), wide=((-2.7, 1.3, 2.6), (1.35, .78, -1.9), 40)),
    'the-quiet-office': dict(main=((1.6, 1.4, 3.3), (-.5, 1.12, -2), 48), detail=((.95, 1.3, 1.35), (-.6, .93, -1.0), 34), wide=((-2.6, 1.4, 2.6), (1.5, 1.12, -2.5), 43)),
    'terracotta-room': dict(main=((1.05, 1.3, 3.6), (-.1, .98, -2), 43), detail=((.0, 1.08, .55), (1.35, .78, -2), 37), wide=((1.95, 1.3, 1.6), (-1.25, .78, -1.5), 45)),
    'builder-floor-no-2': dict(main=((-.85, 1.35, 3.6), (.25, 1.1, -2), 46), detail=((1.5, 1.2, 1.6), (-.4, .8, -1.2), 37), wide=((-2.1, 1.35, 1.9), (1.9, .98, -1.9), 43)),
}
EXPOSURE = {'the-courtyard-flat': .35, 'monsoon-kitchen': .45, 'house-of-cane': .15, 'the-quiet-office': .35, 'terracotta-room': .55, 'builder-floor-no-2': .5}
HIDE = {('monsoon-kitchen', 'wide'): 'pd', ('builder-floor-no-2', 'detail'): 'pd', ('the-quiet-office', 'detail'): 'twigs'}  # a photographer would lift these out of frame

def courtyard(bare):
    w, d, h = 5.6, 5, 3.1; room(w, d, h, 'lime', 'terracotta', 4.6, left=[(-.2, .85, 1.3, 1.45)], door=arch(.2, 2.3, 1.4, 0, 60), bare=bare, sk=None)
    # the paved court beyond the arch
    c = 'concrete' if bare else 'lime'; quad((-3.4, -.02, -d / 2 - .2), (3.8, -.02, -d / 2 - .2), (3.8, -.02, -d / 2 - 3.2), (-3.4, -.02, -d / 2 - 3.2), 'slab' if bare else 'terracotta'); put(block(7.2, 2.5, .22, .02, (0, 1.25, 0), c, 0), (.2, 0, -d / 2 - 3.2)); glow('sky', (-9, 1, -11), (9, 1, -11), (9, 9, -11), (-9, 9, -11), (.84, .92, 1), 3.4)
    for s in (-1, 1): put(block(.22, 2.5, 3.1, .02, (0, 1.25, 0), c, 2), (.2 + s * 3.4, 0, -d / 2 - 1.75))
    sun((-2.6, 7, -5.2), 6); light('AREA', (.2, 3.6, -d / 2 - 1.7), 210, (.9, .95, 1), (.2, 0, -d / 2 - 1.2), (4, 2.6), spec=False); daylight('left', -.2, .85, 1.3, 1.45, 60); bounce(60, (.92, .97, 1))
    if bare: glow('outside', (-w / 2 - 1.1, 0, 3), (-w / 2 - 1.1, 0, -3), (-w / 2 - 1.1, 3.4, -3), (-w / 2 - 1.1, 3.4, 3), (.92, .96, 1), 3.2, True); return
    window('left', -.2, .85, 1.3, 1.45, cols=1, transom=.68)
    green('pachira', 1.95, (1.02, -.02, -d / 2 - 1.55), .5); green('monstera', 1.0, (-.55, -.02, -d / 2 - 2.2), 1.2); green('calathea', .8, (1.95, -.02, -d / 2 - 2.3), 2)
    # jhoola: a teak seat on brass rods
    sw, sd, y = 1.6, .64, .44; g = [block(sw, .05, sd, .014, (0, y, 0), 'teak', 0, 4), beam((-sw / 2, y + .45, -sd / 2 + .03), (sw / 2, y + .45, -sd / 2 + .03), .042, .052, .016, 'teak', 1, 4)] + [beam((x, y, -sd / 2 + .035), (x, y + .45, -sd / 2 + .03), .026, .026, .009, 'teak', 1, 3) for x in [i * .19 for i in range(-4, 5)]] + [beam((s * (sw / 2 - .03), y, -sd / 2 + .035), (s * (sw / 2 - .03), y + .45, -sd / 2 + .03), .04, .04, .014, 'teak', 1, 3) for s in (-1, 1)]
    for a in (-1, 1):
        for b in (-1, 1):
            x, z = a * (sw / 2 - .07), b * (sd / 2 - .06); g.append(tube([B((x, y - .03, z)), B((x, h, z))], .0075, 'brass', False, 4)); g += [lathe([(.0075, q - .03), (.013, q - .022), (.021, q - .008), (.021, q + .008), (.013, q + .022), (.0075, q + .03)], 28, 'brass', (x, 0, z)) for q in (.66, 1.14, 1.62, 2.1, 2.58)]; g.append(lathe([(0, y - .045), (.02, y - .042), (.02, y - .028), (0, y - .025)], 24, 'brass', (x, 0, z)))
    st = cushion(sw - .1, .075, sd - .06, 'linen', 1.8, .035, .03, .004, 4, 'pad', 26, 9000, .4); g.append(put(st, (0, y + .068, .01)))
    a = cushion(.46, .46, .05, 'rust', 5, .06, .02, .0035, 8, 'p', 30, 9000); g.append(put(a, (-.52, y + .305, -.1), (-.3, .22, .08))); a = cushion(.55, .33, .05, 'ochre', 5, .06, .02, .0035, 5, 'q', 30, 9000); g.append(put(a, (.44, y + .25, -.12), (-.36, -.14, -.03)))
    group(g, (-.5, 0, -.72), .12); r = rug('rug', 2.75, 1.75); put(r, (-.45, .001, -.25), (0, .1, 0))
    put(easy_chair(), (1.72, 0, -.5), (0, -.8, 0)); tb = (1.02, 0, .32); put(lathe(curve_pts([(0, 0), (.165, 0), (.182, .012), (.165, .1), (.135, .2), (.16, .34), (.215, .41), (.226, .43), (.222, .445), (0, .445)], 5), 90, 'clay', sharp=.5), tb)
    bowl(.12, 'brass', (tb[0], .445, tb[2] + .04)); urn(3, .62, (-2.4, 0, -2.08)); stack(['kota', 'paper_cover'], (tb[0] - .06, .445, tb[2] - .1), .4, (.19, .13)); put(framed('f', .56, .76, 'art_1'), (-1.95, 1.62, -d / 2))

def kitchen(bare):
    w, d, h = 3.4, 4.9, 2.85; bz, lx = -d / 2, -w / 2; room(w, d, h, 'white', 'floor_kota', 4.1, back=[(.1, 1.08, 1.5, 1.15)], bare=bare, sk=None); daylight('back', .1, 1.08, 1.5, 1.15, 95); sun((1.7, 3.6, -6), 7); bounce(48)
    if bare: glow('outside', (-3, 0, bz - 1.3), (3, 0, bz - 1.3), (3, 3.5, bz - 1.3), (-3, 3.5, bz - 1.3), (.92, .96, 1), 3.2, True); return
    window('back', .1, 1.08, 1.5, 1.15, cols=2, transom=0)
    def front(fw, fh): return [block(fw - .006, fh - .006, .014, .002, (0, 0, 0), 'green')] + [q for a in (-1, 1) for q in (block(.058, fh - .006, .012, .003, (a * (fw / 2 - .032), 0, .012), 'green'), block(fw - .12, .058, .012, .003, (0, a * (fh / 2 - .032), .012), 'green'))]
    def knob(at): o = lathe(curve_pts([(0, 0), (.007, 0), (.006, .012), (.015, .02), (.016, .027), (0, .033)], 4), 32, 'brass'); o.data.transform(Matrix.Rotation(P / 2, 4, 'X')); return put(o, at)
    def pull(at): return put(join('pull', beam((-.075, 0, .03), (.075, 0, .03), .011, .011, .005, 'brass', 1, 3), *[beam((s * .058, 0, 0), (s * .058, 0, .03), .008, .008, .003, 'brass') for s in (-1, 1)]), at)
    def run(at, turn, n, uw, drawers):
        L = n * uw; g = [block(L, .76, .55, .002, (0, .48, -.305), 'green'), block(L, .1, .5, .002, (0, .05, -.33), 'dark'), block(L + .02, .034, .635, .005, (0, .88, -.29), 'kota_top', 0, 3)]
        for i in range(n):
            x = -L / 2 + (i + .5) * uw
            for y, fh in ([(.76, .2), (.53, .26), (.25, .3)] if i in drawers else [(.48, .76)]):
                g.append(put(join('f', *front(uw, fh)), (x, y, -.012))); g.append(pull((x, y, .006)) if i in drawers else knob((x + (-1 if i % 2 else 1) * (uw / 2 - .036), .77, .006)))
        group(g, at, turn)
    run((lx + .6, 0, -.35), P / 2, 6, .5, (1, 4)); run((.3, 0, bz + .6), 0, 5, .56, (0, 4)); block(.6, .9, .62, .002, (lx + .31, .45, bz + .31), 'green'); block(.62, .034, .64, .005, (lx + .31, .88, bz + .31), 'kota_top')
    block(.016, .5, 4.02, .003, (lx + .008, 1.147, -.45), 'kota_top', 2); X = lx + .13
    for y in (1.55, 1.95):
        block(.25, .036, 2.5, .008, (lx + .125, y, -.45), 'teak', 2, 4)
        for z in (-1.05, 0, 1.05): block(.19, .012, .014, .004, (lx + .095, y - .024, z - .45), 'brass'); block(.01, .1, .014, .003, (lx + .006, y - .07, z - .45), 'brass')
    y = 1.569; pots((X, y, -1.36), .19); pots((X, y, -1.07), .15); vase(2, .25, 'glaze_white', (X, y, -.74))
    for i in range(5): bowl(.085, 'glaze_white', (X, y + i * .02, -.38), .42)
    for i in range(3): bowl(.1, 'brass', (X, y + i * .024, -.06), .42)
    vase(4, .22, 'glaze_rust', (X, y, .28)); vase(1, .2, 'glaze_kota', (X, y, .56)); y = 1.969
    for z, r, m in ((-1.42, .052, 'glaze_white'), (-1.27, .052, 'glaze_white'), (-1.12, .052, 'glaze_white'), (-.55, .062, 'glaze_kota'), (-.39, .062, 'glaze_kota'), (.05, .055, 'clay'), (.2, .055, 'clay')): put(lathe([(0, 0), (r * .96, 0), (r, .006), (r, r * 2.5), (r * .97, r * 2.6), (r * .8, r * 2.64), (r * .8, r * 2.7)], 48, m), (X, y, z)); put(lathe([(r * .86, r * 2.68), (r * .9, r * 2.72), (r * .9, r * 2.9), (r * .84, r * 2.96), (0, r * 2.96)], 48, 'teak'), (X, y, z))
    pots((X, y, -.82), .17); stack(['rust', 'paper_cover', 'kota'], (X, y, .5), 1.57, (.23, .17))
    t = .897; put(block(.3, .024, .46, .01, (0, .012, 0), 'teak', 2, 4), (lx + .33, t, .5), (0, .15, 0)); bowl(.15, 'glaze_white', (lx + .3, t, .02), .5); urn(1, .34, (lx + .26, t, -1.2)); rd = random.Random(3)
    for i in range(6): put(lathe(curve_pts([(0, .0), (.02, .002), (.033, .024), (.031, .042), (.012, .058), (0, .055)], 5), 28, 'ochre', sharp=2), (lx + .3 + rd.uniform(-.055, .055), t + .024 + .012 * (i > 3), .02 + rd.uniform(-.055, .055)), (rd.random(), 0, rd.random()))
    from mathutils import Vector as V; pts = [B(p) for p in ((.1, t, bz + .12), (.1, 1.12, bz + .12), (.1, 1.2, bz + .14), (.1, 1.245, bz + .2), (.1, 1.235, bz + .27), (.1, 1.18, bz + .3))]; tube(pts, .011, 'brass', False, 5); put(lathe([(0, 0), (.026, 0), (.026, .01), (.014, .02), (.012, .05)], 40), (.1, t, bz + .12)); beam((.13, .95, bz + .12), (.2, .975, bz + .12), .012, .012, .005, 'brass')
    block(.6, .003, .4, .001, (.1, .8985, bz + .36), 'steel'); block(.55, .002, .35, .0008, (.1, .9008, bz + .36), 'dark'); green('calathea', .42, (1.05, t, bz + .24), .7)
    g = [block(1.8, 2.35, .57, .002, (0, 1.225, -.315), 'green'), block(1.8, .05, .5, .002, (0, .025, -.33), 'dark')]
    for i in range(3):
        for y, fh in ((.78, 1.36), (1.93, .92)): g.append(put(join('f', *front(.6, fh)), (-.6 + i * .6, y, -.012))); g.append(knob((-.6 + i * .6 + (-.264 if i % 2 else .264), 1.3 if y < 1 else 1.58, .006)))
    group(g, (w / 2 - .62, 0, -1.1), -P / 2)
    for o in pendant('pd', h - 1.92 - .238): put(o, (-.12, 1.92, .1))
    lit((-.12, 1.955, .1), 14)

def cane(bare):
    w, d, h = 7, 6.4, 4; W = [(1.6, .12, 1.35, 3.1), (-.3, .12, 1.35, 3.1)]; room(w, d, h, 'lime', None if not bare else 'slab', 5.9, left=W, bare=bare, sk='oak')
    for o in W: daylight('left', *o, 26)
    sun((-6, 5.0, 1.5), 7.5); bounce(75)
    if bare: glow('outside', (-w / 2 - 1.1, -1, 7), (-w / 2 - 1.1, -1, -7), (-w / 2 - 1.1, 5, -7), (-w / 2 - 1.1, 5, 7), (.92, .96, 1), 3.2, True); return
    boards(w, d, 5.9, 'boards_oak', .17)
    for o in W: window('left', *o, m='oak', cols=1, transom=.72)
    for i, z in enumerate((2.5, .66, -1.2)): put(curtain(f'c{i}', .56, 3.42, 6, 'linen_sheer', i + 2, 11, 34), (-w / 2 + .12, 3.46, z), (0, P / 2, 0))
    tube([B((-w / 2 + .12, 3.48, 2.95)), B((-w / 2 + .12, 3.48, -1.7))], .012, 'brass', False, 4)
    pw, ph = .98, 3.3
    for i in range(6):
        g = [block(pw - .11, .075, .036, .006, (0, y, 0), 'oak', 0, 3) for y in (.04, 1.05, ph - .04)] + [block(.055, ph, .042, .008, (s * (pw / 2 - .028), ph / 2, 0), 'oak', 1, 3) for s in (-1, 1)]
        for y0, y1 in ((.075, 1.015), (1.085, ph - .075)): g.append(quad((-pw / 2 + .05, y0, 0), (pw / 2 - .05, y0, 0), (pw / 2 - .05, y1, 0), (-pw / 2 + .05, y1, 0), 'cane_screen'))
        put(join('screen', *g), (-2.45 + i * .968, .018, -2.72), (0, (1 if i % 2 else -1) * .15, 0))
    r = block(3.9, .016, 2.7, .007, (0, .008, 0), 'pale_rug', 0, 3); put(r, (0, .016, -.1)); f = .03
    group(sofa('sa', 'oak', 'linen', ('ochre', 'olive', 'cotton'), 'throw', 9000), (-.2, f, -1.4)); group(sofa('sb', 'oak', 'linen', ('cotton', 'ochre', 'olive'), None, 9000), (2.2, f, .2), -P / 2)
    put(easy_chair('ch', 'oak'), (-1.95, f, .25), (0, 1.1, 0))
    for o in coffee_table('oak'): o.data.transform(Matrix.Diagonal((1.15, 1.25, 1.03, 1))); put(o, (.05, f, .1), (0, .1, 0))
    T = f + .378; bowl(.15, 'glaze_white', (-.22, T, .1)); stack(['olive', 'paper_cover', 'ochre'], (.3, T, .05), .4); vase(4, .2, 'glaze_kota', (.08, T, .3))
    ribs = [(math.sin(a) * .46 * (1 + .012 * math.cos(i * 2.8)) + .012, -math.cos(a) * .36) for i in range(120) for a in [i / 119 * P]]; put(lathe(ribs, 96, 'paper', sharp=2), (.05, 2.78, -.2)); tube([B((.05, 3.1, -.2)), B((.05, h, -.2))], .003, 'cord'); lit((.05, 2.78, -.2), 26, (1, .74, .48), .12)
    green('pachira', 1.9, (3.0, .016, -2.05), .8); green('monstera', .95, (-2.95, .016, -2.05), 2.4)

def office(bare):
    w, d, h = 6.8, 5.6, 3; W = [(.9, .85, 1.7, 1.7), (-1.2, .85, 1.7, 1.7)]; room(w, d, h, 'white', None if not bare else 'slab', 4.1, left=W, bare=bare, sk='ash')
    for o in W: daylight('left', *o, 34)
    sun((-6, 4.6, 2.0), 6.5); bounce(70)
    if bare: glow('outside', (-w / 2 - 1.1, -1, 7), (-w / 2 - 1.1, -1, -7), (-w / 2 - 1.1, 5, -7), (-w / 2 - 1.1, 5, 7), (.92, .96, 1), 3.2, True); return
    boards(w, d, 4.1, 'boards_ash', .19)
    for o in W: window('left', *o, m='ash', cols=1, transom=0)
    for i in range(6):
        for j in range(2):
            o = block(1.127, 1.445, .02, .003, (0, 0, 0), 'cork', 0)
            for l in o.data.uv_layers['UVMap'].data: l.uv = (l.uv[0] + i * .7, l.uv[1] + j * 1.3)
            put(o, (-w / 2 + .575 + i * 1.13, .815 + j * 1.45, -d / 2 + .012))
    for i, m in enumerate(('felt_pale', 'felt_dark', 'felt_pale', 'felt_clay', 'felt_pale', 'felt_dark', 'felt_pale', 'felt_pale', 'felt_dark')):
        block(4.6, .34, .034, .012, (.1, h - .32, -2.2 + i * .46), m, 0, 3); [tube([B((.1 + s * 1.9, h - .15, -2.2 + i * .46)), B((.1 + s * 1.9, h, -2.2 + i * .46))], .0015, 'cord') for s in (-1, 1)]
    X, Z, f = -.75, -.35, .016; T = f + .752
    g = [block(2.3, .034, 1.15, .012, (0, .735, 0), 'ash', 0, 4), block(2.1, .36, .03, .011, (0, .932, 0), 'felt_dark', 0, 3)]
    for x in (-1, 1): g += [beam((x * 1.0, 0, z * .5), (x * .88, .72, z * .38), .055, .045, .016, 'ash', .75, 3) for z in (-1, 1)] + [block(.036, .06, .78, .006, (x * .88, .688, 0), 'ash', 2)]
    group(g, (X, f, Z)); base = dining_chair('dc', 'ash', cloth_m='felt_clay'); two = copy(base, 'dd'); [two.data.materials.__setitem__(i, mat('felt_dark')) for i, m in enumerate(two.data.materials) if m.name == 'felt_clay']
    for x, z, a in ((-.55, .74, P - .12), (.58, .82, P + .3), (-.55, -.78, .1), (.55, -.78, -.08)): put(copy(base if z > 0 else two, 'c'), (X + x, f, Z + z), (0, a, 0))
    for o in (base, two): bpy.data.objects.remove(o)
    lap = [block(.31, .012, .215, .005, (0, .006, 0), 'steel', 0, 3), block(.27, .002, .1, .0008, (0, .0125, -.03), 'dark'), block(.1, .002, .06, .0008, (0, .0125, .06), 'dark')]; sc = [put(block(.31, .2, .006, .003, (0, .1, 0), 'steel', 0), (0, .01, -.105), (-.28, 0, 0)), put(block(.296, .186, .002, .0008, (0, .1, .0035), 'screen'), (0, .01, -.105), (-.28, 0, 0))]
    group(lap + sc, (X - .55, T, Z + .3), .08); stack(['felt_clay', 'paper_cover', 'felt_dark'], (X + .32, T, Z + .33), .2); vase(2, .22, 'glaze_white', (X + .9, T, Z + .2), .4); put(lathe(curve_pts([(0, .004), (.03, 0), (.038, .01), (.04, .085), (.037, .085), (.034, .012), (0, .01)], 4), 48, 'glaze_kota', sharp=1), (X - .2, T, Z + .4))
    g = [lathe([(0, 0), (.088, 0), (.092, .003), (.092, .013), (.086, .017), (0, .018)], 64, 'dark'), tube([B((0, .01, 0)), B((-.12, .34, 0))], .006, 'dark', False, 3), tube([B((-.12, .34, 0)), B((.17, .5, 0))], .006, 'dark', False, 3), lathe([(0, -.012), (.014, -.012), (.014, .012), (0, .012)], 24, 'dark', (-.12, .34, 0))]
    sh = lathe(curve_pts([(.08, 0), (.074, .034), (.05, .082), (.022, .106), (0, .112)], 5), 64, 'dark', sharp=2); sh2 = lathe(curve_pts([(.0785, .001), (.0725, .033), (.049, .08), (.02, .102), (0, .108)], 5), 64, 'enamel', sharp=2); g += [put(sh, (.19, .405, 0), (0, 0, .15)), put(sh2, (.19, .405, 0), (0, 0, .15))]; group(g, (X + .62, T, Z + .3), .5); lit((X + .62 + .19 * math.cos(.5), T + .43, Z + .3 - .19 * math.sin(.5)), 3, radius=.02)
    S = (2.35, f, -d / 2 + .24); group([block(1.7, .028, .34, .005, (0, y, 0), 'ash', 0) for y in (.05, .55, 1.05, 1.55, 2.05)] + [block(.028, 2.03, .335, .005, (x, 1.03, 0), 'ash', 1) for x in (-.84, 0, .84)], S)
    for i, (x, y) in enumerate(((-.42, .065), (.42, .065), (.42, .565), (-.42, 1.565))): put(block(.6, .3, .28, .014, (0, .15, 0), ('felt_pale', 'felt_dark', 'felt_clay')[i % 3], 0, 3), (S[0] + x, S[1] + y, S[2]))
    spines((S[0] - .8, S[1] + .565, S[2]), 13, 3); spines((S[0] + .06, S[1] + 1.065, S[2]), 11, 8); vase(4, .3, 'glaze_rust', (S[0] - .42, S[1] + 1.065, S[2])); vase(1, .24, 'glaze_white', (S[0] + .3, S[1] + 1.565, S[2])); stack(['ink', 'paper_cover'], (S[0] + .58, S[1] + 1.565, S[2]), .2)
    green('monstera', 1.15, (-2.9, f, -2.2), .4); green('calathea', .5, (2.78, f + 2.065, -d / 2 + .24), 2)

def bedroom(bare):
    w, d, h = 4.6, 4.5, 2.9; bz = -d / 2; room(w, d, h, 'clay_wall', None if not bare else 'slab', 4.2, left=[(-.35, .7, 1.45, 1.75)], bare=bare, sk='walnut'); daylight('left', -.35, .7, 1.45, 1.75, 42); sun((-5.5, 4.2, 1.6), 7, (1, .82, .6)); bounce(40)
    if bare: glow('outside', (-w / 2 - 1.1, -1, 7), (-w / 2 - 1.1, -1, -7), (-w / 2 - 1.1, 4, -7), (-w / 2 - 1.1, 4, 7), (.92, .96, 1), 3.2, True); return
    boards(w, d, 4.2, 'boards_walnut', .13); window('left', -.35, .7, 1.45, 1.75, 'walnut', 1, .72)
    for i, z in enumerate((.68, -1.36)): put(curtain(f'c{i}', .5, 2.62, 6, 'linen_sheer', i + 3, 11, 30), (-w / 2 + .12, 2.66, z), (0, P / 2, 0))
    tube([B((-w / 2 + .12, 2.68, 1.1)), B((-w / 2 + .12, 2.68, -1.75))], .011, 'brass', False, 4)
    a = slab_with_holes(arch(.1, 2.3, 1.15, 0, 60), [], .005, 0, 'clay_deep'); a.data.transform(Matrix.Translation(B((0, .016, bz + .0052)))); f, bx, z0 = .016, .1, bz + 1.13; bw, bl = 1.72, 2.08
    g = [block(bw + .1, .13, bl, .018, (0, .23, 0), 'walnut', 2, 4), block(bw + .14, .055, .05, .018, (0, 1.0, -bl / 2 + .03), 'walnut', 0, 4), block(bw + .1, .05, .04, .012, (0, .42, -bl / 2 + .03), 'walnut', 0, 3)] + [block(.05, 1.0, .05, .014, (x, .5, -bl / 2 + .03), 'walnut', 1, 3) for x in (-.885, 0, .885)] + [beam((x * .78, 0, z * .88), (x * .76, .18, z * .86), .055, .055, .018, 'walnut', .75, 3) for x in (-1, 1) for z in (-1, 1)]
    g += [quad((x - .42, .445, -bl / 2 + .03), (x + .42, .445, -bl / 2 + .03), (x + .42, .975, -bl / 2 + .03), (x - .42, .975, -bl / 2 + .03), 'cane_screen') for x in (-.4425, .4425)]; group(g, (bx, f, z0)); fr = join('bedframe', *g)
    mt = cushion(bw, .22, bl - .12, 'sheet', 1.0, .02, .06, .005, 2, 'mattress', 20, 6000, .3); put(mt, (bx, f + .41, z0 + .04)); bpy.context.view_layer.update(); fl = quad((-2, 0.02, z0 - 1.2), (2.2, 0.02, z0 - 1.2), (2.2, 0.02, z0 + 1.7), (-2, 0.02, z0 + 1.7), 'tmp'); fl.name = 'tmp'
    q1 = drape('quilt', 2.5, 1.5, (bx, .86, z0 + .42), [mt, fr, fl], 'cotton', .022, 55, 0, 0, .5, .012, 40000, .4); bpy.context.view_layer.update(); q2 = drape('quilt2', 2.46, .72, (bx, 1.0, z0 + .72), [q1, mt, fr, fl], 'rust_wash', .022, 60, .03, 0, .5, .01, 30000, .4); fl.hide_render = True
    top = f + .53
    for i, x in enumerate((-.44, .43)): put(cushion(.7, .09, .46, 'sheet', 4.5, .07, .026, .003, 11 + i, 'p', 28, 9000), (bx + x, top + .23, z0 - .76), (1.05, (.05, -.06)[i], 0)); put(cushion(.62, .08, .42, 'linen', 4.5, .07, .026, .003, 21 + i, 'p', 28, 9000), (bx + x * .96, top + .2, z0 - .58), (.92, (-.08, .07)[i], 0))
    put(cushion(.54, .07, .32, 'rust', 4.5, .06, .022, .0035, 9, 'p', 28, 9000), (bx + .02, top + .16, z0 - .4), (.85, .06, .02))
    for x in (-1.2, 1.42):
        put(join('st', block(.46, .03, .4, .01, (0, .5, 0), 'walnut', 0, 4), block(.43, .145, .37, .008, (0, .405, 0), 'walnut', 0), block(.4, .118, .014, .004, (0, .405, .188), 'walnut', 0), *[beam((i * .2, 0, j * .17), (i * .19, .34, j * .16), .034, .034, .012, 'walnut', .7, 3) for i in (-1, 1) for j in (-1, 1)]), (x, f, bz + .34)); o = lathe(curve_pts([(0, 0), (.006, 0), (.006, .01), (.013, .018), (0, .026)], 4), 32); o.data.transform(Matrix.Rotation(P / 2, 4, 'X')); put(o, (x, f + .405, bz + .535))
    T = f + .515
    for x, p in ((1.46, 15), (-1.22, 13)):
        L = (x, T, bz + .3); put(lathe(curve_pts([(0, 0), (.068, 0), (.08, .014), (.102, .09), (.088, .165), (.045, .215), (.024, .245), (.02, .29), (0, .29)], 5), 72, 'clay', sharp=2), L); put(lathe([(.172, .27), (.143, .365), (.114, .46)], 72, 'shade', sharp=2), L); put(lathe([(.005, .28), (.005, .33)], 12), L); put(lathe(curve_pts([(0, .33), (.013, .335), (.028, .375), (.02, .4), (0, .408)], 4), 24, 'bulb', sharp=2), L).visible_shadow = False; lit((x, T + .37, bz + .3), p)
    stack(['olive', 'paper_cover'], (1.3, T, bz + .46), .3, (.2, .14)); vase(2, .15, 'glaze_white', (-1.06, T, bz + .45), .22); r = block(2.9, .014, 1.7, .006, (0, .007, 0), 'pale_rug', 0, 3); put(r, (.1, f, .9))
    put(join('bench', block(1.3, .042, .38, .014, (0, .42, 0), 'walnut', 0, 4), *[beam((i * .58, 0, j * .15), (i * .54, .4, j * .13), .04, .04, .014, 'walnut', .7, 3) for i in (-1, 1) for j in (-1, 1)]), (.1, f + .014, 1.12)); put(cushion(.52, .06, .34, 'rust', 2.5, .05, .024, .0035, 5, 'bp', 26, 8000, .6), (.38, f + .5, 1.12), (0, .12, 0)); green('pachira', 1.6, (-1.88, f, -1.82), 1.1)

def dining(bare):
    w, d, h = 5.6, 5.6, 3; bz = -d / 2; room(w, d, h, 'white', 'terrazzo', 4.3, right=[(.2, .8, 1.7, 1.6)], door=[(-.3, 0), (-.3, 2.35), (-1.8, 2.35), (-1.8, 0)], bare=bare, sk='teak'); daylight('right', .2, .8, 1.7, 1.6, 40); sun((5.8, 4.4, 2.0), 7); bounce(60)
    c = 'concrete' if bare else 'lime'; quad((-2.4, 0, bz - .2), (.3, 0, bz - .2), (.3, 0, bz - 2.3), (-2.4, 0, bz - 2.3), 'slab' if bare else 'terrazzo'); quad((-2.4, 0, bz - 2.3), (.3, 0, bz - 2.3), (.3, 3, bz - 2.3), (-2.4, 3, bz - 2.3), c); quad((-2.4, 0, bz), (-2.4, 0, bz - 2.3), (-2.4, 3, bz - 2.3), (-2.4, 3, bz), c); quad((.3, 0, bz - 2.3), (.3, 0, bz), (.3, 3, bz), (.3, 3, bz - 2.3), c); light('AREA', (-1.05, 2.9, bz - 1.3), 60, (1, .93, .82), (-1.05, 0, bz - 1.5), (1.6, 1.4), spec=False)
    if bare: glow('outside', (w / 2 + 1.1, -1, -7), (w / 2 + 1.1, -1, 7), (w / 2 + 1.1, 4, 7), (w / 2 + 1.1, 4, -7), (.92, .96, 1), 3.2, True); return
    window('right', .2, .8, 1.7, 1.6, cols=2, transom=.7); put(framed('fp', .5, .68, 'art_2'), (-1.2, 1.6, bz - 2.3)); put(join('df', *[block(.09, 2.38, .3, .008, (s * .75, 1.19, 0), 'teak', 1, 3) for s in (-1, 1)], block(1.6, .09, .3, .008, (0, 2.35, 0), 'teak', 0, 3)), (-1.05, 0, bz - .1))
    def leaf(): 
        p = [block(.085, 2.27, .04, .006, (x, 1.145, 0), 'teak', 1, 3) for x in (.045, .655)] + [block(.62, .11, .038, .005, (.35, y, 0), 'teak', 0) for y in (.08, .98, 2.22)] + [block(.54, .8, .018, .005, (.35, .53, 0), 'teak', 1)]
        for i in range(24): p.append(put(block(.54, .05, .008, .003, (0, 0, 0), 'teak', 0), (.35, 1.07 + i * .047, 0), (-.6, 0, 0)))
        return join('leaf', *p)
    put(leaf(), (-1.75, .006, bz + .05), (0, -1.1, 0)); put(leaf(), (-.35, .006, bz + .05), (0, P + .3, 0)); tx, tz = .45, -.35
    put(join('dt', block(1.95, .036, .92, .014, (0, .735, 0), 'teak', 0, 4), *[beam((i * .84, 0, j * .36), (i * .78, .72, j * .31), .062, .062, .022, 'teak', .65, 4) for i in (-1, 1) for j in (-1, 1)], *[block(1.5, .07, .026, .006, (0, .682, s * .3), 'teak', 0) for s in (-1, 1)]), (tx, 0, tz)); base = dining_chair('dc')
    for x, z, a in ((-.5, .74, P - .1), (.5, .8, P + .16), (-.5, -.74, .1), (.5, -.72, -.1), (-1.36, .02, P / 2 + .12)): put(copy(base, 'c'), (tx + x, 0, tz + z), (0, a, 0))
    bpy.data.objects.remove(base); bowl(.19, 'glaze_white', (tx - .16, .753, tz + .02), .46); vase(4, .28, 'glaze_rust', (tx + .42, .753, tz - .08), .5); g = [lathe(curve_pts([(0, .0), (.02, .002), (.034, .026), (.031, .045), (.012, .06), (0, .057)], 5), 28, 'ochre', sharp=2) for _ in range(5)]; rd = random.Random(2); [put(o, (tx - .16 + rd.uniform(-.07, .07), .775, tz + .02 + rd.uniform(-.07, .07)), (rd.random(), 0, rd.random())) for o in g]
    for o in pendant('pd', h - 1.6 - .238): o.data.transform(Matrix.Diagonal((1.25, 1.25, 1, 1))) if 'bulb' not in o.name else None; put(o, (tx, 1.6, tz))
    lit((tx, 1.635, tz), 20); S = (1.4, 0, bz + .27); s = [block(1.75, .58, .42, .01, (0, .48, 0), 'teak', 0, 3)] + [beam((i * .8, 0, j * .16), (i * .77, .2, j * .15), .042, .042, .015, 'teak', .7, 3) for i in (-1, 1) for j in (-1, 1)]
    for i in range(3): x = -.57 + i * .57; s += [block(.46, .046, .02, .005, (x, .48 + q * .235, .22), 'teak', 0) for q in (-1, 1)] + [block(.046, .516, .02, .005, (x + q * .25, .48, .22), 'teak', 1) for q in (-1, 1)] + [quad((x - .23, .265, .218), (x + .23, .265, .218), (x + .23, .695, .218), (x - .23, .695, .218), 'cane_screen')]
    put(join('sb', *s), S); vase(2, .36, 'glaze_white', (.82, .77, S[2])); pots((1.32, .77, S[2] + .02), .2); stack(['rust', 'paper_cover', 'olive'], (1.9, .77, S[2]), .15); ring = tube([Vector((.4 * math.cos(i / 96 * 2 * P), 0, .4 * math.sin(i / 96 * 2 * P))) for i in range(96)], .013, 'brass', True, 5); put(ring, (1.4, 1.72, bz + .02)); mi = lathe([(0, 0), (.4, 0)], 96, 'mirror'); mi.data.transform(Matrix.Rotation(P / 2, 4, 'X')); put(mi, (1.4, 1.72, bz + .018)); green('pachira', 1.7, (2.38, 0, -1.95), .3)

SETS = {'the-courtyard-flat': courtyard, 'monsoon-kitchen': kitchen, 'house-of-cane': cane, 'the-quiet-office': office, 'terracotta-room': bedroom, 'builder-floor-no-2': dining}
