import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chrome'})
const url=process.argv[2]||'http://localhost:5182/patr1k-portfolio/'
const errors=[]
try{
const names=['AUREL Residence','NEXORA','Floré','VERRA','Ciao!','VOLT ZERO']
for(const [width,height] of [[390,844],[1440,900],[1280,800],[768,1024],[360,800],[1920,1080]]){
 const page=await browser.newPage({viewport:{width,height},isMobile:width<=390,hasTouch:width<=390})
 page.setDefaultTimeout(7500)
 page.on('console',message=>{if(message.type()==='error')errors.push(message.text().slice(0,120))})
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
 if(width===1440){
  await page.mouse.move(900,400)
  await page.waitForFunction(()=>document.querySelector('.object').style.translate)
 }
 await page.emulateMedia({reducedMotion:'reduce'})
 if([390,1440].includes(width) && process.env.SHOTS){
  await page.screenshot({path:'../hero'+width+'.png'})
  await page.locator('.gallery img').evaluateAll(es=>Promise.all(es.map(e=>{e.loading='eager';return e.decode()})))
  await page.locator('#projects').scrollIntoViewIfNeeded()
  await page.waitForTimeout(850)
  await page.locator('#projects').screenshot({path:'../projects'+width+'.png'})
 }
 assert.equal(await page.locator('h1').count(),1)
 assert.deepEqual(await page.locator('.gallery h3').allTextContents(),names)
 assert.deepEqual(await page.locator('.gallery small').allTextContents(),names.map(()=>'Демо-проект'))
 assert.equal(await page.locator('.gallery').evaluate(el=>getComputedStyle(el).gridTemplateColumns.split(' ').length),width<=730?1:2)
 assert.equal(await page.locator('#services article').count(),6)
 assert.equal(await page.locator('details').count(),7)
 assert(await page.isHidden('[name="_honey"]'))
 assert(await page.evaluate(()=>Array.from(document.links).every(a=>a.origin!==location.origin||a.pathname!==location.pathname||!a.hash||document.getElementById(a.hash.slice(1)))))
 if(width===390){
  await page.tap('.menu')
  await page.keyboard.press('Escape')
  assert(await page.isHidden('nav'))
  await page.tap('.menu')
  await page.tap('nav a')
  assert(await page.isHidden('nav'))
  assert(await page.isVisible('.mobile-tg'))
 }
 for(const preview of await page.locator('.preview').all()){
  await preview.scrollIntoViewIfNeeded()
  await preview.locator('img').evaluate(img=>img.decode())
  await preview.click()
  await page.waitForFunction(()=>document.querySelector('dialog[open] img')?.naturalWidth>0)
  assert.equal(await page.getAttribute('dialog a','href'),await preview.locator('..').locator('a').getAttribute('href'))
  await page.keyboard.press('Escape')
  assert(await preview.evaluate(e=>document.activeElement===e))
 }
 await page.click('.preview')
 await page.click('[aria-label="Предыдущий проект"]')
 assert.equal(await page.textContent('#project-name'),names.at(-1))
 await page.click('[aria-label="Следующий проект"]')
 for(const name of names){
  assert.equal(await page.textContent('#project-name'),name)
  await page.locator('.zoom img').evaluate(img=>img.decode())
  if(process.env.SHOTS && name==='NEXORA')await page.screenshot({path:'../dialog'+width+'.png'})
  const count=names.indexOf(name)===0?5:name==='NEXORA'?7:0
  assert.equal(await page.locator('.thumbs button').count(),count)
  assert.equal(await page.isVisible('#crm'),name==='NEXORA')
  if(count){
   await page.click('.steps button:last-child')
   await page.locator('.thumbs button').first().click()
   if(width<=390){
    const client=await page.context().newCDPSession(page)
    const box=await page.locator('.zoom').boundingBox()
    for(const [type,x] of [['touchStart',260],['touchMove',90],['touchEnd',0]]){
     await client.send('Input.dispatchTouchEvent',{type,touchPoints:x?[{x,y:box.y+65}]:[]})
    }
    await page.waitForSelector('.thumbs button:nth-child(2)[aria-current=true]')
    await page.click('.steps button:first-child')
    await client.detach()
   }
  }
  for(let i=0;i<count;i++){
   await page.keyboard.press('ArrowRight')
   await page.locator('.zoom img').evaluate(img=>img.decode())
   assert.equal(await page.locator('.thumbs [aria-current=true]').evaluate(e=>Array.from(e.parentNode.children).indexOf(e)),(i+1)%count)
  }
  await page.keyboard.press('Shift+ArrowRight')
 }
 assert.equal(await page.textContent('#project-name'),names[0])
 if(width<=390){
  await page.tap('.zoom-toggle')
  assert(await page.locator('.zoom').evaluate(e=>e.scrollWidth>e.clientWidth))
  await page.tap('.zoom-toggle')
 }
 await page.click('[aria-label="Закрыть"]')
 for(const summary of await page.locator('summary').all())await summary.click()
 await page.click('.primary')
 assert(page.url().endsWith('#contacts'))
 assert.equal(await page.locator('form :required').count(),2)
 await page.fill('input[name="Контакт"]','wrong')
 assert.equal(await page.locator('form').evaluate(f=>f.checkValidity()),false)
 await page.click('#copy')
 await page.waitForFunction(()=>document.querySelector('#toast').textContent.length>0)
 await page.fill('input[name="Контакт"]','test@example.org')
 let success=false
 await page.route('https://formsubmit.co/**',r=>r.fulfill({json:{success}}))
 await page.fill('textarea','   ')
 await page.click('form button')
 assert(await page.locator('textarea').evaluate(t=>!t.validity.valid))
 await page.fill('textarea','Тестовая заявка')
 await page.click('form button')
 await page.waitForSelector('#result.failure a')
 assert.equal(await page.inputValue('textarea'),'Тестовая заявка')
 success=true
 await page.click('form button')
 await page.waitForSelector('#result.success')
 assert.equal(await page.inputValue('textarea'),'')
 for(const w of [320,360,375,390,430,730,731,768,890,891,1024,1280,1440,1920,2048,2560]){
  await page.setViewportSize({width:w,height:844})
  assert(await page.evaluate(()=>document.documentElement.scrollWidth===innerWidth),String(w))
 }
 await page.click('footer a:last-child')
 assert(page.url().endsWith('#home'))
 for(const item of await page.locator('nav a,.actions a').all()){
  await item.click()
  assert(page.url().endsWith(await item.getAttribute('href')))
 }
 await page.close()
}
assert.deepEqual(errors,[])
console.log('OK')
}finally{await browser.close()}
