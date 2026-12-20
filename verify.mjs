import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chrome'})
const url=process.argv[2]||'http://localhost:5182/patr1k-portfolio/'
const errors=[]
try{
for(const width of [390,1440]){
 const page=await browser.newPage({viewport:{width,height:844},isMobile:width===390,hasTouch:width===390})
 page.setDefaultTimeout(7500)
 page.on('pageerror',e=>errors.push(e.message))
 page.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
 await page.addInitScript(()=>{
   window.metrics={cls:0,lcp:0}
   new PerformanceObserver(l=>l.getEntries().forEach(e=>{if(!e.hadRecentInput)metrics.cls+=e.value})).observe({type:'layout-shift',buffered:true})
   new PerformanceObserver(l=>metrics.lcp=l.getEntries().at(-1).startTime).observe({type:'largest-contentful-paint',buffered:true})
 })
 await page.goto(url)
 await page.waitForTimeout(1500)
 console.log(width,await page.evaluate(()=>({...metrics,bytes:performance.getEntriesByType('resource').reduce((n,r)=>n+r.transferSize,0)})))
 await page.emulateMedia({reducedMotion:'reduce'})
 assert.equal(await page.locator('h1').count(),1)
 assert.equal(await page.locator('.gallery a').count(),8)
 assert(await page.evaluate(()=>Array.from(document.links).every(a=>!a.hash||document.getElementById(a.hash.slice(1)))))
 if(width===390){
  await page.tap('.menu')
  await page.keyboard.press('Escape')
  assert(await page.isHidden('nav'))
  await page.tap('.menu')
  await page.tap('nav a')
  assert(await page.isHidden('nav'))
 }
 for(const preview of await page.locator('.preview').all()){
  await preview.click()
  await page.waitForFunction(()=>document.querySelector('dialog[open] img')?.naturalWidth>0)
  assert.equal(await page.getAttribute('dialog a','href'),await preview.locator('..').locator('a').getAttribute('href'))
  await page.keyboard.press('Escape')
  assert(await preview.evaluate(e=>document.activeElement===e))
 }
 for(const summary of await page.locator('summary').all())await summary.click()
 await page.click('.primary')
 assert(page.url().endsWith('#contacts'))
 await page.fill('input[name="Имя"]','Тест')
 await page.fill('input[name="Контакт"]','test@example.org')
 await page.fill('textarea','Тестовая заявка')
 let success=false
 await page.route('https://formsubmit.co/**',r=>r.fulfill({json:{success}}))
 await page.click('form button')
 await page.waitForSelector('#result.failure a')
 success=true
 await page.click('form button')
 await page.waitForSelector('#result.success')
 for(const w of [320,360,375,390,430,730,731,768,890,891,1024,1280,1440,1920]){
  await page.setViewportSize({width:w,height:844})
  assert(await page.evaluate(()=>document.documentElement.scrollWidth===innerWidth),String(w))
 }
 await page.close()
}
assert.deepEqual(errors,[])
console.log('OK')
}finally{await browser.close()}
