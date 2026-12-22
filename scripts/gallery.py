"""Take the gallery pictures from the built site. Serve docs/ on port 8123 first.
The 3D scene is stepped by hand, so it films smoothly on any machine."""
import pathlib, subprocess, sys, tempfile
from playwright.sync_api import sync_playwright

OUT = pathlib.Path('gallery'); OUT.mkdir(exist_ok=True); URL = 'http://localhost:8123/#film'
GL = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']
STEP = "([y, view, dt, e]) => { if (y !== null) scrollTo({ top: y, behavior: 'instant' }); if (view !== null) world.view = world.viewNow = view; if (e !== null) world.e = world.eTarget = e; world.stop(); world.tick(dt); world.tick(0); world.composer.render(); }"

def page(b, w, h, scale):
    pg = b.new_page(viewport={'width': w, 'height': h}, device_scale_factor=scale); pg.goto(URL); pg.wait_for_function('window.world', timeout=90000)
    pg.evaluate("world.start = () => {}; world.stop()"); return pg
def go(pg, y): pg.evaluate("y => scrollTo({ top: y, behavior: 'instant' })", y); pg.wait_for_timeout(500)
def top(pg, i, k): return pg.evaluate("([i, k]) => document.querySelectorAll('.ch')[i].offsetTop + innerHeight * k", [i, k])
def at(pg, sel, dy): go(pg, pg.evaluate("([s, d]) => document.querySelector(s).getBoundingClientRect().top + scrollY + d", [sel, dy]))
def still(pg, name, view, e):
    pg.evaluate(STEP, [None, view, 0.4, e]); pg.wait_for_timeout(1500); pg.evaluate(STEP, [None, view, 0, e]); pg.screenshot(path=str(OUT / f'{name}.jpg'), type='jpeg', quality=93, timeout=120000); print(name)

with sync_playwright() as p:
    b = p.chromium.launch(args=GL)
    if 'gif' not in sys.argv:
        pg = page(b, 1500, 1000, 1.6)
        for name, i, k, view, e in [('1-strangers', 0, 0, 0, 0), ('2-windows', 1, .1, 1, 0), ('3-city', 2, .1, 2, 0), ('4-eviction', 3, 1.6, 3, .42), ('5-morning', 3, 1.6, 3, .8)]: go(pg, top(pg, i, k)); still(pg, name, view, e)
        at(pg, '.docket', -40); pg.screenshot(path=str(OUT / '6-case-file.png'))
        at(pg, '#field-of', -560); pg.wait_for_timeout(7000); pg.screenshot(path=str(OUT / '7-judge-accepts.png'))
        pg.click('#bugs button:nth-child(1)'); pg.click('#run'); pg.wait_for_timeout(4000); at(pg, '#field-of', -660); pg.screenshot(path=str(OUT / '8-judge-rejects.png'))
        at(pg, '.results', 90); pg.wait_for_timeout(2500); pg.screenshot(path=str(OUT / '9-planted-bugs.png'))
    if 'stills' not in sys.argv:
        pg = page(b, 1200, 800, 1); pg.add_style_tag(content='#go, .top nav { visibility: hidden }'); go(pg, top(pg, 3, 1.6)); pg.evaluate('world.lens.uniforms.uGrain.value = 0')
        tmp = pathlib.Path(tempfile.mkdtemp()); FPS, N = 11, 92
        for n in range(N):
            pg.evaluate(STEP, [None, 3, 1 / FPS, max(0, min(1, (n - 7) / 74))]); pg.evaluate("() => document.getAnimations().forEach((a) => a.finish())"); pg.screenshot(path=str(tmp / f'{n:04}.jpg'), type='jpeg', quality=93, timeout=120000)
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-framerate', str(FPS), '-i', str(tmp / '%04d.jpg'), '-vf', 'scale=660:-1:flags=lanczos,split[a][b];[a]palettegen=max_colors=96:stats_mode=full[p];[b][p]paletteuse=dither=none:diff_mode=rectangle', str(OUT / 'evict.gif')], check=True)
    b.close()
