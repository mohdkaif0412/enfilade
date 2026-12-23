"""The hero room as a cutaway model, once for each step of the process on the home page.
ASSETS=... DRAWN=... blender -b -P process.py -- <steps,comma separated> <out dir> [samples] [scale]"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy; bpy.ops.wm.read_factory_settings(use_empty=True)
import random; random.seed(1)
from kit import *; import rooms
steps, out, *rest = sys.argv[sys.argv.index('--') + 1:]; spp = int(rest[0]) if rest else 400; k = float(rest[1]) if len(rest) > 1 else 1
STEPS = ['visit', 'layout', 'materials', 'build', 'handover']; LW, LD, H, TH = rooms.LW, rooms.LD, 2.62, .24; f = LD / 2
SC.update(w=LW, d=LD, h=H, front=f); G = rooms.living(); objs = {o.name: o for v in G.values() for o in v}
for n in list(objs):
    if n.startswith(('w.', 'walls', 'floor', 'pendant', 'curtain', 'rod')) or n in ('w', 'q'): bpy.data.objects.remove(objs.pop(n))
def drop_right(o): drop(o, lambda n, c: c.x > LW / 2 - .03 or c.y > f + .004)
drop_right(objs['skirting']); objs['window'].hide_render = False
def shell(m, name):
    ol = [(LW / 2 + TH, -.22), (LW / 2 + TH, H), (-LW / 2 - TH, H), (-LW / 2 - TH, -.22)]; a = arch(rooms.AX, rooms.AW, rooms.AS, .0, 60)
    b = slab_with_holes(ol, [a, arch(rooms.NX, rooms.NW, rooms.NY + rooms.NS, rooms.NY)], TH, .004, m); b.data.transform(Matrix.Translation(B((0, 0, -f)))); n = put(block(.5, .8, .03, .002, (0, 0, 0), m), (rooms.NX, rooms.NY + .33, -f - .165))
    l = slab_with_holes([(f + TH, -.22), (f + TH, H), (-f, H), (-f, -.22)], [[(-rooms.WZ0, .7), (-rooms.WZ1, .7), (-rooms.WZ1, 2.45), (-rooms.WZ0, 2.45)]], TH, .004, m); l.data.transform(Matrix.Rotation(P / 2, 4, 'Z')); l.data.transform(Matrix.Translation((-LW / 2, 0, 0)))
    o = join(name, b, n, l); return o
raw, lime = shell('concrete', 'raw'), shell('lime', 'lime'); base = put(block(LW + TH * 2, .22, LD + TH, .006, (0, 0, 0), 'slab'), (0, -.111, -TH / 2))
# the cut face, filled the way an architect draws a section
for w, d, x, z in ((LW + TH * 2, TH, 0, -f - TH / 2), (TH, LD, -LW / 2 - TH / 2, 0)): put(block(w, .012, d, .001, (0, 0, 0), 'cut'), (x, H + .005, z))
floor = boards(LW, LD, f, 'boards_teak', .14, .02); floor.name = 'boards'; drop(floor, lambda n, c: c.y > f + .001)
soft = [n for n in objs if n.startswith(('sofa_frame', 'sofa_seat', 'sofa_back', 'table', 'chair', 'rug'))]; home = [n for n in objs if n not in soft and n not in ('skirting', 'window')]
light('SUN', (-4.2, 8, 4.6), 4.6, (1, .93, .84), (0, 0, 0), angle=.03); w = bpy.data.worlds.new('w'); bpy.context.scene.world = w; gpu(spp); w.node_tree.nodes['Background'].inputs[0].default_value = (.93, .96, 1, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .85
lamp = lit((-2.3, 1.5, -1.56), 13); L = bpy.data.objects[-1] if False else [o for o in bpy.data.objects if o.type == 'LIGHT' and o.data.type == 'POINT']
for o in objs.values():
    if 'bulb' in o.name: o.visible_shadow = False
real = {n: [m.name for m in objs[n].data.materials] for n in soft}; mat('card'); dress(); s = bpy.context.scene; s.render.film_transparent = True
s.view_settings.view_transform = 'AgX'; s.view_settings.look = 'AgX - Medium High Contrast'; s.view_settings.exposure = .25; s.render.image_settings.file_format = 'PNG'; s.render.image_settings.color_mode = 'RGBA'
camera((8.6, 7.7, 10.4), (-.12, .72, -.1), 23.4, round(1800 * k), round(1272 * k))
for st in steps.split(','):
    i = STEPS.index(st); show = lambda o, v: setattr(o, 'hide_render', not v)
    show(raw, i < 3); show(lime, i >= 3); show(floor, i >= 3); show(objs['window'], i >= 3); show(objs['skirting'], i >= 3); show(base, True); [show(q, i == 4) for q in L]
    for n in soft:
        show(objs[n], i >= 1)
        for j, m in enumerate(real[n]): objs[n].data.materials[j] = bpy.data.materials['card' if i == 1 else m]
    for n in home: show(objs[n], i == 4)
    s.render.filepath = f'{out}/process-{st}.png'; bpy.ops.render.render(write_still=True); print('DONE', st, flush=True)
