/** Patch mounted controls in place, preserving focus, scroll and pointer state. */
export function morphHTML(host:Element,html:string){
 const template=document.createElement('template');template.innerHTML=html;
 const key=(n:Node)=>n instanceof Element?n.id||n.getAttribute('data-action')||'':'';
 const same=(a:Node,b:Node)=>a.nodeType===b.nodeType&&(!(a instanceof Element)||b instanceof Element&&a.tagName===b.tagName&&key(a)===key(b));
 function sync(target:Node,source:Node){
  if(target.nodeType===Node.TEXT_NODE){if(target.nodeValue!==source.nodeValue)target.nodeValue=source.nodeValue;return;}
  if(target instanceof HTMLDetailsElement&&source instanceof Element&&target.open)source.setAttribute('open','');if(target instanceof Element&&source instanceof Element){for(const a of [...target.attributes])if(!source.hasAttribute(a.name))target.removeAttribute(a.name);for(const a of [...source.attributes])if(target.getAttribute(a.name)!==a.value)target.setAttribute(a.name,a.value);}
  const wanted=[...source.childNodes];for(let i=0;i<wanted.length;i++){const fresh=wanted[i];let current=target.childNodes[i];if(!current||!same(current,fresh)){const found=key(fresh)?[...target.childNodes].slice(i+1).find(n=>same(n,fresh)):undefined;if(found){target.insertBefore(found,current??null);current=found;}else{target.insertBefore(fresh.cloneNode(true),current??null);continue;}}sync(current,fresh);}
  while(target.childNodes.length>wanted.length)target.lastChild?.remove();
 }
 sync(host,template.content);
}
