(()=>{
 "use strict";
 const by=id=>document.getElementById(id);
 const root=document.documentElement;
 if(location.pathname.endsWith('/wiki-entry.html')){
   const q=new URLSearchParams(location.search);
   const key=(q.get("project")||q.get("slug")||q.get("id")||"").toLowerCase();
   const slug=({"pair_style-sw-as":"pair-style-swas","swas":"pair-style-swas"})[key]||key;
   location.replace('wiki.html'+(['pilots','impact','channel','vela','gnm','pair-style-swas'].includes(slug)?'#'+slug:''));
   return;
 }
 const menu=by('hamburger'),nav=by('nav'),theme=by('theme');
 function expand(show){menu.setAttribute('aria-expanded',String(show));nav.classList.toggle('open',show)}
 menu.onclick=()=>expand(menu.getAttribute('aria-expanded')==='false');
 document.addEventListener('click',ev=>{if(!menu.contains(ev.target))expand(false)});
 document.addEventListener('keydown',ev=>{if(ev.key==='Escape'&&nav.classList.contains('open')){expand(false);menu.focus()}});
 document.querySelector('header').addEventListener('focusout',ev=>{if(ev.relatedTarget&&!ev.currentTarget.contains(ev.relatedTarget))expand(false)});
 function themeLabel(){theme.setAttribute('aria-label','Switch to '+(root.dataset.theme==='dark'?'light':'dark')+' mode')}
 themeLabel();
 theme.onclick=()=>{root.dataset.theme=root.dataset.theme==='dark'?'light':'dark';themeLabel();try{localStorage.setItem('haoyu-theme-mode',root.dataset.theme)}catch{}};
 document.querySelectorAll('[data-contact]').forEach(a=>a.onclick=ev=>{
   if(!by('contact').showModal||ev.ctrlKey||ev.metaKey)return;
   ev.preventDefault();by('contact').showModal()
 });
 if(by('contact-info')){
   const contact=by('contact');
   function showContactFromLink(){
     if(location.hash==='#contact-info'&&!contact.open)contact.showModal?.();
   }
   showContactFromLink();
   window.addEventListener('hashchange',showContactFromLink);
 }
 document.querySelectorAll('dialog').forEach(d=>{
   d.querySelector('[data-close]').onclick=()=>d.close();
   d.addEventListener('click',ev=>{if(ev.target===d){const r=d.getBoundingClientRect();if(ev.clientX<r.left||ev.clientX>r.right||ev.clientY<r.top||ev.clientY>r.bottom)d.close()}})
 });
 let timer;
 const toast=by('notice');
 document.querySelectorAll('[data-copy]').forEach(b=>b.addEventListener('click',async()=>{
   const text=b.dataset.copy;
   try{await navigator.clipboard.writeText(text)}
   catch{
     const area=document.createElement('textarea');area.value=text;(b.closest('dialog')||document.body).append(area);area.select();
     let ok=false;try{ok=document.execCommand('copy')}catch{}
     if(!ok){area.setAttribute('aria-label','Select and copy');area.focus();area.select();return}
     area.remove();b.focus()
   }
   clearTimeout(timer);(b.closest('dialog')||document.body).append(toast);
   toast.textContent=b.classList.contains('copy')?'Citation copied':'Email address copied';
   timer=setTimeout(()=>toast.textContent='',1750)
 }));
 if(by('find')){
   const field=by('find'),year=by('year'),first=by('first'),clear=by('clear');
   const papers=Array.from(document.querySelectorAll('.paper'));
   const names=papers.map(x=>(x.textContent+' '+x.dataset.tags).toLowerCase().replace(/\s+/g,' '));
   function apply(){
     const qs=field.value.trim().toLowerCase().split(/\s+/);let count=0;
     papers.forEach((x,i)=>{
       x.hidden=Boolean((year.value&&year.value!==x.dataset.year)||(first.checked&&x.dataset.first!=='true')||!qs.every(q=>names[i].includes(q)));
       if(!x.hidden)count++
     });
     by('match').textContent=count?count+(count===1?' paper':' papers'):'No matching papers. Try a different year or search term.';
     clear.hidden=!(field.value||year.value||first.checked);
   }
   [field,year,first].forEach(el=>el.addEventListener('input',apply));
   clear.onclick=()=>{field.value=year.value='';first.checked=false;apply();field.focus()};apply();
 }
 if(location.hash&&location.pathname.endsWith('/wiki.html'))document.getElementById(location.hash.slice(1))?.querySelector('details')?.setAttribute('open','');
})();
