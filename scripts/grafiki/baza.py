"""Wspólne klocki składu reklam: HTML z krojami OFL (Google Fonts) → skladaj.mjs → PNG w robocze/grafiki/ciecie (poza gitem)."""
import json, os
from pathlib import Path
SKLAD = Path(os.environ.get('GRAFIKI', Path(__file__).resolve().parents[2] / 'robocze/grafiki')) / 'sztuka'  # tu powstaje HTML, zdjęcia bierze z ../ciecie
P = (736, 1104); B = (652, 978); W = (1200, 576); Q = (960, 960); N = (300, 732); E = (1008, 672); K4 = (480, 672)
K = {}
def ad(n, size, bg, *parts): K[n] = (size, bg, ''.join(parts))
def im(n, style='inset:0', pos='50% 50%', extra='', size='cover'): return f'<div style="position:absolute;{style};background:url(../ciecie/{n}.png) {pos}/{size} no-repeat;{extra}"></div>'
def bx(style, inner=''): return f'<div style="position:absolute;{style}">{inner}</div>'
def tx(s, style): return f'<div style="position:absolute;{style}">{s}</div>'
def fit(s, style, w): return f'<div class="fit" data-w="{w}" style="position:absolute;white-space:nowrap;{style}">{s}</div>'
FONTS = ['Anton', 'Archivo:wdth,wght@62..125,100..900', 'Archivo+Black', 'Alfa+Slab+One', 'Abril+Fatface', 'Barlow+Condensed:wght@400;500;600;700;800', 'Barlow:wght@400;500;600;700;800', 'Bebas+Neue', 'Bodoni+Moda:ital,opsz,wght@0,6..96,400..900;1,6..96,400..900', 'Bowlby+One', 'Bricolage+Grotesque:opsz,wdth,wght@12..96,75..100,200..800', 'Cabin:wght@400..700', 'Caveat:wght@400..700', 'Caveat+Brush', 'Comic+Neue:wght@400;700', 'Cormorant:ital,wght@0,300..700;1,300..700', 'Courier+Prime:wght@400;700', 'Cabin+Sketch:wght@400;700', 'DM+Serif+Display:ital@0;1', 'EB+Garamond:ital,wght@0,400..800;1,400..800', 'Fraunces:ital,opsz,wght@0,9..144,100..900;1,9..144,100..900', 'Great+Vibes', 'Inter:wght@200..900', 'Jost:wght@300..900', 'Kalam:wght@400;700', 'Libre+Baskerville:ital,wght@0,400;0,700;1,400', 'Libre+Caslon+Display', 'Limelight', 'Marcellus', 'Nunito:wght@400..1000', 'Lobster', 'Oswald:wght@300..700', 'Permanent+Marker', 'Playfair+Display:ital,wght@0,400..900;1,400..900', 'Rubik:wght@400..900', 'Rubik+Dirt', 'Source+Serif+4:ital,wght@0,300..900;1,300..900', 'Special+Elite', 'Tilt+Neon', 'Titan+One', 'Yellowtail', 'Zilla+Slab:ital,wght@0,400;0,600;0,700;1,400', 'League+Gothic', 'Bungee', 'Arimo:wght@400;700', 'Gelasio:ital,wght@0,400;0,700;1,400', 'Varela+Round']
CSS = "*{margin:0;box-sizing:border-box}body{background:#888;-webkit-font-smoothing:antialiased}.k{position:absolute;overflow:hidden}b{font-weight:700}"
JS = """<script>document.fonts.ready.then(async()=>{const fam=new Set();document.querySelectorAll('.k *').forEach(e=>{const s=getComputedStyle(e);if([...e.childNodes].some(n=>n.nodeType==3&&n.data.trim()))fam.add(s.fontStyle+' '+s.fontWeight+' 40px '+s.fontFamily)});
await Promise.all([...fam].map(f=>document.fonts.load(f,'Aąćęłńóśźż').catch(()=>0)));await document.fonts.ready;
document.querySelectorAll('.fit').forEach(e=>{const w=+e.dataset.w,s=parseFloat(getComputedStyle(e).fontSize);const r=document.createRange();r.selectNodeContents(e);const c=e.style.writingMode?e.scrollHeight:e.scrollWidth;e.style.fontSize=(s*w/Math.max(1,c))+'px'});
const bad=[];document.querySelectorAll('.k').forEach(k=>{const K=k.getBoundingClientRect();k.querySelectorAll('div').forEach(e=>{if(![...e.childNodes].some(n=>n.nodeType==3&&n.data.trim()))return;const r=document.createRange();r.selectNodeContents(e);const b=r.getBoundingClientRect();if(b.left<K.left-1||b.right>K.right+1||b.top<K.top-30||b.bottom>K.bottom+30)bad.push(k.dataset.n+': '+e.textContent.slice(0,24))})});
const miss=[...new Set([...fam].map(f=>f.split('px ')[1].split(',')[0].replaceAll('"','')))].filter(f=>![...document.fonts].some(x=>x.family.replaceAll('"','')==f&&x.status=='loaded'));
window.UWAGI='poza polem: '+JSON.stringify(bad)+' brak kroju: '+JSON.stringify(miss);setTimeout(()=>window.GOTOWE=1,900)})</script>"""
def zapisz(nazwa):
    out, y, J = [], 0, {}
    for n, ((w, h), bg, inner) in K.items(): out.append(f'<div class="k" data-n="{n}" style="left:0;top:{y}px;width:{w}px;height:{h}px;background:{bg}">{inner}</div>'); J[n] = [0, y, w, h]; y += h + 10
    link = '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?' + '&'.join('family=' + f for f in FONTS) + '&display=block">'
    SKLAD.mkdir(parents=True, exist_ok=True); open(SKLAD / (nazwa + '.html'), 'w').write(f'<!doctype html><meta charset=utf-8>{link}<style>{CSS}</style><body style="height:{y}px">' + ''.join(out) + JS); json.dump(J, open(SKLAD / (nazwa + '.json'), 'w')); print(len(K), 'pól')
