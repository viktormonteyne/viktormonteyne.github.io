// Keep the whole portfolio in the normal page scroll. Only render nearby sheets.
const pages=document.querySelector('#pages');
const number=document.querySelector('#page');
const sections=document.querySelector('#section');
const controls=document.querySelector('.controls');
const openPdf=document.querySelector('.openpdf');
const url='dte-nea.pdf?v=00781228ab';
const status=pages.querySelector('.status');

// Each row gives the PDF attachment, its rectangle (%) and its byte range.
// Clips are stored once in the portfolio PDF. The optional final box
// also makes the original slide's play or microphone icon clickable.
const clips={
  6: [["dte-01.mp4", 0.75522, 10.8336, 40.88776, 40.88777, 8274715, 16672065, [-0.852, -1.692, 12.061, 21.75]]],
  9: [["dte-02.mp4", 0.6861, 13.32596, 17.58424, 55.57491, 24948126, 5010168, [76.885, -2.774, 38.709, 22.087]]],
  11: [["dte-03.mp4", 55.97976, 77.86234, 28.62963, 21.0861, 29959641, 1117043, [77.855, -7.181, 23.775, 58.213]]],
  18: [["dte-04.mp4", 42.61649, 59.67928, 20.78804, 27.7174, 31078030, 359319, [92.191, 16.293, 25.596, 34.62]]],
  19: [["dte-05.mp4", 73.66649, 10.76481, 23.33826, 24.13408, 31438698, 4332206, [-8.449, -0.411, 22.799, 39.76]]],
  20: [["dte-06.mp4", 58.85896, 45.68918, 22.93893, 22.93893, 35772253, 5286885, [-11.094, -7.369, 19.543, 35.243]]],
  22: [["dte-07.mp4", 82.33697, 10.56375, 16.89081, 53.38332, 41060489, 1633580, [-9.312, -1.984, 40.298, 22.994]], ["dte-08.m4a", 70.08917, 62.4873, 4.76164, 8.46514, 42695417, 187056, [150.386, -6.347, 98.705, 100.412]]],
  23: [["dte-09.mp4", 60.44445, 10.55845, 38.86944, 39.6523, 42883821, 2009845, [-8.756, 0.99, 17.512, 30.956]], ["dte-10.m4a", 70.01165, 81.83281, 4.87463, 8.66601, 44895011, 179273, [246.959, -2.11, 96.418, 98.084]]],
  25: [["dte-11.mp4", 0.3376, 31.95224, 20.19996, 20.19996, 45075630, 1645298, [69.92, -13.612, 27.505, 49.601]]],
  26: [["dte-12.mp4", 2.32917, 78.97657, 19.24405, 19.24405, 46722277, 14366367]],
  28: [["dte-13.mp4", 0.9748, 78.05537, 19.30833, 19.30833, 61090221, 4068360, [3.679, -45.803, 35.252, 63.573]]],
  35: [["dte-15.mp4", 0.69499, 5.97486, 37.65762, 37.89817, 66507475, 2107476, [-0.631, -5.905, 11.279, 20.211]], ["dte-14.mp4", 65.32875, 12.959, 33.62307, 38.39225, 65159927, 1346204, [4.901, -4.379, 12.632, 19.951]], ["dte-16.mp4", 1.00878, 60.98364, 37.03007, 37.26663, 68616300, 5985846, [-1.206, -10.277, 11.47, 20.554]]],
  36: [["dte-17.mp4", 67.00284, 55.88911, 32.22493, 32.43078, 74603492, 1662629, [-2.848, -2.641, 12.428, 22.269]]],
  37: [["dte-18.mp4", 74.47639, 13.80563, 22.97311, 25.96741, 76267469, 148238, [-2.171, -11.841, 17.432, 27.812]], ["dte-19.mp4", 76.31454, 58.41153, 20.81417, 25.93572, 76417054, 145489, [-5.076, -10.893, 19.241, 27.846]]],
  38: [["dte-24.mp4", 0.61016, 10.08838, 20.59386, 20.7254, 84779294, 1955993, [0.781, 1.992, 19.446, 34.846]], ["dte-22.mp4", 35.92156, 10.11735, 18.54502, 18.66349, 83092237, 696546, [73.986, 3.446, 21.595, 38.696]], ["dte-23.mp4", 54.92558, 10.11735, 10.83515, 34.0304, 83790131, 987816, [2.471, -0.162, 36.961, 21.222]], ["dte-27.mp4", 0.61017, 30.87227, 20.59068, 20.72221, 90654653, 1057662, [79.267, 3.017, 19.449, 34.852]], ["dte-21.mp4", 67.10878, 36.00016, 19.41211, 19.53612, 82141144, 949744, [75.625, 5.39, 20.63, 36.968]], ["dte-25.mp4", 11.50003, 47.45289, 9.6953, 30.45042, 86736635, 2755643, [1.113, 12.2, 41.306, 23.717]], ["dte-20.mp4", 54.92558, 46.21372, 10.77474, 33.84065, 76563892, 5575904, [1.779, -2.04, 37.168, 21.341]], ["dte-28.mp4", 67.10265, 56.23457, 15.38602, 23.57275, 91713663, 2926230, [4.401, 1.398, 26.029, 30.637]], ["dte-26.mp4", 0.63325, 77.83952, 20.59067, 20.72221, 89493627, 1159681, [74.582, 0.986, 19.449, 34.852]]]
};
const player=document.querySelector('#nea-player');
let currentClip=null;
function stopClip(){
  if(!currentClip)return;
  const {controller,media,src,button}=currentClip;
  currentClip=null;
  controller.abort();
  media.pause();
  media.removeAttribute('src');
  media.load();
  media.remove();
  if(src)URL.revokeObjectURL(src);
  button.removeAttribute('aria-busy');
  if(player.open)player.close();
}
player.querySelector('button').addEventListener('click',stopClip);
player.addEventListener('close',()=>{if(!player.open)stopClip()});
player.addEventListener('click',e=>{if(e.target===player)stopClip()});

