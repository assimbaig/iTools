(() => {
  const ticker=document.querySelector('.tool-ticker');
  if(!ticker)return;
  const viewport=ticker.querySelector('.tool-ticker-viewport');
  const track=ticker.querySelector('.tool-ticker-track');
  const list=track.querySelector('ul');
  const button=ticker.querySelector('.tool-ticker-toggle');
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  const copy=list.cloneNode(true);
  copy.classList.add('ticker-copy');
  copy.setAttribute('aria-hidden','true');
  copy.querySelectorAll('a').forEach(link=>{link.tabIndex=-1;});
  track.append(copy);
  ticker.dataset.direction=getComputedStyle(ticker).direction;
  function updateSize(){
    ticker.style.setProperty('--ticker-viewport',viewport.clientWidth+'px');
    const length=list.getBoundingClientRect().width;
    ticker.style.setProperty('--ticker-length',length+'px');
    ticker.style.setProperty('--ticker-period',Math.max(12,length/41)+'s');
  }
  function setRunning(running){
    ticker.dataset.running=running?'true':'false';
    button.textContent=running?ticker.dataset.pause:ticker.dataset.play;
    button.setAttribute('aria-label',running?ticker.dataset.pauseLabel:ticker.dataset.playLabel);
    viewport.scrollLeft=0;
  }
  let paused=false;
  try{paused=sessionStorage.getItem('itools.ticker.paused')==='1';}
  catch{/* A local preference is optional. */}
  button.addEventListener('click',()=>{
    const running=ticker.dataset.running!=='true';
    setRunning(running);
    try{sessionStorage.setItem('itools.ticker.paused',running?'0':'1');}
    catch{/* The control still works in this page. */}
  });
  motion.addEventListener('change',event=>{
    let paused=false;
    try{paused=sessionStorage.getItem('itools.ticker.paused')==='1';}catch{}
    setRunning(!event.matches&&!paused);
  });
  viewport.addEventListener('focusout',event=>{
    if(!viewport.contains(event.relatedTarget))viewport.scrollLeft=0;
  });
  if(typeof ResizeObserver==='function'){
    const observer=new ResizeObserver(updateSize);
    observer.observe(viewport);
  }else window.addEventListener('resize',updateSize);
  document.fonts?.ready.then(updateSize);
  button.hidden=false;
  updateSize();
  setRunning(!paused&&!motion.matches);
})();
