const $ = (s,root=document)=>root.querySelector(s)
const all = (s,root=document)=>[...root.querySelectorAll(s)]
const dialog=$('dialog'), workspace=$('#workspace')
const hex = s=>{
  const v=s.trim().replace(/^#/,'')
  if(!/^[a-f0-9]{6}$/i.test(v)) throw Error('Enter six hex digits, like #336699.')
  return v.match(/../g).map(x=>parseInt(x,16))
}
const luminance=s=>hex(s).reduce((total,x,i)=>{
  const n=x/255
  return total+[.2126,.7152,.0722][i]*(n<=.04045?n/12.92:((n+.055)/1.055)**2.4)
},.05)
const tools=[
 ['Word Counter','Text','Count words, characters and lines as you type.','stack',['Text'],s=>
  [[s.trim()?s.trim().split(/\s+/).length:0,'word'],[[...s].length,'character'],[s?s.split('\n').length:0,'line']]
   .map(([n,label])=>n+' '+label+(n===1?'':'s')).join(' · ')],
 ['Color Converter','Design','Convert colors between HEX and RGB values.','orbit',['HEX or RGB channels'],s=>{
  if(!s.includes(',')) return 'rgb('+hex(s).join(', ')+')'
  const a=s.trim().replace(/^rgb\((.*)\)$/i,'$1').split(',')
  if(a.length!==3||a.some(x=>!/^\d{1,3}$/.test(x.trim())||+x>255)) throw Error('Enter three values from 0 to 255 separated by commas.')
  return '#'+a.map(x=>(+x).toString(16).padStart(2,'0')).join('').toUpperCase()
 },['#E63221']],
 ['JSON Formatter','Developer','Format and validate JSON for easier reading.','fold',['JSON'],s=>JSON.stringify(JSON.parse(s),null,2),['{"project":"Aimiracore","ready":true}']],
 ['Aspect Ratio','Design','Resize dimensions while keeping proportions intact.','grid',['Original width','Original height','Target width'],(w,h,t)=>{
  if([w,h,t].some(x=>!Number.isFinite(+x)||+x<=0)) throw Error('Use positive dimensions.')
  return t+' × '+Math.round(t*h/w)+' px (nearest pixel)'
 },['1920','1080','800']],
 ['Case Converter','Text','Switch between uppercase and lowercase.','wave',['Text'],s=>s.toUpperCase()+'\n'+s.toLowerCase()],
 ['URL Encoder','Developer','Encode a query value for use in a URL.','fan',['Query value'],encodeURIComponent],
 ['Contrast Checker','Design','Compare foreground and background colors.','orbit',['Text HEX','Background HEX'],(a,b)=>{
  const x=luminance(a), y=luminance(b)
  return (Math.max(x,y)/Math.min(x,y)).toFixed(2)+':1 contrast ratio'
 },['#222222','#FFFFFF']],
 ['Slug Maker','Text','Turn a headline into a clean URL path.','grid',['Headline'],s=>s.toLowerCase().normalize('NFKD').replace(/\p{M}/gu,'').replace(/[^\p{L}\p{N}]+/gu,'-').replace(/^-|-$/g,'')],
 ['Line Sorter','Text','Sort lines alphabetically and remove duplicates.','fold',['Lines'],s=>[...new Set(s.split('\n'))].sort((a,b)=>a.localeCompare(b)).join('\n')],
 ['JSON Minifier','Developer','Remove extra whitespace from JSON data.','stack',['JSON'],s=>JSON.stringify(JSON.parse(s))]
]
function openTool(i){
 const [name,,desc,,labels,run,values=[]]=tools[i]
 $('#name').textContent=name
 workspace.innerHTML='<p>'+desc+'</p>'+labels.map((l,j)=>'<label>'+l+(labels.length===1?'<textarea rows="6"></textarea>':'<input value="'+values[j]+'">')+'</label>').join('')+'<pre aria-live="polite"></pre>'
 const inputs=all('input,textarea',workspace)
 if(values.length===1) inputs[0].value=values[0]
 const update=()=>{
  const result=$('pre',workspace)
  try{result.textContent=run(...inputs.map(el=>el.value))||'Enter a value above.'}
  catch(e){result.textContent=e.message}
 }
 workspace.oninput=update
 update()
 dialog.showModal()
 inputs[0].focus()
}
$('.close').onclick=()=>dialog.close()
dialog.onclose=()=>{workspace.replaceChildren();workspace.oninput=null}
let saved=new Set()
try{saved=new Set(JSON.parse(localStorage.getItem('stars')||'[]'))}catch{}
function directory(root,category='All'){
 const input=$('input',root), results=$('.results',root),filters=all('.filters button',root)
 function render(){
  filters.forEach(b=>b.setAttribute('aria-pressed',b.textContent===category))
  results.replaceChildren()
  tools.forEach(([name,type,desc,art],i)=>{
   if(category==='Saved'?!saved.has(i):category!=='All'&&category!==type)return
   if(![name,type,desc].join(' ').toLowerCase().includes(input.value.toLowerCase().trim()))return
   const row=document.createElement('div')
   row.innerHTML='<button><img alt="" src="./_assets/'+art+'.svg"><span><strong>'+name+'</strong>'+desc+'</span></button><button aria-label="Save '+name+'"></button>'
   row.firstChild.onclick=()=>openTool(i)
   const star=row.lastChild
   star.textContent=saved.has(i)?'★':'☆'
   star.setAttribute('aria-pressed',saved.has(i))
   star.onclick=()=>{
    if(saved.has(i))saved.delete(i);else saved.add(i)
    try{localStorage.setItem('stars',JSON.stringify([...saved]))}catch{}
    render()
    $(`[aria-label="Save ${name}"]`,root)?.focus()
   }
   results.append(row)
  })
  if(!results.children.length) results.textContent=category==='Saved'&&!saved.size?'Star a tool in All to save it here.':'No matches. Try a different keyword or category.'
 }
 filters.forEach(b=>b.onclick=()=>{category=b.textContent;render()})
 input.oninput=render
 render()
}
const params=new URLSearchParams(location.search)
if($('.directory')){
 const cat=params.get('type')
 directory($('.directory'),['Text','Developer','Design','Saved'].includes(cat)?cat:'All')
 if(params.has('search'))$('.directory input').focus()
}
$('#find').onclick=()=>{
 if(!$('.directory'))return location.assign('explore.html?search')
 $('.filters button').click()
 const field=$('.directory input')
 field.scrollIntoView({block:'center'})
 field.focus({preventScroll:true})
}
$('.saved').onclick=()=>location.assign('explore.html?type=Saved')
$('#menu').onclick=e=>e.currentTarget.setAttribute('aria-expanded',$('nav').classList.toggle('open'))
if($('#cards')){
 let start=0
 function cards(){
  $('#cards').replaceChildren()
  for(let n=0;n<4;n++){
   const i=(start+n)%tools.length,[name,type,desc,art]=tools[i]
   const card=document.createElement('button')
   card.innerHTML=`<img alt="" src="./_assets/${art}.svg"><small>${type}</small><strong>${name}</strong><span>${desc}</span>`
   card.onclick=()=>openTool(i)
   $('#cards').append(card)
  }
  all('#dots button').forEach((b,i)=>b.setAttribute('aria-pressed',i===start/2))
 }
 for(let i=0;i<tools.length;i+=2){
  const dot=document.createElement('button')
  dot.ariaLabel='Show tools starting with '+tools[i][0]
  dot.onclick=()=>{start=i;cards()}
  $('#dots').append(dot)
 }
 all('.controls>button').forEach((b,i)=>b.onclick=()=>{start=(start+(i?2:-2)+tools.length)%tools.length;cards()})
 cards()
 const tabs=all('[role=tab]'),words=$('#words')
 let pace
 function update(){
  const seconds=Math.ceil(words.value*60/pace)
  $('output').textContent=words.value&&words.validity.valid?Math.floor(seconds/60)+'m '+seconds%60+'s':'Enter 0–1,000,000'
  $('[role=tabpanel] small').textContent=pace+' words per minute'
  $('#arc').setAttribute('stroke-dasharray',pace/3+' 100')
  $('#hand').setAttribute('transform','rotate('+pace*.6+' 120 110)')
 }
 tabs.forEach((tab,i)=>{
  tab.onclick=()=>{
   tabs.forEach(b=>{b.setAttribute('aria-selected',b===tab);b.tabIndex=b===tab?0:-1})
   pace=[240,150,130][i];update()
  }
  tab.onkeydown=e=>{
   if(['ArrowLeft','ArrowRight'].includes(e.key)){
    const next=tabs[(i+(e.key==='ArrowRight'?1:2))%3]
    next.focus();next.click()
   }
  }
 })
 words.oninput=update
 tabs[0].click()
}
$('nav').addEventListener('click',event=>{
 if(event.target.closest('a')){
  $('nav').classList.remove('open')
  $('#menu').setAttribute('aria-expanded','false')
 }
})
