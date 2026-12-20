const $ = selector => document.querySelector(selector)
const menu = $('.menu')
function toggle(open) {
  menu.setAttribute('aria-expanded', String(open))
}
menu.onclick = () => toggle(menu.getAttribute('aria-expanded') !== 'true')
document.addEventListener('click', event => {
  if (!menu.contains(event.target)) toggle(false)
})
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && menu.getAttribute('aria-expanded') === 'true') {
    toggle(false)
    menu.focus()
  }
})
document.addEventListener('focusin', event => {
  if (!event.target.closest('header')) toggle(false)
})

const dialog = $('dialog')
const previews = [...document.querySelectorAll('.preview')]
const close = $('.viewer-head button')
const [previous, next] = dialog.querySelectorAll('.viewer-tools button')
const zoom = $('.zoom-toggle')
const screens = $('.screens')
const thumbs = $('.thumbs')
const galleries = {
  aurel: [['aurel','Главная'],['homes','Интерактивный фасад'],['catalog','Каталог квартир'],['flat','Планировка квартиры'],['mob1','Мобильная версия']],
  nexora: [['nexora','Главная'],['7','Обзор CRM'],['deals','Воронка продаж'],['clients','Клиенты'],['analytics','Аналитика'],['overview','Тёмная тема'],['mob2','Мобильная версия']]
}
let current = 0, slide = 0, shots = []
function showSlide(index) {
  dialog.classList.remove('enlarged')
  zoom.setAttribute('aria-pressed','false')
  zoom.textContent = 'Увеличить превью'
  slide = (index + shots.length) % shots.length
  const [id,label] = shots[slide]
  const image = $('.zoom img')
  image.alt = $('#project-name').textContent + ' — ' + label
  image.src = import.meta.env.BASE_URL + id + '.webp'
  $('.steps span').textContent = label + ' · ' + (slide+1) + ' / ' + shots.length
  Array.from(thumbs.children).forEach((button,i) => button.setAttribute('aria-current',String(i===slide)))
  $('.zoom').scrollTo(0,0)
}
function showProject(index) {
  if (screens.contains(document.activeElement) || document.activeElement === $("#crm")) next.focus()
  current = (index + previews.length) % previews.length
  const article = previews[current].closest('article')
  const image = article.querySelector('img')
  const key = article.dataset.gallery
  $('#project-name').textContent = article.querySelector('h3').textContent
  $('.viewer-tools a').href = article.querySelector('a').href
  $('#crm').hidden = key !== 'nexora'
  shots = galleries[key] || [[image.src.split('/').pop().replace('.webp',''), image.alt]]
  screens.hidden = shots.length === 1
  thumbs.replaceChildren()
  if (!screens.hidden) shots.forEach(([id,label],i) => {
    const button = document.createElement('button')
    const thumb = new Image()
    thumb.src = import.meta.env.BASE_URL + id + '-thumb.webp'
    thumb.alt = label
    button.append(thumb)
    button.onclick = () => showSlide(i)
    thumbs.append(button)
  })
  showSlide(0)
}
$('.steps button').onclick = () => showSlide(slide-1)
$('.steps button:last-child').onclick = () => showSlide(slide+1)
let start
$('.zoom').ontouchstart = e => {
  start = e.touches.length === 1 && !dialog.classList.contains('enlarged') ? e.touches[0] : null
}
$('.zoom').ontouchend = e => {
  if (!start || shots.length < 2) return
  const end = e.changedTouches[0]
  const dx = end.clientX - start.clientX
  if (Math.abs(dx) > Math.max(45,Math.abs(end.clientY-start.clientY))) showSlide(slide + Math.sign(-dx))
  start = null
}
previews.forEach((preview,index) => {
  preview.onclick = () => {
    showProject(index)
    dialog.showModal()
  }
})
zoom.onclick = () => {
  const enlarged = dialog.classList.toggle('enlarged')
  zoom.textContent = enlarged ? 'Показать целиком' : 'Увеличить превью'
  zoom.setAttribute('aria-pressed', String(enlarged))
}
close.onclick = () => dialog.close()
previous.onclick = () => showProject(current - 1)
next.onclick = () => showProject(current + 1)
dialog.onkeydown = event => {
  if (!['ArrowLeft','ArrowRight'].includes(event.key)) return
  event.preventDefault()
  const delta = event.key === 'ArrowLeft' ? -1 : 1
  if (event.shiftKey || screens.hidden) showProject(current + delta)
  else showSlide(slide + delta)
}
dialog.onclick = event => {
  if (event.target === dialog) dialog.close()
}

