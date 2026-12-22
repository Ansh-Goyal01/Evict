"""Take the gallery pictures from the built site. Serve docs/ on port 8123 first.
The 3D scene is stepped by hand, so it films smoothly on any machine."""
import pathlib, subprocess, sys, tempfile
from playwright.sync_api import sync_playwright

OUT = pathlib.Path('gallery'); OUT.mkdir(exist_ok=True); URL = 'http://localhost:8123/?film#/'
GL = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']
STEP = "([view, dt, e]) => { world.stop(); world.view = world.viewNow = view; world.e = world.eTarget = e; world.dive = world.diveTo = 0; world.tick(dt); world.tick(0); world.composer.render(); }"

def page(b, route, w, h, scale, **kw):
    pg = b.new_context(viewport={'width': w, 'height': h}, device_scale_factor=scale, **kw).new_page(); pg.goto(URL + route); pg.wait_for_function('window.world', timeout=90000); return pg
def still(pg, name, view, e):
    pg.evaluate("world.start = () => {}"); pg.evaluate(STEP, [view, 0.4, e]); pg.wait_for_timeout(1500); pg.evaluate(STEP, [view, 0, e]); pg.screenshot(path=str(OUT / f'{name}.jpg'), type='jpeg', quality=93, timeout=120000); print(name)

with sync_playwright() as p:
    b = p.chromium.launch(args=GL)
    if 'gif' not in sys.argv:
        for name, route, view, e in [('1-strangers', '', 0, 0), ('2-windows', 'windows', 1, 0), ('3-city', 'city', 2, 0), ('4-eviction', 'evict', 3, .42), ('5-morning', 'evict', 3, .8)]:
            pg = page(b, route, 1500, 1000, 1.6)
            pg.evaluate("world.start = () => {}; world.stop()")
            if e: pg.evaluate("document.querySelector('#go').click()")
            still(pg, name, view, e); pg.close()
        pg = page(b, 'cases', 1440, 960, 5 / 3, reduced_motion='reduce'); snap = lambda n: (pg.wait_for_timeout(700), pg.screenshot(path=str(OUT / f'{n}.png')), print(n))
        snap('6-case-file'); pg.click('nav a[href="#/judge"]'); pg.click('#run'); pg.wait_for_timeout(5000); snap('7-judge-accepts')
        pg.click('#bugs button:nth-child(1)'); pg.click('#run'); pg.wait_for_timeout(3000); snap('8-judge-rejects'); pg.click('nav a[href="#/bugs"]'); snap('9-planted-bugs')
    if 'stills' not in sys.argv:
        pg = page(b, 'evict', 1200, 800, 1); pg.add_style_tag(content='.acts, .steps, .back, .top nav { visibility: hidden }'); pg.evaluate("world.start = () => {}; world.lens.uniforms.uGrain.value = 0"); pg.evaluate("document.querySelector('#go').click()")
        tmp = pathlib.Path(tempfile.mkdtemp()); FPS, N = 11, 92
        for n in range(N):
            pg.evaluate(STEP, [3, 1 / FPS, max(0, min(1, (n - 7) / 74))]); pg.evaluate("() => document.getAnimations().forEach((a) => a.finish())"); pg.screenshot(path=str(tmp / f'{n:04}.jpg'), type='jpeg', quality=93, timeout=120000)
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-framerate', str(FPS), '-i', str(tmp / '%04d.jpg'), '-vf', 'scale=660:-1:flags=lanczos,split[a][b];[a]palettegen=max_colors=96:stats_mode=full[p];[b][p]paletteuse=dither=none:diff_mode=rectangle', str(OUT / 'evict.gif')], check=True)
    b.close()
