"""Draws the Void Heist app icon: a violet reality shard with gold cracks inside a glowing cyan hexagon."""
import math, random, sys
import cairocffi as cairo
from PIL import Image, ImageFilter

S = 1024
random.seed(7)

def surface():
    s = cairo.ImageSurface(cairo.FORMAT_ARGB32, S, S)
    return s, cairo.Context(s)

def to_pil(s):
    s.flush()
    im = Image.frombuffer('RGBA', (S, S), bytes(s.get_data()), 'raw', 'BGRA', 0, 1)
    # cairo stores premultiplied alpha; undo it
    r, g, b, a = im.split()
    return Image.merge('RGBA', (b, g, r, a)).convert('RGBA') if False else Image.frombuffer('RGBA', (S, S), bytes(s.get_data()), 'raw', 'BGRa', 0, 1)

def hexagon(c, cx, cy, r, rot=math.pi / 6):
    for i in range(6):
        a = rot + i * math.pi / 3
        (c.move_to if i == 0 else c.line_to)(cx + math.cos(a) * r, cy + math.sin(a) * r)
    c.close_path()

def background():
    s, c = surface()
    g = cairo.RadialGradient(S / 2, S * .45, 0, S / 2, S / 2, S * .75)
    g.add_color_stop_rgb(0, .07, .11, .25); g.add_color_stop_rgb(.55, .03, .04, .11); g.add_color_stop_rgb(1, .015, .02, .05)
    c.set_source(g); c.paint()
    for _ in range(3):
        x, y, r = random.uniform(.2, .8) * S, random.uniform(.2, .8) * S, random.uniform(.25, .45) * S
        n = cairo.RadialGradient(x, y, 0, x, y, r)
        n.add_color_stop_rgba(0, .45, .25, .9, .16); n.add_color_stop_rgba(1, .45, .25, .9, 0)
        c.set_source(n); c.paint()
    for _ in range(160):
        c.set_source_rgba(.85, .9, 1, random.uniform(.15, .7))
        c.arc(random.random() * S, random.random() * S, random.uniform(.6, 2.2), 0, 2 * math.pi); c.fill()
    return to_pil(s)

def shard_path(c, cx, cy, w, h):
    c.move_to(cx, cy - h); c.line_to(cx + w, cy - h * .12); c.line_to(cx + w * .55, cy + h * .62); c.line_to(cx, cy + h)
    c.line_to(cx - w * .6, cy + h * .55); c.line_to(cx - w, cy - h * .15); c.close_path()

def foreground():
    cx, cy = S / 2, S / 2
    # glow layer, blurred afterwards
    gs, gc = surface()
    gc.set_line_width(46); gc.set_source_rgba(.25, .85, 1, .9); hexagon(gc, cx, cy, 300); gc.stroke()
    gc.set_source_rgba(.65, .4, 1, 1); shard_path(gc, cx, cy, 120, 230); gc.fill()
    glow = to_pil(gs).filter(ImageFilter.GaussianBlur(28))
    s, c = surface()
    # hexagon rings
    c.set_line_join(cairo.LINE_JOIN_ROUND)
    c.set_line_width(26); c.set_source_rgb(.25, .85, 1); hexagon(c, cx, cy, 300); c.stroke()
    c.set_line_width(7); c.set_source_rgba(.75, .95, 1, .9); hexagon(c, cx, cy, 300); c.stroke()
    c.set_line_width(5); c.set_source_rgba(.25, .85, 1, .55); hexagon(c, cx, cy, 252); c.stroke()
    # orange accents on two corners like the vault laser strips
    for a in (math.pi / 6 + math.pi, math.pi / 6):
        c.set_source_rgb(1, .55, .18); c.arc(cx + math.cos(a) * 300, cy + math.sin(a) * 300, 15, 0, 2 * math.pi); c.fill()
    # gold cracks running out from the shard
    c.set_line_cap(cairo.LINE_CAP_ROUND)
    for k in range(7):
        a = k / 7 * 2 * math.pi + .3
        x, y = cx + math.cos(a) * 90, cy + math.sin(a) * 150
        c.move_to(x, y)
        for step in range(5):
            a += random.uniform(-.45, .45)
            x += math.cos(a) * 28; y += math.sin(a) * 28
            c.line_to(x, y)
        c.set_source_rgba(1, .78, .35, .95); c.set_line_width(5 - k % 3); c.stroke()
    # the shard: four facets, light from the top left
    w, h = 120, 230
    pts = [(cx, cy - h), (cx + w, cy - h * .12), (cx + w * .55, cy + h * .62), (cx, cy + h), (cx - w * .6, cy + h * .55), (cx - w, cy - h * .15)]
    core = (cx - 8, cy - 10)
    shades = [(.86, .76, 1), (.55, .36, .95), (.33, .18, .7), (.42, .24, .82), (.62, .45, 1), (.95, .88, 1)]
    for i in range(6):
        a, b = pts[i], pts[(i + 1) % 6]
        c.move_to(*core); c.line_to(*a); c.line_to(*b); c.close_path()
        c.set_source_rgb(*shades[i]); c.fill()
    c.set_line_width(4); c.set_source_rgba(1, 1, 1, .85); shard_path(c, cx, cy, w, h); c.stroke()
    hl = cairo.RadialGradient(cx - 30, cy - 70, 0, cx - 30, cy - 70, 90)
    hl.add_color_stop_rgba(0, 1, 1, 1, .85); hl.add_color_stop_rgba(1, 1, 1, 1, 0)
    c.set_source(hl); shard_path(c, cx, cy, w, h); c.fill()
    fg = to_pil(s)
    out = Image.new('RGBA', (S, S), (0, 0, 0, 0)); out.alpha_composite(glow); out.alpha_composite(fg)
    return out

out = sys.argv[1]
bg, fg = background(), foreground()
bg.convert('RGB').save(f'{out}/icon-background.png')
fg.save(f'{out}/icon-foreground.png')
full = bg.copy(); full.alpha_composite(fg); full.convert('RGB').save(f'{out}/icon-only.png')
# splash: icon centred on the dark background
sp = Image.new('RGB', (2732, 2732), (4, 6, 13))
icon = full.resize((900, 900), Image.LANCZOS)
mask = Image.new('L', (900, 900), 0)
from PIL import ImageDraw
ImageDraw.Draw(mask).ellipse((0, 0, 900, 900), fill=255)
mask = mask.filter(ImageFilter.GaussianBlur(40))
sp.paste(icon, (916, 916), mask)
sp.save(f'{out}/splash.png'); sp.save(f'{out}/splash-dark.png')
print('icon done')
