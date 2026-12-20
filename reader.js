// Keep the whole notebook in the normal page scroll. Only render nearby sheets.
const pages=document.querySelector('#pages');
const number=document.querySelector('#page');
const sections=document.querySelector('#section');
const controls=document.querySelector('.controls');
const openPdf=document.querySelector('.openpdf');
const url='vex-notebook.pdf?v=e48ca1198d';
const status=pages.querySelector('.status');

// Each row gives the PDF attachment, its rectangle (%) and its byte range.
// The video lives once, inside the PDF. Fetch just that MP4 when requested.
const clips={
  10: [["VEX-p010-1.mp4", 55.07667, 4.67918, 28.40302, 88.9202, 19442705, 2383039]],
  54: [["VEX-p054-1.mp4", 33.25337, 16.09474, 30.375, 30.37498, 21827354, 1233279], ["VEX-p054-2.mp4", 65.02274, 16.09474, 30.375, 30.37498, 23062238, 913457], ["VEX-p054-3.mp4", 64.79895, 54.56492, 30.375, 30.37498, 23977302, 2253961], ["VEX-p054-4.mp4", 33.25337, 54.56492, 30.375, 30.37498, 26232866, 4589413]],
  61: [["VEX-p061-1.mp4", 0, 0, 100, 100, 30823884, 3612454]],
  71: [["VEX-p071-1.mp4", 0, 0.23008, 99.86714, 99.76992, 34437911, 11030880]],
  85: [["VEX-p085-1.mp4", 38.08671, 4.91311, 58.88399, 85.68049, 45470390, 4793986]],
  92: [["VEX-p092-1.mp4", 0, 0, 100, 100, 50265986, 5238937]],
  100: [["VEX-p100-1.mp4", 5.94076, 38.97917, 45.0, 45.11573, 55506494, 2981352]],
  102: [["VEX-p102-1.mp4", 4.72641, 20.60526, 46.16156, 55.39386, 58489450, 2488495]],
  103: [["VEX-p103-1.mp4", 0.80992, 1.38575, 37.90366, 53.40825, 60979558, 6585107]],
  107: [["VEX-p107-1.mp4", 0, 0, 100, 100, 67566273, 1616732]],
  108: [["VEX-p108-1.mp4", 0, 0, 100, 100, 69184577, 3112085]],
  109: [["VEX-p109-1.mp4", 0, 0, 100, 100, 72298234, 3791277]]
};
const largePlayer=document.querySelector('#vex-player');
let currentClip=null;
function stopClip(){
  if(!currentClip)return;
  const {controller,video,src,button}=currentClip;
  currentClip=null;
  controller.abort();
  video.pause();
  video.removeAttribute('src');
  video.load();
  video.remove();
  if(src)URL.revokeObjectURL(src);
  button.hidden=false;
  button.removeAttribute('aria-busy');
  if(largePlayer.open)largePlayer.close();
}
largePlayer.querySelector('button').addEventListener('click',stopClip);
largePlayer.addEventListener('close',()=>{if(currentClip?.popup && !largePlayer.open)stopClip()});
largePlayer.addEventListener('click',e=>{if(e.target===largePlayer)stopClip()});
async function playClip(button,doc,name,start,length){
  stopClip();
  const video=document.createElement('video');
  video.controls=true;
  video.muted=true;
  video.playsInline=true;
  video.setAttribute('aria-label',button.getAttribute('aria-label').replace('Play ',''));
  const popup=button.clientWidth<248 || button.clientHeight<130;
  const slot=button.parentNode;
  const state={button,video,popup,controller:new AbortController()};
  currentClip=state;
  button.setAttribute('aria-busy','true');
  const retry=()=>{
    if(currentClip!==state)return;
    stopClip();
    button.dataset.error='true';
    button.title='Video unavailable. Click to retry.';
  };
  delete button.dataset.error;
  button.removeAttribute('title');
  try {
    // If a host cannot serve ranges, use the PDF reader's attachment map.
    let data;
    try {
      const res=await fetch(url,{headers:{Range:'bytes='+start+'-'+(start+length-1)},signal:state.controller.signal});
      if(res.status!==206){
        await res.body?.cancel();
        throw new Error('Range not available');
      }
      data=new Uint8Array(await res.arrayBuffer());
      if(data.length!==length || String.fromCharCode(...data.slice(4,8))!=='ftyp')throw new Error('Unexpected media range');
    } catch(err) {
      if(currentClip!==state)return;
      data=(await doc.getAttachments())[name].content;
    }
    if(currentClip!==state)return;
    state.src=URL.createObjectURL(new Blob([data],{type:'video/mp4'}));
    video.addEventListener('error',retry,{once:true});
    video.addEventListener('ended',()=>{if(currentClip===state)stopClip()},{once:true});
    video.addEventListener('keydown',e=>{if(e.key==='Escape'&&!document.fullscreenElement){stopClip();button.focus({preventScroll:true})}});
    video.src=state.src;
    button.removeAttribute('aria-busy');
    if(popup){
      largePlayer.append(video);
      largePlayer.showModal();
    } else {
      button.hidden=true;
      slot.append(video);
    }
    video.focus({preventScroll:true});
    await video.play().catch(()=>{}); // Native controls remain available if autoplay is blocked.
  } catch(err) {retry()}
}
function addVideos(el,doc){
  const page=el.dataset.n;
  if(!clips[page] || el.querySelector('.clip'))return;
  clips[page].forEach(([file,x,y,w,h,start,length],i)=>{
    const slot=document.createElement('div');
    slot.className='clip';
    Object.assign(slot.style,{left:x+'%',top:y+'%',width:w+'%',height:h+'%'});
    const button=document.createElement('button');
    button.type='button';
    button.setAttribute('aria-label','Play video '+(i+1)+' on page '+page);
    button.addEventListener('click',()=>playClip(button,doc,file,start,length));
    slot.append(button);
    el.append(slot);
  });
}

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
      state.task=p.render({canvasContext:canvas.getContext('2d',{alpha:false}),annotationMode:pdf.AnnotationMode.DISABLE,viewport});
      const text=p.getTextContent().then(t=>t.items.map(x=>x.str).join(' ')).catch(()=>'');
      await state.task.promise;
      if(active.get(el)!==state)return;
      el.querySelector('canvas')?.remove();
      el.append(canvas);
      addVideos(el,doc);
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
        if(currentClip && el.contains(currentClip.button))stopClip();
        el.querySelectorAll('.clip').forEach(slot=>slot.remove());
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
