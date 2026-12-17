const viewer=document.querySelector('dialog');
if (viewer && typeof viewer.showModal==='function') {
  const picture=viewer.querySelector('img');
  for (const link of document.querySelectorAll('.zoom')) {
    link.addEventListener('click', e=>{
      if(e.ctrlKey || e.shiftKey || e.metaKey || e.altKey) return;
      e.preventDefault();
      picture.alt=link.querySelector('img').alt;
      picture.src=link.href;
      viewer.showModal();
    });
  }
  viewer.addEventListener('click',e=>{if(e.target===viewer)viewer.close()});
}