async function playClip(button,doc,name,start,length){
  stopClip();
  const audio=name.endsWith('.m4a');
  const media=document.createElement(audio?'audio':'video');
  media.controls=true;
  media.playsInline=true;
  media.setAttribute('aria-label',button.getAttribute('aria-label').replace('Play ',''));
  const state={button,media,controller:new AbortController()};
  currentClip=state;
  button.setAttribute('aria-busy','true');
  delete button.dataset.error;
  const retry=()=>{
    if(currentClip!==state)return;
    stopClip();
    button.dataset.error='true';
    button.title='Recording unavailable. Click to retry.';
  };
  try{
    let data;
    try{
      const res=await fetch(url,{headers:{Range:'bytes='+start+'-'+(start+length-1)},signal:state.controller.signal});
      if(res.status!==206){
        await res.body?.cancel();
        throw new Error('Range not available');
      }
      data=new Uint8Array(await res.arrayBuffer());
      if(data.length!==length || String.fromCharCode(...data.slice(4,8))!=='ftyp')throw new Error('Unexpected media range');
    }catch(err){
      if(currentClip!==state)return;
      data=(await doc.getAttachments())[name].content;
    }
    if(currentClip!==state)return;
    state.src=URL.createObjectURL(new Blob([data],{type:audio?'audio/mp4':'video/mp4'}));
    media.addEventListener('error',retry,{once:true});
    media.src=state.src;
    button.removeAttribute('aria-busy');
    player.append(media);
    player.showModal();
    media.focus({preventScroll:true});
    await media.play().catch(()=>{}); // Native controls if the browser requires a second tap.
  }catch(err){retry()}
}
function place(el,[x,y,w,h]){
  Object.assign(el.style,{left:x+'%',top:y+'%',width:w+'%',height:h+'%'});
}
function addMedia(el,doc){
  const page=el.dataset.n;
  if(!clips[page] || el.querySelector('.clip'))return;
  let videos=0;
  clips[page].forEach(([file,x,y,w,h,start,length,icon])=>{
    const button=document.createElement('button');
    button.type='button';
    button.className='clip';
    place(button,[x,y,w,h]);
    const type=file.endsWith('.m4a')?'audio recording':'video '+(++videos);
    button.title='Play '+type+' on page '+page;
    button.setAttribute('aria-label',button.title);
    button.setAttribute('aria-haspopup','dialog');
    if(icon){
      const badge=document.createElement('span');
      place(badge,icon);
      button.append(badge);
    }else button.classList.add('show-play');
    button.addEventListener('click',()=>playClip(button,doc,file,start,length));
    el.append(button);
  });
}
async function addLinks(el,p,viewport){
  const links=await p.getAnnotations({intent:'display'}).catch(()=>[]);
  if(!el.querySelector('canvas')||el.querySelector('.ref'))return;
  const seen=new Set();
  for(const link of links){
    if(link.subtype!=='Link'||!link.url?.startsWith('https://'))continue;
    const [a,b,c,d]=viewport.convertToViewportRectangle(link.rect);
    const anchor=document.createElement('a');
    anchor.className='ref';
    anchor.href=link.url;
    anchor.target='_blank';
    anchor.rel='noopener noreferrer';
    anchor.setAttribute('aria-label','View reference on '+new URL(link.url).hostname);
    if(seen.has(link.url))anchor.tabIndex=-1;
    seen.add(link.url);
    place(anchor,[100*Math.min(a,c)/viewport.width,100*Math.min(b,d)/viewport.height,
      100*Math.abs(c-a)/viewport.width,100*Math.abs(d-b)/viewport.height]);
    el.append(anchor);
  }
}

function fail() {
  status.textContent='The inline reader couldn’t load. Open the PDF to read the portfolio.';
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
    p.setAttribute('aria-label','Portfolio page '+(idx+1));
    const label=document.createElement('div');
    label.className='count';
    label.textContent='Page '+(idx+1);
    p.append(label);
    return p;
  });
  pages.replaceChildren(...sheets);
  controls.hidden=false;
  const active=new Map();
  const width=el=>Math.max(1440,Math.min(2700,Math.round(el.clientWidth*Math.max(2,window.devicePixelRatio||1))));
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
      el.querySelector('.count').textContent='Page '+el.dataset.n;
      addMedia(el,doc);
      if([12,15,20,42].includes(p.pageNumber))addLinks(el,p,viewport);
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
        el.querySelectorAll('.clip,.ref').forEach(slot=>slot.remove());
        el.querySelector('canvas')?.remove();
        doc.getPage(Number(el.dataset.n)).then(p=>{if(!active.has(el))p.cleanup()});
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
