"""Lights and stand-in surfaces for baking and for stills."""
import math
from lib import *
from rooms import *

COL = dict(teak='9a6a42', oak='c9a878', wall='efe9dc', floor='6d4a2e', sofa='e2d8c4', linen='e6dcc8', sheet='f1ece0', rust='a9553a', rust_wash='b3705a', kota='5f6d5f', ochre='b98f4c', ink='3f5068', throw='8b6552', cane='cda468',
  brass='c29a52', shade='f2e6cc', bulb='ffffff', enamel='fff3e0', pages='ece4d2', paper_cover='e4dccb', cord='2a2622', linen_sheer='f0e9da', glaze_white='ece6da', glaze_kota='74857a', glaze_rust='b4694a', glaze_ink='42536b', clay='b0644a',
  pot_b='b0644a', soil='3a2a1f', bark='6d5a45', leaf_a='5f7d45', leaf_b='5c8a4c', leaf_c='5d8558', stem='6b5a40', dryleaf='9a8a5a', wool='e6dcc6', rug='cbbba0', jute='c2a67c', mount='f3eee2', art_0='c79a7a', art_1='c3a58c', art_2='c8c4a8', cabinet='6b4730', paint_a='e6ddca', globe='fff6e6',
  wall_a='5d7061', wall_b='c98d72', wall_c='51658a', ceiling='ece4d3', reveal='ece4d3', floor_a='d5cdbf', floor_b='b26a4b', floor_c='b98f62')
def lin(h): return [(((c := int(h[i:i + 2], 16) / 255) + .055) / 1.055) ** 2.4 if int(h[i:i + 2], 16) > 10 else int(h[i:i + 2], 16) / 255 / 12.92 for i in (0, 2, 4)]
def shade(neutral):
    for m in bpy.data.materials:
        m.use_nodes = True; nt = m.node_tree; nt.nodes.clear(); out = nt.nodes.new('ShaderNodeOutputMaterial'); c = lin(COL.get(m.name, 'b0a898'))
        if neutral: y = .25 * c[0] + .65 * c[1] + .1 * c[2]; c = [min(.72, y * 1.05)] * 3
        d = nt.nodes.new('ShaderNodeBsdfDiffuse'); d.inputs[0].default_value = (*c, 1); s = d.outputs[0]
        if m.name in ('shade', 'linen_sheer', 'leaf_a', 'leaf_b', 'leaf_c', 'globe'):
            t = nt.nodes.new('ShaderNodeBsdfTranslucent'); t.inputs[0].default_value = (*c, 1); x = nt.nodes.new('ShaderNodeMixShader'); x.inputs[0].default_value = .5 if m.name in ('shade', 'globe') else .35
            nt.links.new(s, x.inputs[1]); nt.links.new(t.outputs[0], x.inputs[2]); s = x.outputs[0]
        if m.name == 'cane':  # the weave lets a third of the light through
            t = nt.nodes.new('ShaderNodeBsdfTransparent'); x = nt.nodes.new('ShaderNodeMixShader'); x.inputs[0].default_value = .4; nt.links.new(s, x.inputs[1]); nt.links.new(t.outputs[0], x.inputs[2]); s = x.outputs[0]
        nt.links.new(s, out.inputs[0])

L = {}
def lamp(name, kind, at, power, col=(1, 1, 1), aim=None, size=None, radius=.03, angle=None, spread=None):
    l = bpy.data.lights.new(name, kind); l.energy = power; l.color = col
    if kind == 'AREA': l.shape = 'RECTANGLE'; l.size, l.size_y = size
    elif kind == 'SUN': l.angle = angle
    else: l.shadow_soft_size = radius
    if spread: l.spread = spread
    o = bpy.data.objects.new(name, l); bpy.context.scene.collection.objects.link(o); o.location = B(at)
    if aim: o.rotation_euler = (B(aim) - B(at)).to_track_quat('-Z', 'Y').to_euler()
    o.visible_camera = False; L[name] = o; return o

