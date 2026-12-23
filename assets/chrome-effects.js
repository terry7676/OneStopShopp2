(() => {
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const pointer = matchMedia('(hover: hover) and (pointer: fine)');
  const logo = document.querySelector('.navbar .logo');
  let brandLayer, brandTimer, brandPlaying = false, lastEnd = -10000;
  const cleanupBrand = () => {
    clearTimeout(brandTimer);
    brandLayer?.remove();
    brandLayer = null;
    logo?.classList.remove('brand-fracturing');
    brandPlaying = false;
    lastEnd = performance.now();
  };

  // Clip clones of the *actual* wordmark and image into irregular shards.
  // No substitute font, generated logo, or destructive image modification.
  function fractureBrand(force = false) {
    if (!logo || motion.matches || document.hidden || brandPlaying ||
        (!force && performance.now() - lastEnd < 260) ||
        typeof Element.prototype.animate !== 'function' || !CSS.supports('clip-path','polygon(0 0,100% 0,0 100%)')) return;
    const parts = [...logo.querySelectorAll(':scope > .logo-icon, :scope > .logo-text')];
    if (parts.length !== 2 || !parts[0].complete || !parts[0].naturalWidth) return;
    const bounds = logo.getBoundingClientRect();
    if (bounds.width < 50 || bounds.height < 10) return;
    const snapshots = parts.map(node => {
      const r = node.getBoundingClientRect(), cs = getComputedStyle(node);
      const copy = node.cloneNode(true);
      copy.removeAttribute('id');
      copy.setAttribute('aria-hidden','true');
      Object.assign(copy.style, {
        left: (r.left-bounds.left)+'px', top: (r.top-bounds.top)+'px',
        width: r.width+'px', height: r.height+'px', lineHeight: cs.lineHeight,
        fontFamily: cs.fontFamily, fontWeight: cs.fontWeight, fontSize: cs.fontSize,
        backgroundPosition: cs.backgroundPosition, animation: 'none'
      });
      return copy;
    });
    brandLayer = document.createElement('span');
    brandLayer.className = 'brand-fragment-layer';
    brandLayer.setAttribute('aria-hidden','true');
    const cols = 9, rows = bounds.height > 50 ? 3 : 2;
    const point = (x,y) => {
      const dx = x===0||x===cols ? 0 : (Math.random()-.5)*3.8;
      const dy = y===0||y===rows ? 0 : (Math.random()-.5)*13;
      return [x*100/cols+dx,y*100/rows+dy];
    };
    const vertices = Array.from({length:rows+1},(_,y)=>Array.from({length:cols+1},(_,x)=>point(x,y)));
    const small = innerWidth < 769;
    const duration = 1650;
    const animateTriangle = pts => {
      const fragment = document.createElement('span');
      fragment.className = 'brand-fragment';
      fragment.style.clipPath = 'polygon('+pts.map(p=>p[0]+'% '+p[1]+'%').join(',')+')';
      // Rotate each shard around its own center, rather than the whole wordmark.
      const cx=pts.reduce((n,p)=>n+p[0],0)/3, cy=pts.reduce((n,p)=>n+p[1],0)/3;
      fragment.style.transformOrigin = cx+'% '+cy+'%';
      snapshots.forEach(s=>fragment.append(s.cloneNode(true)));
      brandLayer.append(fragment);
      const dx=(cx-50)*(small?.38:.83)+(Math.random()-.5)*(small?30:50);
      const dy=(cy-50)*(small?.38:.68)+(Math.random()-.5)*(small?25:35);
      const angle=(Math.random()-.5)*75;
      const lag = Math.random()*70;
      const animation = fragment.animate([
        {transform:'translate(0,0) rotate(0deg) scale(1)',filter:'brightness(1)',opacity:1,offset:0},
        {transform:'translate(0,0) rotate(0deg) scale(1)',filter:'brightness(1)',opacity:1,offset:.07},
        {transform:'translate('+dx+'px,'+dy+'px) rotate('+angle+'deg) scale(.79)',filter:'brightness(1.8) saturate(.72) drop-shadow(0 0 3px #72bdff)',opacity:.87,offset:.43},
        {transform:'translate('+(-dx*.20)+'px,'+(-dy*.22)+'px) rotate('+(-angle*.16)+'deg) scale(1.04)',filter:'brightness(1.48) drop-shadow(0 0 4px #72bdff)',opacity:1,offset:.72},
        {transform:'translate(0,0) rotate(0deg) scale(1)',filter:'brightness(1)',opacity:1,offset:.94},
        {transform:'translate(0,0) rotate(0deg) scale(1)',filter:'brightness(1)',opacity:1,offset:1}
      ],{duration:duration-lag,delay:lag,fill:'both',easing:'ease-in-out'});
      animation.oncancel=()=>{};
    };
    try {
      logo.append(brandLayer);
      for(let y=0;y<rows;y++) for(let x=0;x<cols;x++){
        const a=vertices[y][x],b=vertices[y][x+1],c=vertices[y+1][x],d=vertices[y+1][x+1];
        if ((x+y)%2) {animateTriangle([a,b,c]);animateTriangle([b,d,c]);}
        else {animateTriangle([a,b,d]);animateTriangle([a,d,c]);}
      }
      brandPlaying = true;
      logo.classList.add('brand-fracturing');
      brandTimer=setTimeout(cleanupBrand,duration+80);
    } catch (_) {cleanupBrand();}
  }

  if (logo && !motion.matches && typeof Element.prototype.animate==='function') {
    logo.classList.add('logo-motion-ready');
    logo.setAttribute('role','button');
    logo.setAttribute('tabindex','0');
    logo.setAttribute('aria-label','OneStopShopp Solutions — replay logo animation');
    logo.addEventListener('pointerenter',()=>{if(pointer.matches) fractureBrand();});
    logo.addEventListener('click',()=>fractureBrand(true));
    logo.addEventListener('keydown',event=>{
      if(event.key==='Enter'||event.key===' '){event.preventDefault();fractureBrand(true);}
    });
    const intro = ()=>setTimeout(()=>fractureBrand(),550);
    const image = logo.querySelector('.logo-icon');
    if (image?.complete) intro(); else image?.addEventListener('load',intro,{once:true});
  }

  // Only fine pointers drive the 3D tilt; touch users keep normal scrolling.
  const covers = [...document.querySelectorAll('#publications .book-card > a:first-child')];
  const reset = cover => {
    cover.classList.remove('cover-tilting');
    for (const prop of ['--tilt-x','--tilt-y','--reflect-x','--reflect-y','--reflect-angle'])
      cover.style.removeProperty(prop);
  };
  for(const cover of covers){
    const image=cover.querySelector('img');
    if(!image)continue;
    cover.classList.add('book-cover-tilt');
    let frame=0;
    cover.addEventListener('pointermove',event=>{
      if(!pointer.matches||motion.matches||event.pointerType==='touch'||
         cover.classList.contains('particle-pending')||cover.classList.contains('particle-forming'))return;
      cancelAnimationFrame(frame);
      frame=requestAnimationFrame(()=>{
        const rect=cover.getBoundingClientRect();
        if(!rect.width||!rect.height)return;
        const x=Math.max(0,Math.min(1,(event.clientX-rect.left)/rect.width));
        const y=Math.max(0,Math.min(1,(event.clientY-rect.top)/rect.height));
        cover.style.setProperty('--tilt-x',((.5-y)*17)+'deg');
        cover.style.setProperty('--tilt-y',((x-.5)*23)+'deg');
        cover.style.setProperty('--reflect-x',(x*100)+'%');
        cover.style.setProperty('--reflect-y',(y*100)+'%');
        cover.style.setProperty('--reflect-angle',(104+x*32)+'deg');
        cover.style.setProperty('--cover-left',image.offsetLeft+'px');
        cover.style.setProperty('--cover-top',image.offsetTop+'px');
        cover.style.setProperty('--cover-w',image.offsetWidth+'px');
        cover.style.setProperty('--cover-h',image.offsetHeight+'px');
        cover.classList.add('cover-tilting');
      });
    },{passive:true});
    const settle=()=>{cancelAnimationFrame(frame);reset(cover);};
    cover.addEventListener('pointerleave',settle);
    cover.addEventListener('pointercancel',settle);
    cover.addEventListener('blur',settle);
  }

  // One-shot perimeter trace, with a chrome/blue gradient and a brief leading spark.
  if(!motion.matches && 'IntersectionObserver' in window){
    const ns='http://www.w3.org/2000/svg';
    const make=(tag,attrs={})=>{const n=document.createElementNS(ns,tag);for(const [k,v] of Object.entries(attrs))n.setAttribute(k,v);return n;};
    const cards=[...document.querySelectorAll('#forest-frenzy .spotlight-card, #projects .app-project, #projects .handshake-highlights-grid .card, #projects .grid > .card')];
    const observer=new IntersectionObserver(entries=>{
      for(const entry of entries) if(entry.isIntersecting){
        entry.target.classList.add('is-traced');
        observer.unobserve(entry.target);
      }
    },{threshold:.2,rootMargin:'0px 0px -24px 0px'});
    cards.forEach((card,i)=>{
      const svg=make('svg',{'class':'project-trace','aria-hidden':'true','focusable':'false'});
      const defs=make('defs');
      const gradient=make('linearGradient',{id:'project-chrome-'+i,x1:'0%',y1:'0%',x2:'100%',y2:'100%'});
      [['0%','#409dff'],['26%','#bce7ff'],['50%','#4bb8ff'],['76%','#e4f6ff'],['100%','#246aff']].forEach(([offset,color])=>gradient.append(make('stop',{offset,'stop-color':color})));
      defs.append(gradient);svg.append(defs);
      const line=make('rect',{'class':'circuit-line',pathLength:'100',stroke:'url(#project-chrome-'+i+')'});
      const spark=make('rect',{'class':'circuit-spark',pathLength:'100',stroke:'#e9fcff'});
      svg.append(line,spark);
      card.classList.add('project-circuit');
      card.append(svg);
      function fit(){
        const width=Math.max(8,card.clientWidth-2),height=Math.max(8,card.clientHeight-2);
        const radius=parseFloat(getComputedStyle(card).borderTopLeftRadius)||12;
        svg.setAttribute('viewBox','0 0 '+width+' '+height);
        for(const rect of [line,spark]){
          rect.setAttribute('x','1.5');rect.setAttribute('y','1.5');
          rect.setAttribute('width',Math.max(1,width-3));rect.setAttribute('height',Math.max(1,height-3));
          rect.setAttribute('rx',Math.max(3,radius-2));
        }
      }
      fit();
      if('ResizeObserver' in window)new ResizeObserver(fit).observe(card);
      observer.observe(card);
    });
  }
  motion.addEventListener?.('change',()=>{
    if(motion.matches){cleanupBrand();covers.forEach(reset);logo?.classList.remove('logo-motion-ready');logo?.removeAttribute('role');logo?.removeAttribute('tabindex');logo?.removeAttribute('aria-label');}
  });
  pointer.addEventListener?.('change',()=>{if(!pointer.matches)covers.forEach(reset);});
  document.addEventListener('visibilitychange',()=>{if(document.hidden){cleanupBrand();covers.forEach(reset);}});
  window.addEventListener('resize',()=>{if(brandPlaying)cleanupBrand();covers.forEach(reset);},{passive:true});
})();
