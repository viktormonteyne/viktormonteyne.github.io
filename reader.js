// Keep the whole notebook in the normal page scroll. Only render nearby sheets.
const pages=document.querySelector('#pages');
const number=document.querySelector('#page');
const sections=document.querySelector('#section');
const controls=document.querySelector('.controls');
const openPdf=document.querySelector('.openpdf');
const url='vex-notebook.pdf';
const status=pages.querySelector('.status');
function fail() {
  status.textContent='The inline reader couldn’t load. Open the PDF to read the notebook.';
  pages.replaceChildren(status);
  controls.hidden=true;
}
async function start(){
  const pdf=await import('./pdf.min.js');
  pdf.GlobalWorkerOptions.workerSrc=new URL('pdf.worker.min.js',import.meta.url).href;
  const doc=await pdf.getDocument({url,isEvalSupported:false,disableAutoFetch:true,disableStream:true,rangeChunkSize:262144}).promise;
  const size=doc.numPages;
  number.max=size;
  document.querySelector('#total').textContent=size;
  const sheets=Array.from({length:size},(_,idx)=>{
    const p=document.createElement('div');
    p.className='sheet';
    p.dataset.n=idx+1;
    p.setAttribute('role','group');
    p.setAttribute('aria-label','Notebook page '+(idx+1));
    const label=document.createElement('div');
    label.className='count';
    label.textContent='Page '+(idx+1);
    p.append(label);
    return p;
  });
  pages.replaceChildren(...sheets);
  controls.hidden=false;
  const active=new Map();
  const width=el=>Math.min(2560,Math.round(el.clientWidth*Math.max(1.65,Math.min(3,window.devicePixelRatio||1))));
  async function paint(el){
    const pixels=width(el);
    if(active.get(el)?.pixels===pixels) return;
    active.get(el)?.task?.cancel();
    const state={pixels};
    active.set(el,state);
    try{
      const p=await doc.getPage(Number(el.dataset.n));
      if(active.get(el)!==state)return;
      const viewport=p.getViewport({scale:pixels/p.getViewport({scale:1}).width});
      const canvas=document.createElement('canvas');
      canvas.width=Math.ceil(viewport.width);
      canvas.height=Math.ceil(viewport.height);
      canvas.setAttribute('aria-hidden','true');
      state.task=p.render({canvasContext:canvas.getContext('2d',{alpha:false}),viewport});
      const text=p.getTextContent().then(t=>t.items.map(x=>x.str).join(' ')).catch(()=>'');
      await state.task.promise;
      if(active.get(el)!==state)return;
      el.querySelector('canvas')?.remove();
      el.append(canvas);
      const copy=await text;
      if(copy && !el.querySelector('.sr')){
        const t=document.createElement('span');t.className='sr';t.textContent=copy;el.append(t);
      }
    } catch(err){
      if(active.get(el)!==state || err.name==='RenderingCancelledException')return;
      const a=document.createElement('a');
      a.href=url+'#page='+el.dataset.n;
      a.textContent='Open page '+el.dataset.n+' in the PDF ↗';
      a.target='_blank';a.rel='noopener';
      el.querySelector('.count').replaceChildren(a);
    }
  }
  const observer=new IntersectionObserver(items=>{
    items.forEach(({target:el,isIntersecting})=>{
      if(isIntersecting)paint(el);
      else if(active.has(el)){
        const state=active.get(el);active.delete(el);state.task?.cancel();
        el.querySelector('canvas')?.remove();
        doc.getPage(Number(el.dataset.n)).then(p=>p.cleanup());
      }
    });
  },{rootMargin:'1150px 0px'});
  sheets.forEach(el=>observer.observe(el));
  function update(){
    const top=document.querySelector('.tools').getBoundingClientRect().bottom;
    const y=top+Math.min(65,sheets[0].clientHeight/3);
    let lo=0,hi=size-1;
    while(lo<hi){
      const k=Math.floor((lo+hi)/2);
      if(sheets[k].getBoundingClientRect().bottom<y)lo=k+1;
      else hi=k;
    }
    const end=window.scrollY+innerHeight>=document.documentElement.scrollHeight-2;
    const n=end?size:lo+1;
    if(document.activeElement!==number)number.value=n;
    if(document.activeElement!==sections)sections.value=[...sections.options].filter(o=>Number(o.value)<=n).pop().value;
    openPdf.href=url+'#page='+n;
  }
  function jump(n){
    if(!Number.isInteger(n)||n<1||n>size){update();return}
    sheets[n-1].scrollIntoView({block:'start'});
    update();
  }
  number.addEventListener('change',()=>{const n=Number(number.value);number.blur();jump(n)});
  number.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();number.blur()}});
  number.addEventListener('focus',()=>number.select());
  sections.addEventListener('change',()=>{const n=Number(sections.value);sections.blur();jump(n)});
  let queued=false;
  window.addEventListener('scroll',()=>{
    if(!queued){queued=true;requestAnimationFrame(()=>{queued=false;update()})}
  },{passive:true});
  new ResizeObserver(()=>{active.forEach((_,el)=>paint(el));update()}).observe(pages);
  if(/^#page=\d+$/.test(location.hash))jump(Number(location.hash.slice(6)));
  update();
}
start().catch(fail);
