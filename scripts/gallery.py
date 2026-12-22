"""Take the gallery pictures from the built site. Serve docs/ on port 8123 first."""
import subprocess, tempfile, pathlib
from playwright.sync_api import sync_playwright

OUT = pathlib.Path('gallery'); OUT.mkdir(exist_ok=True)
URL = 'http://localhost:8123/'
with sync_playwright() as p:
    b = p.chromium.launch()
    pg = b.new_page(viewport={'width': 1500, 'height': 1000}, device_scale_factor=1.6)
    pg.goto(URL); pg.wait_for_timeout(3500)
    shot = lambda name: pg.screenshot(path=str(OUT / f'{name}.png'))
    at = lambda sel, dy=0: (pg.evaluate("([s,d]) => { const e = document.querySelector(s); scrollTo({ top: e.getBoundingClientRect().top + scrollY + d, behavior: 'instant' }); }", [sel, dy]), pg.wait_for_timeout(400))
    shot('1-before')
    pg.click('#evict'); pg.wait_for_timeout(6200); shot('2-after')
    # a taller window, so whole sections fit
    pg = b.new_page(viewport={'width': 1800, 'height': 1200}, device_scale_factor=4 / 3); pg.goto(URL); pg.wait_for_timeout(1500)
    pg.set_viewport_size({'width': 1890, 'height': 1260}); at('.night', 92); pg.wait_for_timeout(3200); shot('3-skyline'); pg.set_viewport_size({'width': 1800, 'height': 1200})
    pg.click('#case-tabs button:nth-child(2)'); at('#cases-h', -60); shot('4-case-file')
    pg.click('#bugs button:nth-child(1)'); pg.click('#run'); pg.wait_for_timeout(1500); at('#judge-h', -60); shot('5-judge-rejects')
    pg.click('#live-tabs button:nth-child(3)'); pg.click('#run'); pg.wait_for_function("document.querySelector('#run').textContent !== 'Stop'"); at('#judge-h', -60); shot('6-judge-accepts')
    at('#results-h', -130); shot('7-planted-bugs')
    # the eviction as a GIF, filmed by stepping the clock
    pg = b.new_page(viewport={'width': 1200, 'height': 800}); pg.clock.install(); pg.goto(URL); pg.wait_for_timeout(500)
    pg.clock.run_for(3500); tmp = pathlib.Path(tempfile.mkdtemp())
    STEP = 60; n = 0
    def frames(k):
        global n
        for _ in range(k):
            pg.clock.run_for(STEP); pg.evaluate('(dt) => document.getAnimations().forEach((a) => { a.pause(); a.currentTime = (a.currentTime ?? 0) + dt; })', STEP)
            pg.screenshot(path=str(tmp / f'{n:04}.jpg'), type='jpeg', quality=92); n += 1
    frames(22); pg.click('#evict'); frames(125)
    b.close()
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-framerate', str(1000 / STEP), '-i', str(tmp / '%04d.jpg'), '-vf', 'scale=960:-1:flags=lanczos,split[a][b];[a]palettegen=max_colors=96:stats_mode=full[p];[b][p]paletteuse=dither=none:diff_mode=rectangle', str(OUT / 'evict.gif')], check=True)
