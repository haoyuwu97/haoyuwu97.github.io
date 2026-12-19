(()=>{
  'use strict';
  const by=id=>document.getElementById(id);
  function select(dialog,n){
    dialog.querySelectorAll('[data-panel]').forEach(f=>{f.hidden=f.dataset.panel!==n});
    dialog.querySelectorAll('[data-set]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.set===n)));
  }
  document.querySelectorAll('[data-gallery]').forEach(b=>b.onclick=()=>{
    const d=by('g-'+b.dataset.gallery);
    select(d,'0'); d.showModal(); d.scrollTop=0;
    d.querySelectorAll('img').forEach(img=>{img.loading='eager'});
  });
  document.querySelectorAll('[data-set]').forEach(b=>b.onclick=()=>select(b.closest('dialog'),b.dataset.set));
  // Only change between actual snapshots. Never cross-fade, morph or invent an intermediate state.
  const films=Array.from(document.querySelectorAll('[data-compare]'));
  function display(select){
    const value=select.value,cap=select.selectedOptions[0].textContent;
    const figure=select.closest('figure'),img=figure.querySelector('img'),link=figure.querySelector('a');
    const src='assets/slices/'+value+'.webp';
    link.href=src;link.setAttribute('aria-label','Enlarge '+cap);
    img.alt='Polymer film · '+cap;
    img.src=src;
    select.dataset.previous=value;
  }
  films.forEach(select=>{
    select.dataset.previous=select.value;
    select.onchange=()=>{
      const other=films.find(f=>f!==select);
      if(other.value===select.value){other.value=select.dataset.previous;display(other)}
      display(select);
    };
  });
  const dialog=by('model');
  if(!dialog)return;
  const models={
    pedot:['Atomistic MD','Inside a hydrated film','The selection follows PEDOT, PTHF and neighboring tosylate ions. Water and hydrogen atoms are hidden.'],
    pva:['Coarse-grained MD','PVA and nanorods','Selected polymer chains from a cooled melt. The gold rods are fillers.'],
    vitrimer:['Coarse-grained MD','Vitrimer backbones','Gold and red mark complementary reactive sites. Only backbone bonds are shown.'],
    aqua:['Electronic structure · DFT','Hydrated sodium','The surrounding water molecules orient their oxygen atoms toward the central sodium ion.'],
    crown:['Electronic structure · DFT','Sodium and 15-crown-5','The ring brings ether oxygen atoms together around the sodium ion.']
  };
  const img=by('spin'), slider=by('pose'), movie=by('film');
  let current,step=0,drag=null;
  function rotate(n){
    step=(n+24*100)%24;slider.value=step;
    img.src='assets/spin/'+current+'/'+String(step).padStart(2,'0')+'.webp';
    slider.setAttribute('aria-valuetext',step*15+' degrees');
  }
  function showMovie(use){
    movie.hidden=!use;img.hidden=use;by('rotation').hidden=use;
    by('switch-model').hidden=current!=='pedot';
    by('instructions').textContent=use?'Recorded snapshots in sequence. The view follows the selected molecules.':'Drag the structure or use the arrow keys to rotate it.';
    by('model-note').textContent=models[current][2];
    for(const b of dialog.querySelectorAll('[data-movie]'))b.setAttribute('aria-pressed',String(use===(b.dataset.movie==='yes')));
    if(use)movie.play().catch(()=>{});else movie.pause();
  }
  for(const b of document.querySelectorAll('[data-model]'))b.onclick=()=>{
    current=b.dataset.model;
    const [type,title]=models[current];
    by('model-type').textContent=type;by('model-title').textContent=title;
    img.alt=title+' · molecular structure';rotate(0);
    dialog.showModal();dialog.scrollTop=0;showMovie(b.hasAttribute('data-film'));
  };
  dialog.addEventListener('close',()=>{movie.pause();drag=null});
  for(const b of dialog.querySelectorAll('[data-movie]'))b.onclick=()=>showMovie(b.dataset.movie==='yes');
  slider.oninput=()=>rotate(+slider.value);
  by('spin-reset').onclick=()=>rotate(0);
  img.onpointerdown=e=>{
    if(e.button!==0)return;
    img.setPointerCapture(e.pointerId);drag={x:e.clientX,step};
  };
  img.onpointermove=e=>{
    if(drag)rotate(drag.step+Math.round((e.clientX-drag.x)/Math.max(9,img.clientWidth/34)));
  };
  img.onlostpointercapture=()=>{drag=null};
  img.onkeydown=e=>{
    if(['ArrowLeft','ArrowRight','Home'].includes(e.key)){
      e.preventDefault();rotate(e.key==='Home'?0:step+(e.key==='ArrowRight'?1:-1));
    }
  };
})();
