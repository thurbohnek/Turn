import json,os
H=open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'bil_help.js')).read()
async def run(pg):
    await pg.wait_for_timeout(600)
    await pg.mouse.click(195,700)
    await pg.wait_for_timeout(800)
    await pg.evaluate(H)
    await pg.evaluate('BT.freeze()')
    ids=await pg.evaluate('W.CARS.map(c=>c.id)')
    for id in ids:
        r={}
        for k in ['accel','brake','skid','drift']:
            r[k]=await pg.evaluate(f'BT.{k}("{id}")')
        print(json.dumps(r,ensure_ascii=False))
