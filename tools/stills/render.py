"""Renders the project pictures. ASSETS=<downloads> DRAWN=<drawn textures> blender -b -P render.py -- <set> <views,comma separated> <out dir> [samples] [scale]
Views: main, detail, wide, before."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy; bpy.ops.wm.read_factory_settings(use_empty=True)
import random; random.seed(1)
from kit import *; from sets import SETS, VIEWS, EXPOSURE, HIDE
name, views, out, *rest = sys.argv[sys.argv.index('--') + 1:]; spp = int(rest[0]) if rest else 400; k = float(rest[1]) if len(rest) > 1 else 1
SIZE = dict(main=(2400, 1600), before=(2400, 1600), detail=(1200, 1500), wide=(1800, 1200)); views = views.split(',')
bare = views == ['before']; SETS[name](bare); dress(); gpu(spp); s = bpy.context.scene
s.cycles.use_adaptive_sampling = True; s.cycles.adaptive_threshold = .02; s.cycles.denoiser = 'OPENIMAGEDENOISE'; s.cycles.denoising_input_passes = 'RGB_ALBEDO_NORMAL'; s.cycles.denoising_prefilter = 'ACCURATE'; s.cycles.denoising_use_gpu = True; s.cycles.max_bounces = 10; s.cycles.transparent_max_bounces = 24; s.cycles.sample_clamp_indirect = 4; s.view_settings.view_transform = 'AgX'; s.view_settings.look = 'AgX - Medium High Contrast'; s.view_settings.exposure = EXPOSURE[name] + (.45 if bare else 0); s.render.image_settings.file_format = 'PNG'
for v in views:
    f, t, a = VIEWS[name]['main' if v == 'before' else v]; camera(f, t, a, *[round(q * k) for q in SIZE[v]])
    for o in s.objects: o.hide_render = o.name == 'tmp' or bool(HIDE.get((name, v))) and o.name.startswith(HIDE[name, v])
    s.render.filepath = f'{out}/{name}-{v}.png'; bpy.ops.render.render(write_still=True); print('DONE', name, v, flush=True)
