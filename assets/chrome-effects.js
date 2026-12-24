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
      return {copy, x:r.left-bounds.left, y:r.top-bounds.top, width:r.width, height:r.height, icon:node.classList.contains('logo-icon')};
    });
    brandLayer = document.createElement('span');
    brandLayer.className = 'brand-fragment-layer';
    brandLayer.setAttribute('aria-hidden','true');
    const small = innerWidth < 769;
    const duration = 2900;
    const animateTriangle = (pts, snapshot) => {
      const fragment = document.createElement('span');
      fragment.className = 'brand-fragment';
      fragment.style.clipPath = 'polygon('+pts.map(p=>p[0]+'% '+p[1]+'%').join(',')+')';
      // Individual shards, each with its own center, tumble completely away.
      const cx=pts.reduce((n,p)=>n+p[0],0)/3, cy=pts.reduce((n,p)=>n+p[1],0)/3;
      fragment.style.transformOrigin = cx+'% '+cy+'%';
      fragment.append(snapshot.copy.cloneNode(true));
      brandLayer.append(fragment);
      const theta = Math.random()*Math.PI*2;
      const radius = (small ? 28 : 55) + Math.random()*(small ? 43 : 90);
      const dx = Math.cos(theta)*radius + (cx-50)*(small ? .45 : .96);
      const dy = Math.sin(theta)*radius*(small ? .48 : .65);
      const angle = (Math.random()<.5 ? -1 : 1)*(75+Math.random()*180);
      const lag = Math.random()*95;
      const pose = (x,y,r,scale)=>'translate('+x+'px,'+y+'px) rotate('+r+'deg) scale('+scale+')';
      const solid = pose(0,0,0,1);
      const glow = 'brightness(1.85) saturate(.68) drop-shadow(0 0 3px #7fcdff)';
      const animation = fragment.animate([
        {transform:solid,filter:'brightness(1)',opacity:1,offset:0},
        {transform:solid,filter:'brightness(1)',opacity:1,offset:.045},
        {transform:pose(dx*.52,dy*.60,angle*.38,.68),filter:glow,opacity:1,offset:.20},
        {transform:pose(dx*.91,dy*.92,angle*.83,.26),filter:glow,opacity:.84,offset:.36},
        {transform:pose(dx,dy,angle,.035),filter:glow,opacity:0,offset:.47},
        // Hold a genuinely empty wordmark: EVERY shard is invisible before returning.
        {transform:pose(dx,dy,angle,.035),filter:glow,opacity:0,offset:.63},
        {transform:pose(dx*.82,dy*.82,angle*.75,.29),filter:glow,opacity:.82,offset:.75},
        {transform:pose(dx*.18,dy*.18,angle*.13,.82),filter:glow,opacity:1,offset:.88},
        {transform:solid,filter:'brightness(1.28)',opacity:1,offset:.955},
        {transform:solid,filter:'brightness(1)',opacity:1,offset:1}
      ],{duration:duration-lag,delay:lag,fill:'both',easing:'linear'});
      animation.oncancel=()=>{};
    };
    try {
      logo.append(brandLayer);
      // Separate meshes for the icon and the lettering: neither remains in large chunks.
      for(const snapshot of snapshots){
        const cols=snapshot.icon?5:(small?13:16);
        const rows=snapshot.icon?5:Math.max(4,Math.ceil(snapshot.height/12));
        const point=(x,y)=>{
          const dx=x===0||x===cols?0:(Math.random()-.5)*snapshot.width/cols*.46;
          const dy=y===0||y===rows?0:(Math.random()-.5)*snapshot.height/rows*.46;
          return [(snapshot.x+x*snapshot.width/cols+dx)*100/bounds.width,
                  (snapshot.y+y*snapshot.height/rows+dy)*100/bounds.height];
        };
        const vertices=Array.from({length:rows+1},(_,y)=>Array.from({length:cols+1},(_,x)=>point(x,y)));
        for(let y=0;y<rows;y++)for(let x=0;x<cols;x++){
          const a=vertices[y][x],b=vertices[y][x+1],c=vertices[y+1][x],d=vertices[y+1][x+1];
          if((x+y)%2){animateTriangle([a,b,c],snapshot);animateTriangle([b,d,c],snapshot);}
          else{animateTriangle([a,b,d],snapshot);animateTriangle([a,d,c],snapshot);}
        }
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

  // Slow chrome perimeter traces replay when a project re-enters the viewport.
  if(!motion.matches && 'IntersectionObserver' in window){
    const ns='http://www.w3.org/2000/svg';
    const make=(tag,attrs={})=>{const n=document.createElementNS(ns,tag);for(const [k,v] of Object.entries(attrs))n.setAttribute(k,v);return n;};
    const cards=[...document.querySelectorAll('#forest-frenzy .spotlight-card, #projects .app-project, #projects .handshake-highlights-grid .card, #projects .grid > .card, #vfx-lab .vfx-feature, #vfx-lab .vfx-card')];
    const observer=new IntersectionObserver(entries=>{
      for(const entry of entries) {
        if (!entry.isIntersecting) entry.target.classList.remove('is-traced');
        else if (entry.intersectionRatio >= .16 && !motion.matches) entry.target.classList.add('is-traced');
      }
    },{threshold:[0,.16]});
    cards.forEach((card,i)=>{
      const svg=make('svg',{'class':'project-trace','aria-hidden':'true','focusable':'false'});
      const defs=make('defs');
      const gradient=make('linearGradient',{id:'project-chrome-'+i,x1:'0%',y1:'0%',x2:'100%',y2:'100%'});
      [['0%','#409dff'],['26%','#bce7ff'],['50%','#4bb8ff'],['76%','#e4f6ff'],['100%','#246aff']].forEach(([offset,color])=>gradient.append(make('stop',{offset,'stop-color':color})));
      defs.append(gradient);svg.append(defs);
      const line=make('rect',{'class':'circuit-line',pathLength:'100',stroke:'url(#project-chrome-'+i+')'});
      const spark=make('rect',{'class':'circuit-spark',pathLength:'100',stroke:'#e9fcff'});
      const trail=make('rect',{'class':'circuit-trail',pathLength:'100',stroke:'#3aa9ff'});
      const echo=make('rect',{'class':'circuit-echo',pathLength:'100',stroke:'#b5eaff'});
      svg.append(line,trail,echo,spark);
      card.style.setProperty('--trace-delay',(i%3)*120+'ms');
      card.classList.add('project-circuit');
      card.append(svg);
      function fit(){
        const width=Math.max(8,card.clientWidth-2),height=Math.max(8,card.clientHeight-2);
        const radius=parseFloat(getComputedStyle(card).borderTopLeftRadius)||12;
        svg.setAttribute('viewBox','0 0 '+width+' '+height);
        for(const rect of [line,trail,echo,spark]){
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
