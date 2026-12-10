"""Builds www/ (the installable, offline game) from the game source in game/.
The source keeps CDN links so it also runs as a Claude artifact; here they become local files."""
import hashlib, json, os, re, shutil, sys
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC, OUT = os.path.join(ROOT, 'game'), os.path.join(ROOT, 'www')
NM = os.path.join(ROOT, 'node_modules')
LIBS = ['shaders/CopyShader.js', 'shaders/LuminosityHighPassShader.js', 'shaders/FXAAShader.js', 'postprocessing/EffectComposer.js',
        'postprocessing/RenderPass.js', 'postprocessing/ShaderPass.js', 'postprocessing/UnrealBloomPass.js', 'objects/Reflector.js',
        'geometries/RoundedBoxGeometry.js']

shutil.rmtree(OUT, ignore_errors=True)
os.makedirs(f'{OUT}/lib'); os.makedirs(f'{OUT}/fonts'); os.makedirs(f'{OUT}/icons')
shutil.copytree(f'{SRC}/img', f'{OUT}/img')
shutil.copy(f'{SRC}/game.js', f'{OUT}/game.js')
shutil.copy(f'{NM}/three/build/three.min.js', f'{OUT}/lib/three.min.js')
for l in LIBS: shutil.copy(f'{NM}/three/examples/js/{l}', f'{OUT}/lib/' + os.path.basename(l))
css = ''
for w in (500, 600, 700):
    f = f'rajdhani-latin-{w}-normal.woff2'
    shutil.copy(f'{NM}/@fontsource/rajdhani/files/{f}', f'{OUT}/fonts/{f}')
    css += f"@font-face{{font-family:Rajdhani;font-style:normal;font-weight:{w};font-display:swap;src:url({f}) format('woff2')}}\n"
open(f'{OUT}/fonts/fonts.css', 'w').write(css)

html = open(f'{SRC}/index.html').read()
html = re.sub(r'<link rel="preconnect"[^>]*>\n?', '', html)
html = re.sub(r'<link href="https://fonts.googleapis.com[^>]*>', '<link rel="stylesheet" href="fonts/fonts.css">', html)
html = re.sub(r'<meta name="claude:search"[^>]*>\n?', '', html)
html = html.replace('<title>Void Heist prototype</title>', '<title>Void Heist</title>\n<meta name="theme-color" content="#04060d">\n<meta name="mobile-web-app-capable" content="yes">\n<meta name="apple-mobile-web-app-capable" content="yes">\n<link rel="manifest" href="manifest.webmanifest">\n<link rel="icon" href="icons/icon-192.png">\n<link rel="apple-touch-icon" href="icons/apple-touch-icon.png">')
html = html.replace('https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js', 'lib/three.min.js')
html = re.sub(r'https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/[a-z]+/', 'lib/', html)
assert 'cdn' not in html and 'googleapis' not in html, 'external link left in the page'
html = html.replace('<script src="game.js"></script>', '<script src="game.js"></script>\n<script>if(\'serviceWorker\' in navigator&&!window.Capacitor&&(location.protocol===\'https:\'||location.hostname===\'localhost\'))navigator.serviceWorker.register(\'sw.js\').catch(()=>{})</script>')
open(f'{OUT}/index.html', 'w').write(html)

full = Image.open(f'{ROOT}/assets/icon-only.png').convert('RGB')
for n in (192, 512): full.resize((n, n), Image.LANCZOS).save(f'{OUT}/icons/icon-{n}.png')
full.resize((180, 180), Image.LANCZOS).save(f'{OUT}/icons/apple-touch-icon.png')
bg = Image.open(f'{ROOT}/assets/icon-background.png').convert('RGBA').resize((512, 512), Image.LANCZOS)
fg = Image.open(f'{ROOT}/assets/icon-foreground.png').convert('RGBA').resize((420, 420), Image.LANCZOS)
bg.alpha_composite(fg, (46, 46)); bg.convert('RGB').save(f'{OUT}/icons/maskable-512.png')

json.dump({'name': 'Void Heist', 'short_name': 'Void Heist', 'description': 'A 3D stealth heist across a gravity-flipping vault.',
           'start_url': './', 'scope': './', 'display': 'fullscreen', 'orientation': 'landscape', 'background_color': '#04060d', 'theme_color': '#04060d',
           'icons': [{'src': 'icons/icon-192.png', 'sizes': '192x192', 'type': 'image/png'}, {'src': 'icons/icon-512.png', 'sizes': '512x512', 'type': 'image/png'},
                     {'src': 'icons/maskable-512.png', 'sizes': '512x512', 'type': 'image/png', 'purpose': 'maskable'}]},
          open(f'{OUT}/manifest.webmanifest', 'w'), indent=1)

files = sorted(os.path.relpath(os.path.join(d, f), OUT) for d, _, fs in os.walk(OUT) for f in fs)
h = hashlib.sha1(b''.join(open(os.path.join(OUT, f), 'rb').read() for f in files)).hexdigest()[:10]
sw = f"""// Offline support for the web version. Pages and scripts load fresh when online; everything is cached for offline play.
const CACHE='void-heist-{h}',FILES={json.dumps(['./'] + files)};
self.addEventListener('install',e=>{{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES)));self.skipWaiting()}});
self.addEventListener('activate',e=>{{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))}});
self.addEventListener('fetch',e=>{{if(e.request.method!=='GET')return;const fresh=e.request.mode==='navigate'||/\\.(html|js)$/.test(new URL(e.request.url).pathname);
 const cached=()=>caches.match(e.request,{{ignoreSearch:true}});
 e.respondWith(fresh?fetch(e.request).then(r=>{{const c=r.clone();caches.open(CACHE).then(k=>k.put(e.request,c));return r}}).catch(cached):cached().then(r=>r||fetch(e.request)))}});
"""
open(f'{OUT}/sw.js', 'w').write(sw)
print('www built:', len(files) + 1, 'files, cache', h)