SUN_DAY = (-6, 4.5, 1.5); SUN_C = (-.22, .5, -1.0)
def lights():
    wz = (WZ0 + WZ1) / 2; tb = (-.62, -.12)
    lamp('sky', 'AREA', (-LW / 2 - .75, 1.75, wz), 200, aim=(0, 1.45, wz), size=(3.0, 2.6)); lamp('fill', 'AREA', (0, 1.7, 2.5), 36, aim=(0, 1.3, -2), size=(4.6, 2.2)); lamp('archday', 'AREA', (AX, 1.2, -2.55), 9, aim=(AX, 1.0, 0), size=(1.0, 2.0))
    lamp('sun', 'SUN', SUN_DAY, 5.0, aim=(0, 0, 0), angle=.022)
    lamp('pendant', 'POINT', (-.62, 1.77, -.12), 42, radius=.035); lamp('floorlamp', 'POINT', (-2.3, 1.50, -1.56), 24, radius=.035); lamp('sconce', 'POINT', (NX, 1.885, BACK + .1), 6.5, radius=.022)
    lamp('spill', 'AREA', (AX, 1.5, -4.4), 60, aim=(AX, 1.1, 0), size=(2.4, 2.4))
    w27, w30 = (1, .66, .36), (1, .76, .5)
    lamp('a_pendant', 'POINT', (AX - 1.3, 1.71, (A[0] + A[1]) / 2 - .1), 90, w27, radius=.035); lamp('a_soft', 'AREA', (X0 + .05, 1.7, A[0] - .7), 60, (1, .86, .68), aim=(X1, 1.0, A[1] + .6), size=(1.0, 1.6)); lamp('a_board', 'AREA', (X1 - .35, 2.9, sum(A) / 2 - .1), 26, w30, aim=(X1 - .3, 0, sum(A) / 2 - .1), size=(.25, 2.4), spread=1.9)
    lamp('b_lamp', 'POINT', (AX + 1.72, 1.50, B_[1] + .72), 30, w27, radius=.035); lamp('b_low', 'AREA', (X1 - .05, 1.9, B_[0] - .55), 40, (1, .78, .55), aim=(X0 + .6, .5, B_[1] + 1.2), size=(.8, 1.4)); lamp('b_shelf', 'AREA', (AX, 2.9, sum(B_) / 2), 14, w30, aim=(AX, 0, sum(B_) / 2), size=(3, 2.4))
    lamp('c_sky', 'AREA', (AX, 1.45, C[1] - .75), 190, (.80, .90, 1), aim=(AX, 1.3, 0), size=(2.6, 2.9)); lamp('c_sun', 'SUN', SUN_C, 7.5, (1, .80, .56), aim=(0, 0, 0), angle=.018); lamp('c_fill', 'AREA', (X0 + .3, 2.8, C[0] - .6), 9, (.85, .92, 1), aim=(AX, .5, C[1] + 1.5), size=(1, 1)); lamp('c_globe', 'POINT', (AX + 1.35, LH - .8, C[0] - 1.5), 5, w30, radius=.1)
LIVING_DAY, LIVING_EVE = ['sky', 'fill', 'archday', 'sun'], ['pendant', 'floorlamp', 'sconce', 'spill']; ROOMS = [f'{r}_{n}' for r, n in (('a', 'pendant'), ('a', 'soft'), ('a', 'board'), ('b', 'lamp'), ('b', 'low'), ('b', 'shelf'), ('c', 'sky'), ('c', 'sun'), ('c', 'fill'), ('c', 'globe'))]
def only(*names):
    for n, o in L.items(): o.hide_render = n not in names

def blockers():
    """The walls nobody sees: the side facing the viewer, roofs, and the outside of each wall."""
    out = []
    def b(w, h, d, at): o = raw_block(w, h, d, 0); o.data.transform(Matrix.Translation(B(at))); o.data.materials.append(mat('wall')); o.visible_camera = False; out.append(o); return o
    f = LD / 2
    b(LW + 2, .1, LD + 6, (0, LH + .06, .7)); b(LW + 2, 3.2, .1, (0, 1.5, f + 1.3)); b(.1, 3.2, 4, (LW / 2 + .06, 1.5, f - .7)); b(.1, 3.2, 1.4, (-LW / 2 - .06, 1.5, f + .7)); b(.1, 3.2, 4.4, (LW / 2 + .06, 1.5, 0)); b(LW + 2, .1, LD + 4, (0, -.12, 1))
    long, mid = A[0] - C[1], (A[0] + C[1]) / 2
    b(EW + 1, .1, long + .3, (AX, LH + .06, mid)); b(EW + 1, .1, long + .3, (AX, -.07, mid)); b(.1, 3.2, long + .4, (X0 - .06, 1.5, mid)); b(.1, 3.2, long + .4, (X1 + .06, 1.5, mid))
    for z in (A[0] + .06, ): b((AX - AW / 2) - X0 + .4, 3.2, .06, ((X0 - .4 + AX - AW / 2) / 2, 1.5, z)); b(X1 + .4 - (AX + AW / 2), 3.2, .06, ((X1 + .4 + AX + AW / 2) / 2, 1.5, z))
    return out

def gpu(samples):
    s = bpy.context.scene; s.render.engine = 'CYCLES'; p = bpy.context.preferences.addons['cycles'].preferences; p.compute_device_type = 'METAL'; p.get_devices()
    for d in p.devices: d.use = d.type == 'METAL'
    s.cycles.device = 'GPU'; s.cycles.samples = samples; s.cycles.use_denoising = True; s.cycles.max_bounces = 10; s.cycles.diffuse_bounces = 8; s.cycles.sample_clamp_indirect = 8; s.cycles.caustics_reflective = s.cycles.caustics_refractive = False
    if not s.world: s.world = bpy.data.worlds.new('w')
    s.world.use_nodes = True; s.world.node_tree.nodes['Background'].inputs[1].default_value = 0
def camera(frm, to, fov, w, h):
    s = bpy.context.scene; c = bpy.data.cameras.new('c'); o = bpy.data.objects.new('c', c); s.collection.objects.link(o); s.camera = o
    o.location = B(frm); o.rotation_euler = (B(to) - B(frm)).to_track_quat('-Z', 'Y').to_euler(); c.sensor_fit = 'VERTICAL'; c.angle_y = math.radians(fov); c.clip_start = .05; s.render.resolution_x, s.render.resolution_y = w, h
