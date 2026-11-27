const DATA = { artworks: "data/artworks.json", config: "data/site-config.json" };
async function readJson(path) { const r=await fetch(path); if(!r.ok) throw new Error("Could not load "+path); return r.json(); }
function text(v){return v==null?"":String(v);}
function resolveImagePath(path){const v=text(path).trim();if(!v)return "";if(/^(https?:|data:|\/)/i.test(v)||v.includes("/"))return v;return "images/"+v;}
function safeExternalLink(url){return /^https?:\/\//i.test(url||"");}
function openArtworkDialog(work){
 const dialog=document.querySelector("#artwork-dialog"),content=document.querySelector("#dialog-content");if(!dialog||!content)return;
 content.innerHTML="";const wrap=document.createElement("div");wrap.className="dialog-image-wrap";
 const img=document.createElement("img");img.src=resolveImagePath(work.image);img.alt=text(work.alt||work.title||"Painting by Nancy Nguyen");img.addEventListener("click",()=>dialog.close());wrap.appendChild(img);content.appendChild(wrap);
 const details=document.createElement("div");details.className="dialog-details";const title=document.createElement("h2");title.textContent=[text(work.title),text(work.year)].filter(Boolean).join(", ");details.appendChild(title);
 const meta=[work.medium,work.dimensions].filter(Boolean).map(text).join(" · ");if(meta){const p=document.createElement("p");p.className="dialog-metadata";p.textContent=meta;details.appendChild(p);}content.appendChild(details);dialog.showModal();
}
async function renderFeed(){
 const feed=document.querySelector("#artwork-feed");if(!feed)return;
 try{
  const [artworks,config]=await Promise.all([readJson(DATA.artworks),readJson(DATA.config)]);
  let works=artworks.filter(w=>w.image);
  if(Array.isArray(config.curatedArtworkIds)&&config.curatedArtworkIds.length){const order=new Map(config.curatedArtworkIds.map((id,i)=>[id,i]));works=works.filter(w=>order.has(w.id)).sort((a,b)=>order.get(a.id)-order.get(b.id));}
  feed.innerHTML="";
  works.forEach((work,i)=>{const article=document.createElement("article");article.className="feed-item";
   const button=document.createElement("button");button.className="feed-artwork";button.type="button";button.setAttribute("aria-label","Open "+text(work.title||"painting"));
   const img=document.createElement("img");img.src=resolveImagePath(work.image);img.alt=text(work.alt||work.title||"Painting by Nancy Nguyen");img.loading=i<2?"eager":"lazy";img.decoding="async";button.appendChild(img);button.addEventListener("click",()=>openArtworkDialog(work));article.appendChild(button);feed.appendChild(article);});
 }catch(e){feed.innerHTML='<p class="empty-state">Artwork data could not be loaded. Check <code>data/artworks.json</code> and preview through a local server.</p>';console.error(e);}
}
async function renderInstagram(){try{const c=await readJson(DATA.config);if(safeExternalLink(c.instagramUrl))document.querySelectorAll("[data-instagram-link]").forEach(a=>a.href=c.instagramUrl);}catch(e){}}
function setupDialog(){const d=document.querySelector("#artwork-dialog"),c=document.querySelector(".dialog-close");if(!d||!c)return;c.addEventListener("click",()=>d.close());d.addEventListener("click",e=>{if(e.target===d)d.close();});}
document.addEventListener("DOMContentLoaded",()=>{renderFeed();renderInstagram();setupDialog();});