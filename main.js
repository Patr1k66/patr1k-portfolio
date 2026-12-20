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
for (const preview of document.querySelectorAll('.preview')) {
  preview.onclick = () => {
    const image = preview.querySelector('img')
    $('dialog img').src = image.src
    $('dialog img').alt = image.alt
    $('dialog a').href = preview.parentElement.querySelector('a').href
    dialog.showModal()
  }
}
$('dialog button').onclick = () => dialog.close()
dialog.onclick = event => {
  if (event.target === dialog) dialog.close()
}

let timer
$('#copy').onclick=async()=>{
  const toast=$('#toast')
  clearTimeout(timer)
  try{
    await navigator.clipboard.writeText($('.handle a').textContent.trim())
    toast.textContent='Скопировано'
  }catch{
    const range=document.createRange()
    range.selectNodeContents($('.handle a'))
    const selection=getSelection()
    selection.removeAllRanges()
    selection.addRange(range)
    toast.textContent='Ник выделен. Скопируйте его вручную.'
  }
  timer=setTimeout(()=>toast.textContent='',2600)
}
const form=$('form'),status=$('#result'),send=$('form button')
const cooldownKey='patr1k:lastSubmission'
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
  const content=[fields['Имя'],fields['Контакт'],fields['Проект']].join(' ').toLowerCase()
  if(fields._blacklist.split(',').some(term=>content.includes(term.trim()))){
    status.className='failure'
    status.textContent='Сообщение похоже на рекламу. Переформулируйте описание проекта.'
    return
  }
  if(!fields['Проект'].trim()){
    status.textContent='Расскажите немного о проекте.'
    $('textarea').focus()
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
    const result=await response.json()
    if(!response.ok||String(result.success)!=='true'||/activat|confirm/i.test(result.message||''))throw Error()
    status.textContent='Заявка отправлена. Спасибо! Отвечу по указанному контакту.'
    status.className='success'
    lastSent=Date.now()
    try{localStorage.setItem(cooldownKey,String(lastSent))}catch{}
    form.reset()

  }catch{
    status.className='failure'
    status.textContent='Не удалось подтвердить отправку. Попробуйте ещё раз или '
    const link=document.createElement('a')
    link.href='mailto:tim254202@gmail.com?subject='+encodeURIComponent(fields._subject)+'&body='+encodeURIComponent([fields['Имя'],fields['Контакт'],fields['Проект']].join('\n'))
    link.textContent='отправьте заявку через почтовое приложение.'
    link.style.textDecoration='underline'
    status.append(link)
  }finally{send.disabled=false}
}
