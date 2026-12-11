"""Render every post tile on news/index.html to 1080 wide PNGs in news/img and zip them.
Usage: python3 news/tools/export_visuals.py   (run from the repo root)
Needs: pip install playwright pillow; playwright install chromium (if missing);
Manrope font: npm pack @fontsource/manrope@5 in /tmp/fnt and untar (the script does it if missing)."""
import asyncio, glob, os, subprocess, zipfile
from PIL import Image
from playwright.async_api import async_playwright
ROOT=os.path.abspath(os.path.join(os.path.dirname(__file__),'..'))
F='/tmp/fnt/package/files'
if not os.path.exists(F+'/manrope-latin-800-normal.woff2'):
    os.makedirs('/tmp/fnt',exist_ok=True)
    subprocess.run('cd /tmp/fnt && npm pack @fontsource/manrope@5 --silent && tar xzf *.tgz',shell=True,check=True)
src=open(os.path.join(ROOT,'index.html')).read()
inj=f'<base href="file://{ROOT}/"><style>@font-face{{font-family:Manrope;font-weight:600;src:url({F}/manrope-latin-600-normal.woff2)}}@font-face{{font-family:Manrope;font-weight:800;src:url({F}/manrope-latin-800-normal.woff2)}}.tile{{border-radius:0!important;border:0!important}}</style></head>'
open('/tmp/render_news.html','w').write(src.replace('</head>',inj,1))
for f in glob.glob(os.path.join(ROOT,'img','*.png')): os.remove(f)
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(); pg=await b.new_page(viewport={'width':1280,'height':900},device_scale_factor=5)
        await pg.goto('file:///tmp/render_news.html'); await pg.wait_for_timeout(2500)
        await pg.evaluate("document.querySelectorAll('.who').forEach(e=>e.remove())")
        b_=await pg.evaluate("(()=>{const B=window.__BOARD;return B?{DAY:B.DAY,P:B.P.map(p=>({id:p.id,ch:p.ch,d:p.d,t:p.t,h:p.h,c:p.c,p:p.p||0,n:(p.tiles||[]).length}))}:null})()")
        if b_ and b_['DAY']:
            import json; os.makedirs(os.path.join(ROOT,'days'),exist_ok=True)
            json.dump(b_,open(os.path.join(ROOT,'days',b_['DAY']+'.json'),'w'),ensure_ascii=False)
        for t in await pg.query_selector_all('[data-png]'):
            n=await t.get_attribute('data-png'); await t.scroll_into_view_if_needed()
            await t.screenshot(path=os.path.join(ROOT,'img',n+'.png'))
        await b.close()
asyncio.run(main())
pngs=sorted(glob.glob(os.path.join(ROOT,'img','*.png')))
for f in pngs:
    im=Image.open(f).convert('RGB'); w,h=im.size; im=im.crop((6,6,w-6,h-6))
    im.resize((1080,1920 if h/w>1.5 else 1350),Image.LANCZOS).save(f)
with zipfile.ZipFile(os.path.join(ROOT,'img','all_visuals.zip'),'w') as z:
    for f in pngs: z.write(f,os.path.basename(f))
print(len(pngs),'visuals exported')
