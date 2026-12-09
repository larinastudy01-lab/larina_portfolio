(() => {
 const svg=document.querySelector('#research-map');if(!svg)return;
 const layer=svg.querySelector('#map-layer');const nodes=[...svg.querySelectorAll('[data-node]')];const buttons=[...document.querySelectorAll('[data-map-node]')];
 const details=[...document.querySelectorAll('[data-node-detail]')];let zoom=1;let offset={x:0,y:0};let drag=null;
 function transform(){layer.setAttribute('transform',`translate(${offset.x} ${offset.y}) translate(320 200) scale(${zoom}) translate(-320 -200)`);}
 function select(id){nodes.forEach(node=>node.classList.toggle('selected',node.dataset.node===id));buttons.forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.mapNode===id)));details.forEach(detail=>detail.hidden=detail.dataset.nodeDetail!==id);}
 nodes.forEach(node=>{node.addEventListener('click',()=>select(node.dataset.node));node.addEventListener('keydown',e=>{if(['Enter',' '].includes(e.key)){e.preventDefault();select(node.dataset.node);}});});buttons.forEach(button=>button.addEventListener('click',()=>select(button.dataset.mapNode)));
 document.querySelector('#map-zoom-in').addEventListener('click',()=>{zoom=Math.min(2.5,zoom+.2);transform();});document.querySelector('#map-zoom-out').addEventListener('click',()=>{zoom=Math.max(.65,zoom-.2);transform();});document.querySelector('#map-reset').addEventListener('click',()=>{zoom=1;offset={x:0,y:0};transform();select(nodes[0].dataset.node);});
 svg.addEventListener('pointerdown',event=>{if(event.target.closest('[data-node]'))return;drag={x:event.clientX,y:event.clientY,ox:offset.x,oy:offset.y};svg.setPointerCapture(event.pointerId);});svg.addEventListener('pointermove',event=>{if(!drag)return;const rect=svg.getBoundingClientRect();offset={x:drag.ox+(event.clientX-drag.x)*640/rect.width,y:drag.oy+(event.clientY-drag.y)*400/rect.height};transform();});svg.addEventListener('pointerup',()=>drag=null);svg.addEventListener('pointercancel',()=>drag=null);
 document.querySelector('#map-filter').addEventListener('change',event=>{const id=event.target.value;nodes.forEach(node=>{node.style.opacity=(!id||node.dataset.node===id)?'1':'.25';});if(id)select(id);});select(nodes[0].dataset.node);
})();
