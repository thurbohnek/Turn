import sys,asyncio,importlib.util,os
from playwright.async_api import async_playwright
async def main():
    html=os.path.abspath(sys.argv[1]);skr=sys.argv[2]
    w=int(sys.argv[3]) if len(sys.argv)>3 else 390;h=int(sys.argv[4]) if len(sys.argv)>4 else 780
    spec=importlib.util.spec_from_file_location('skr',skr);mod=importlib.util.module_from_spec(spec);spec.loader.exec_module(mod)
    errs=[]
    async with async_playwright() as p:
        kw=dict(headless=True,args=['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader'])
        if os.path.exists('/usr/bin/google-chrome'): kw['executable_path']='/usr/bin/google-chrome'
        b=await p.chromium.launch(**kw)
        ctx=await b.new_context(viewport={'width':w,'height':h},device_scale_factor=2,has_touch=True)
        pg=await ctx.new_page()
        await pg.route('**/fonts.googleapis.com/**',lambda r:r.abort())
        pg.on('console',lambda m:errs.append(m.text) if m.type=='error' else None)
        pg.on('pageerror',lambda e:errs.append('pageerror: '+str(e)))
        await pg.goto('file://'+html)
        try: await mod.run(pg)
        except Exception as e: errs.append('script: '+repr(e))
        await b.close()
    print('ERRORS:',errs)
asyncio.run(main())
