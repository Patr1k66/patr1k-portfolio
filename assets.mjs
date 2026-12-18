import sharp from 'sharp'
import {chromium} from 'playwright'
import {pathToFileURL} from 'node:url'
import {readdirSync} from 'node:fs'
const base=process.env.USERPROFILE+'/.codex/generated_images/01a28ad8-a1d9-73a1-a251-1e51b9a5b1a5/'
await sharp(base+readdirSync(base)[0]).webp({quality:92}).toFile('public/sea.webp')
const browser=await chromium.launch({channel:'chrome'})
const p=await browser.newPage({viewport:{width:1440,height:900},reducedMotion:'reduce'})
await p.route('https://**',r=>r.abort())
for(const [folder,key] of [['KROM Detailing','krom'],['German ART Studio3','art'],['APEX Detailing','apex']]){
 await p.goto(pathToFileURL('../'+folder+'/index.html').href)
 await p.waitForTimeout(800)
 await sharp(await p.screenshot()).webp({quality:90}).toFile('public/'+key+'.webp')
 await sharp(await p.screenshot()).resize(380).png().toFile('.taste-skill/'+key+'.png')
}
await browser.close()