const motion = matchMedia('(prefers-reduced-motion: no-preference)')
const object = $('.object')
const hero = $('.hero')
hero.addEventListener('pointermove', event => {
  if (!motion.matches || event.pointerType !== 'mouse') return
  const box = hero.getBoundingClientRect()
  const x = (event.clientX - box.left) / box.width - .5
  const y = (event.clientY - box.top) / box.height - .5
  object.style.translate = (x * 18) + 'px ' + (y * 14) + 'px'
  object.style.rotate = (x * 3) + 'deg'
})
function resetObject() {
  object.style.translate = object.style.rotate = ''
}
hero.addEventListener('pointerleave', resetObject)
motion.addEventListener('change', resetObject)
if (motion.matches && 'IntersectionObserver' in window) {
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue
      entry.target.classList.add('appeared')
      observer.unobserve(entry.target)
    }
  })
  document.querySelectorAll('.gallery article,.light section,.bottom .split').forEach(item => {
    if (item.getBoundingClientRect().top > innerHeight) observer.observe(item)
  })
}

let timer
$('#copy').onclick=async()=>{
  const toast=$('#toast')
  clearTimeout(timer)
  try{
    await navigator.clipboard.writeText(new URL($('.handle a').href).pathname.replace('/', '@'))
    toast.textContent='Скопировано'
  }catch{
    const range=document.createRange()
    toast.textContent = '@patr1k_ceo'
    range.selectNodeContents(toast)
    const selection=getSelection()
    selection.removeAllRanges()
    selection.addRange(range)

  }
  timer=setTimeout(()=>toast.textContent='',2600)
}
const form=$('form'),status=$('#result'),send=$('form button')
const contact=form.elements.namedItem('Контакт')
const project=form.elements.namedItem('Проект')
contact.addEventListener('change',()=>{
  contact.value=contact.value.trim()
  contact.setCustomValidity('')
})
contact.oninvalid=()=>contact.setCustomValidity('Укажите Telegram в формате @username или почту в формате name@example.com.')
contact.oninput=()=>contact.setCustomValidity('')
project.oninput=()=>project.setCustomValidity('')
const cooldownKey='patrik-studio:lastSubmission'
let lastSent=0
try{lastSent=Number(localStorage.getItem(cooldownKey))||0}catch{}
form.onsubmit=async e=>{
  e.preventDefault()
  if(send.disabled)return
  const fields=Object.fromEntries(new FormData(form))
  if(fields._honey)return
  const remaining=Math.ceil((lastSent+30000-Date.now())/1000)
  if(remaining>0){
    status.className='failure'
    status.textContent='Заявка уже отправлена. Повторить можно через '+remaining+' с.'
    return
  }
  const content=[fields['Контакт'],fields['Проект']].join(' ').toLowerCase()
  if(fields._blacklist.split(',').some(term=>content.includes(term.trim()))){
    status.className='failure'
    status.textContent='Сообщение похоже на рекламу. Переформулируйте описание проекта.'
    return
  }
  if(!fields['Проект'].trim()){
    status.textContent=''
    project.setCustomValidity('Расскажите немного о проекте.')
    project.reportValidity()
    return
  }
  send.disabled=true
  status.className='pending'
  status.textContent='Отправляю…'
  try{
    const response=await fetch(form.action,{
      method:'POST',headers:{'Content-Type':'application/json',Accept:'application/json'},
      body:JSON.stringify(fields),signal:AbortSignal.timeout(15000)
    })
    if(response.status===429){
      status.className='failure'
      status.textContent='Слишком много запросов. Попробуйте позже или напишите в Telegram.'
      return
    }
    const result=await response.json()
    if(!response.ok||String(result.success)!=='true'||/activat|confirm/i.test(result.message||''))throw Error()
    status.textContent='Заявка отправлена. Спасибо! Отвечу по указанному контакту.'
    status.className='success'
    lastSent=Date.now()
    try{localStorage.setItem(cooldownKey,String(lastSent))}catch{}
    if(contact.value===fields['Контакт'] && project.value===fields['Проект'])form.reset()

  }catch{
    status.className='failure'
    status.textContent='Не удалось подтвердить отправку. Попробуйте ещё раз или '
    const link=document.createElement('a')
    link.href='mailto:tim254202@gmail.com?subject='+encodeURIComponent(fields._subject)+'&body='+encodeURIComponent([fields['Контакт'],fields['Проект']].join('\n'))
    link.textContent='отправьте заявку через почтовое приложение.'

    status.append(link)
  }finally{send.disabled=false}
}
