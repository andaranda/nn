const DATA={artworks:"data/artworks.json",config:"data/site-config.json",gallery:"data/gallery.json",exhibitions:"data/exhibitions.json",exhibitionSelection:"data/exhibitions-selection.json"};
async function readJson(p){const r=await fetch(p);if(!r.ok)throw new Error("Could not load "+p);return r.json();}
function text(v){return v==null?"":String(v);}
function resolveImagePath(p){const v=text(p).trim();if(!v)return "";if(/^(https?:|data:|\/)/i.test(v)||v.includes("/"))return v;return "images/"+v;}
function safeExternalLink(u){return /^https?:\/\//i.test(u||"");}
function gallerySelection(records,settings){const byId=new Map(records.map(w=>[w.id,w]));return settings.filter(s=>s.include!==false).sort((a,b)=>(a.position??9999)-(b.position??9999)).map(s=>byId.get(s.id)).filter(w=>w&&w.image);}
async function renderGallery(){const gallery=document.querySelector("#gallery");if(!gallery)return;try{const [works,config,selection]=await Promise.all([readJson(DATA.artworks),readJson(DATA.config),readJson(DATA.gallery)]);let list=gallerySelection(works,selection);if(!list.length){gallery.innerHTML='<p class="empty-state">No artworks selected for the gallery.</p>';return;}let index=0;gallery.innerHTML="";const stage=document.createElement("div");stage.className="gallery-stage";const button=document.createElement("button");button.className="gallery-artwork";button.type="button";button.setAttribute("aria-label","Next painting");const img=document.createElement("img");img.alt="";img.decoding="async";button.appendChild(img);const details=document.createElement("div");details.className="artwork-info";gallery.append(stage,details);stage.append(button);const mantra=document.querySelector(".mantra-transition");let timer;const reduced=window.matchMedia("(prefers-reduced-motion: reduce)").matches;function showMantra(){if(reduced)return;mantra.classList.add("is-active");clearTimeout(timer);timer=setTimeout(()=>mantra.classList.remove("is-active"),700);}function render(){const w=list[index];img.src=resolveImagePath(w.image);img.alt=text(w.alt||w.title||"Painting by Nancy Nguyen");img.style.transform="";img.style.width="";img.style.maxWidth="";img.style.maxHeight="";const scaleQuery=window.matchMedia("(min-width: 601px)");const applyDisplayScale=()=>{const scaled=w.displayScale&&w.displayScale<1&&scaleQuery.matches;img.style.width=scaled?w.displayScale*100+"%":"auto";img.style.maxWidth="100%";img.style.maxHeight="100%";};applyDisplayScale();scaleQuery.onchange=applyDisplayScale;button.setAttribute("aria-label","Next painting: "+text(w.title));details.replaceChildren();const title=document.createElement("div");title.className="artwork-title";title.textContent=[text(w.title),text(w.year)].filter(Boolean).join(", ");details.append(title);const meta=[w.medium,w.size||w.dimensions].filter(Boolean).map(text).join(" · ");if(meta){const p=document.createElement("div");p.className="artwork-meta";p.textContent=meta;details.append(p);}}function next(){index=(index+1)%list.length;showMantra();render();}button.addEventListener("click",next);document.addEventListener("keydown",e=>{if(["ArrowRight","ArrowDown","PageDown"," "].includes(e.key)){e.preventDefault();next();}else if(["ArrowLeft","ArrowUp","PageUp"].includes(e.key)){e.preventDefault();index=(index-1+list.length)%list.length;showMantra();render();}});render();}catch(e){gallery.innerHTML='<p class="empty-state">Artwork data could not be loaded. Check <code>data/artworks.json</code> and preview through a local server.</p>';console.error(e);}}
function fieldValue(value){if(Array.isArray(value))return value.filter(Boolean).join("; ");return text(value).trim();}
function createArchiveEntry(w,galleryIds,exhibitionsById){const card=document.createElement("article");card.className="archive-entry";const photo=document.createElement("div");photo.className="archive-images";const imageList=Array.isArray(w.images)&&w.images.length?w.images:[w.image].filter(Boolean);imageList.forEach((src,i)=>{const img=document.createElement("img");img.src=resolveImagePath(src);img.alt=text(w.alt||w.title||"Artwork image")+(i?" — additional image":"");img.loading="lazy";img.className=i?"archive-secondary-image":"archive-primary-image";photo.append(img);});card.append(photo);const body=document.createElement("div");body.className="archive-details";const top=document.createElement("div");top.className="archive-entry-heading";const heading=document.createElement("h2");heading.textContent=[w.id,w.title||"Untitled",w.year].filter(Boolean).join(" · ");top.append(heading);const print=document.createElement("button");print.type="button";print.className="tear-sheet-button";print.textContent="Print tear sheet";print.setAttribute("aria-label","Print curatorial tear sheet for "+(w.title||w.id));print.addEventListener("click",()=>printTearSheet(w,exhibitionsById));top.append(print);body.append(top);const galleryState=galleryIds.has(w.id)?"Included in gallery":"Archive only";const fields=[["Gallery",galleryState],["Material",w.material],["Year",w.year],["Size",w.size||w.dimensions],["Status",w.status],["Location",w.location],["Exhibition history",w.exhibitionHistory],["Medium",w.medium],["Support",w.support],["Series",w.series],["Short description",w.shortDescription||w.description],["Price",w.price]];fields.forEach(([label,value])=>{const v=fieldValue(value);if(v){const p=document.createElement("p");p.className="archive-field";const strong=document.createElement("span");strong.className="archive-label";strong.textContent=label+": ";p.append(strong,document.createTextNode(v));body.append(p);}});if(w.image){const p=document.createElement("p");p.className="archive-field archive-filename";p.textContent="Image: "+text(w.image);body.append(p);}card.append(body);return card;}
function escapeHtml(value){return text(value).replace(/[&<>"']/g,ch=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[ch]));}
// TEAR SHEET FIELD SELECTION
// Add, remove, or reorder entries below to control the printed metadata.
// The first value is the printed label; the second is the artwork JSON key.
// Available keys: year, material, medium, support, size, status, location,
// series, exhibitionHistory, shortDescription, price.
// Fields not listed here remain in artworks.json but are not printed.
const TEAR_SHEET_FIELDS=[
  ["Year","year"],
  ["Material","material"],
  ["Medium","medium"],
  ["Support","support"],
  ["Size","size"],
  ["Series","series"],
  ["Exhibition history","exhibitionHistory"],
  ["Short description","shortDescription"],
  ["Price","price"]
];
function formatExhibitionHistory(ids,exhibitionsById){
  return (Array.isArray(ids)?ids:[]).map(id=>{
    const e=exhibitionsById.get(id);
    if(!e)return id;
    const title=e.name||e.gallery||id;
    const venue=e.name&&e.gallery?" — "+e.gallery:"";
    return title+venue+(e.year?" ("+e.year+")":"");
  });
}
function printTearSheet(w,exhibitionsById=new Map()){
  const win=window.open("","_blank","width=900,height=700");
  if(!win){alert("Please allow pop-ups to print the tear sheet.");return;}
  const image=resolveImagePath((Array.isArray(w.images)&&w.images.length?w.images[0]:w.image)||"");
  const fields=TEAR_SHEET_FIELDS.map(([label,key])=>[label,key==="size"?(w.size||w.dimensions):key==="exhibitionHistory"?formatExhibitionHistory(w.exhibitionHistory,exhibitionsById):key==="shortDescription"?(w.shortDescription||w.description):w[key]]).filter(([,value])=>fieldValue(value));
  const metadata=fields.map(([label,value])=>'<div class="meta-row"><dt>'+escapeHtml(label)+'</dt><dd>'+escapeHtml(fieldValue(value))+'</dd></div>').join("");
  const description=fieldValue(w.shortDescription||w.description);
  const printedDate=new Intl.DateTimeFormat("en-US",{day:"numeric",month:"long",year:"numeric"}).format(new Date());
  const safeImage=image?new URL(image,document.baseURI).href:"";
  win.document.open();
  win.document.write('<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+escapeHtml(w.title||"Untitled")+' — Nancy Nguyen</title><style>*{box-sizing:border-box}html,body{margin:0;background:#fff;color:#454545;font-family:"Helvetica Neue",Helvetica,Arial,sans-serif;-webkit-font-smoothing:antialiased}.sheet{width:100%;min-height:100vh;padding:13mm 15mm 12mm;display:flex;flex-direction:column}.masthead{display:flex;justify-content:space-between;align-items:center;padding-bottom:5mm;border-bottom:1px solid #e8e8e8;color:#888;font-size:9pt;letter-spacing:.04em}.eyebrow{font-size:8pt;letter-spacing:.12em;text-transform:uppercase;color:#999;margin:9mm 0 2mm}.title{font-size:22pt;line-height:1.2;font-weight:300;letter-spacing:.01em;color:#555;margin:0}.content{display:grid;grid-template-columns:minmax(0,1.45fr) minmax(55mm,.8fr);gap:10mm;align-items:start;flex:1}.art{display:flex;align-items:center;justify-content:center;min-height:110mm}.art img{display:block;max-width:100%;max-height:165mm;object-fit:contain}.metadata{border-top:1px solid #e8e8e8;padding-top:2mm}.meta-row{display:grid;grid-template-columns:34% 1fr;gap:4mm;padding:2.4mm 0;border-bottom:1px solid #eee;font-size:8.5pt;line-height:1.4}.meta-row dt{color:#999}.meta-row dd{margin:0;color:#555;overflow-wrap:anywhere}.description{font-size:9pt;line-height:1.6;color:#777;margin:7mm 0 0}.footer{border-top:1px solid #e8e8e8;padding-top:4mm;margin-top:8mm;display:flex;justify-content:space-between;color:#999;font-size:8pt;letter-spacing:.04em}@page{size:A4;margin:0}@media print{.sheet{min-height:297mm;height:297mm;break-after:avoid;page-break-after:avoid}body{-webkit-print-color-adjust:exact;print-color-adjust:exact}}@media(max-width:650px){.sheet{padding:24px}.content{grid-template-columns:1fr}.art{min-height:0}.art img{max-height:55vh}}@media print and (orientation:portrait){.content{grid-template-columns:minmax(0,1.35fr) minmax(52mm,.85fr)}}</style></head><body><main class="sheet"><header class="masthead"><span>NANCY NGUYEN</span><span>CURATORIAL TEAR SHEET</span></header><p class="eyebrow">Artwork record</p><h1 class="title">'+escapeHtml(w.title||"Untitled")+'</h1><section class="content"><div class="art">'+(safeImage?'<img src="'+escapeHtml(safeImage)+'" alt="'+escapeHtml(w.alt||w.title||"Artwork")+'">':'')+'</div><div><dl class="metadata">'+metadata+'</dl>'+(description?'<p class="description">'+escapeHtml(description)+'</p>':'')+'</div></section><footer class="footer"><span>oaht.to</span><span>Date printed: '+escapeHtml(printedDate)+'</span></footer></main><script>window.addEventListener("load",function(){setTimeout(function(){window.focus();window.print();},250);});<\/script></body></html>');
  win.document.close();
}
function selectedCvExhibitions(records,selection,type){
  const positions=new Map(selection.filter(x=>x.include!==false).map(x=>[x.id,x.position]));
  return records.filter(e=>e.type===type&&positions.has(e.id)).sort((a,b)=>positions.get(a.id)-positions.get(b.id));
}
function cvExhibitionMarkup(records){
  return records.map(e=>'<li><span class="cv-year">'+escapeHtml(e.year)+'</span><span class="cv-entry">'+(safeExternalLink(e.url)?'<a href="'+escapeHtml(e.url)+'">'+escapeHtml(exhibitionLine(e))+'</a>':escapeHtml(exhibitionLine(e)))+'</span></li>').join("");
}
function cvContactMarkup(profile){
  const website=profile.website||"https://oaht.to";
  const instagram=profile.instagram||"https://www.instagram.com/oaht.n/";
  return '<div class="cv-contact"><a class="cv-contact-link" href="'+escapeHtml(website)+'" aria-label="Website"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M3.5 12h17M12 3c2.4 2.5 3.5 5.5 3.5 9s-1.1 6.5-3.5 9c-2.4-2.5-3.5-5.5-3.5-9S9.6 5.5 12 3Z" fill="none" stroke="currentColor" stroke-width="1.2"/></svg><span>'+escapeHtml(website.replace(/^https?:\/\//,"").replace(/\/$/,""))+'</span></a><a class="cv-contact-link" href="'+escapeHtml(instagram)+'" aria-label="Instagram"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.2" y="3.2" width="17.6" height="17.6" rx="5" fill="none" stroke="currentColor" stroke-width="1.6"/><circle cx="12" cy="12" r="4" fill="none" stroke="currentColor" stroke-width="1.6"/><circle cx="17.6" cy="6.6" r="1.1" fill="currentColor"/></svg><span>@'+escapeHtml(instagram.split("/").filter(Boolean).pop()||"")+'</span></a></div>';
}
function cvParagraphs(value){
  return text(value).trim().split(/\n\s*\n/).filter(Boolean).map(paragraph=>'<p>'+escapeHtml(paragraph.replace(/\n/g," "))+'</p>').join("");
}
function mantraRule(){
  const phrase="oṃ tāre tuttāre ture svāhā";
  return '<div class="cv-mantra-rule" aria-hidden="true">'+Array(9).fill(phrase).join(" · ")+'</div>';
}
function cvMarkup(profile,exhibitions,selection,printMode=false){
  const solo=selectedCvExhibitions(exhibitions,selection,"solo");
  const group=selectedCvExhibitions(exhibitions,selection,"group");
  const portrait=profile.portrait?new URL(resolveImagePath(profile.portrait),document.baseURI).href:"";
  const education=(profile.education||[]).map(x=>'<li>'+escapeHtml(x)+'</li>').join("");
  const social=cvContactMarkup(profile);
  const rule=mantraRule();
  return '<div class="cv-document '+(printMode?"cv-print-document":"")+'"><header class="cv-profile">'+(portrait?'<img class="cv-portrait" src="'+escapeHtml(portrait)+'" alt="Portrait of Nancy Nguyen">':"")+'<div><p class="cv-kicker">Artist</p><h2>Nancy Nguyen</h2>'+social+'</div></header>'+rule+'<section class="cv-bio"><h3>Biography</h3>'+cvParagraphs(profile.bio)+'</section>'+rule+'<section class="cv-statement"><h3>Artist statement</h3>'+cvParagraphs(profile.artistStatement)+'</section>'+rule+'<section><h3>Selected solo exhibitions</h3><ol class="cv-list">'+cvExhibitionMarkup(solo)+'</ol></section>'+rule+'<section><h3>Selected group exhibitions</h3><ol class="cv-list">'+cvExhibitionMarkup(group)+'</ol></section>'+rule+'<section><h3>Education</h3><ul class="cv-education-list">'+education+'</ul></section></div>';
}
function cvPrintStyles(){
  return '*{box-sizing:border-box}html,body{margin:0;background:#fff;color:#555;font-family:"Helvetica Neue",Helvetica,Arial,sans-serif;-webkit-font-smoothing:antialiased}.cv-document{max-width:180mm;margin:0 auto;padding:0;font-size:9pt;line-height:1.5}.cv-profile{display:flex;align-items:center;gap:9mm;padding-bottom:5mm}.cv-portrait{width:34mm;height:42mm;object-fit:cover;object-position:center}.cv-kicker{font-size:8pt;letter-spacing:.12em;text-transform:uppercase;color:#999;margin:0 0 2mm}.cv-profile h2{font-size:22pt;font-weight:300;letter-spacing:.01em;margin:0 0 3mm;color:#555}.cv-contact{display:flex;gap:6mm;flex-wrap:wrap;font-size:8pt;color:#888}.cv-contact-link{display:inline-flex;align-items:center;gap:2mm;text-decoration:none;color:inherit}.cv-contact-link svg{width:4mm;height:4mm;display:block}.cv-mantra-rule{height:3mm;line-height:3mm;overflow:hidden;white-space:nowrap;font-size:4pt;letter-spacing:.12em;color:#c3c3c3;text-align:center;flex:none}.cv-document section{margin-top:5mm}.cv-document h3{font-size:8pt;font-weight:500;letter-spacing:.08em;text-transform:uppercase;color:#999;margin:0 0 3mm;break-after:avoid}.cv-document p{margin:0;color:#666}.cv-bio,.cv-statement{max-width:145mm}.cv-statement p+p{margin-top:3mm}.cv-list,.cv-education-list{list-style:none;margin:0;padding:0}.cv-list li{display:grid;grid-template-columns:14mm 1fr;gap:4mm;margin:0 0 1.7mm;color:#666;break-inside:avoid}.cv-year{color:#999}.cv-list a{color:inherit;text-decoration:none}.cv-education-list li{color:#666;break-inside:avoid}.cv-statement{break-inside:auto}.cv-document section:not(.cv-statement){break-inside:auto}.cv-sample-page{height:265mm;max-width:180mm;margin:0 auto;display:flex;flex-direction:column;break-before:page;page-break-before:always}.cv-sample-head{font-size:8pt;letter-spacing:.08em;color:#999;padding-bottom:2mm;margin-bottom:0}.cv-sample-image{flex:1;min-height:0;display:flex;align-items:center;justify-content:center}.cv-sample-image img{display:block;max-width:100%;max-height:225mm;width:auto;height:auto;object-fit:contain}.cv-sample-caption{margin-top:2mm;padding-top:4mm;display:flex;justify-content:space-between;gap:8mm;font-size:9pt;color:#666}.cv-sample-caption span:last-child{color:#999;text-align:right}@page{size:A4;margin:16mm}@media print{.cv-sample-page{height:265mm}}@media screen{body{padding:20px}}';
}
function printCv(profile,exhibitions,selection,samples=[]){
  const win=window.open("","_blank","width=900,height=700");
  if(!win){alert("Please allow pop-ups to print the CV.");return;}
  const markup=cvMarkup(profile,exhibitions,selection,true);
  const sampleMarkup=samples.map(w=>{
    const path=resolveImagePath(w.image);
    const src=path?new URL(path,document.baseURI).href:"";
    const caption=[w.medium||w.material,w.size||w.dimensions].filter(Boolean).map(text).join(" · ");
    return '<section class="cv-sample-page"><header class="cv-sample-head">NANCY NGUYEN · SELECTED WORKS</header>'+mantraRule()+'<div class="cv-sample-image">'+(src?'<img src="'+escapeHtml(src)+'" alt="'+escapeHtml(w.title||"Artwork")+'">':"")+'</div>'+mantraRule()+'<footer class="cv-sample-caption"><strong>'+escapeHtml(w.title||"Untitled")+' ('+escapeHtml(w.year||"") +')</strong><span>'+escapeHtml(caption)+'</span></footer></section>';
  }).join("");
  win.document.open();
  win.document.write('<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+ (samples.length?"CV + Samples":"CV") +' — Nancy Nguyen</title><style>'+cvPrintStyles()+'</style></head><body>'+markup+sampleMarkup+'<script>window.addEventListener("load",function(){setTimeout(function(){window.focus();window.print();},350);});<\/script></body></html>');
  win.document.close();
}
async function renderCvTool(){
  const preview=document.querySelector("#cv-preview"),button=document.querySelector("#print-cv"),samplesButton=document.querySelector("#print-cv-samples");
  if(!preview||!button)return;
  try{
    const [profile,exhibitions,selection,works,gallery]=await Promise.all([readJson("data/artist-profile.json"),readJson(DATA.exhibitions),readJson(DATA.exhibitionSelection),readJson(DATA.artworks),readJson(DATA.gallery)]);
    const samples=gallerySelection(works,gallery);
    preview.innerHTML=cvMarkup(profile,exhibitions,selection);
    button.addEventListener("click",()=>printCv(profile,exhibitions,selection));
    if(samplesButton)samplesButton.addEventListener("click",()=>printCv(profile,exhibitions,selection,samples));
  }catch(e){preview.innerHTML='<p class="empty-state">Artist CV could not be loaded.</p>';console.error(e);}
}
async function renderArchive(){
  const root=document.querySelector("#works-grid");if(!root)return;
  try{
    const [works,gallery,exhibitions]=await Promise.all([readJson(DATA.artworks),readJson(DATA.gallery),readJson(DATA.exhibitions)]);
    const galleryIds=new Set(gallery.filter(x=>x.include!==false).map(x=>x.id));
    const exhibitionsById=new Map(exhibitions.map(e=>[e.id,e]));
    const years=new Map();
    works.forEach(w=>{const year=text(w.year)||"Undated";if(!years.has(year))years.set(year,[]);years.get(year).push(w);});
    root.replaceChildren();
    [...years.entries()].sort((a,b)=>Number(b[0])-Number(a[0])).forEach(([year,items],index)=>{
      const section=document.createElement("details");section.className="archive-year";section.open=index===0;
      const summary=document.createElement("summary");summary.textContent=year+" · "+items.length+" "+(items.length===1?"artwork":"artworks");
      const list=document.createElement("div");list.className="archive-year-list";
      items.forEach(w=>list.append(createArchiveEntry(w,galleryIds,exhibitionsById)));
      section.append(summary,list);root.append(section);
    });
  }catch(e){root.innerHTML='<p class="empty-state">Artwork archive could not be loaded.</p>';console.error(e);}
}
function exhibitionLine(e){return [e.name,e.gallery,e.location].filter(Boolean).join(", ");}
async function renderCvExhibitions(){const solo=document.querySelector("#solo"),group=document.querySelector("#group");if(!solo&&!group)return;try{const [records,selection]=await Promise.all([readJson("../"+DATA.exhibitions),readJson("../"+DATA.exhibitionSelection)]);const selected=new Map(selection.filter(x=>x.include!==false).map(x=>[x.id,x.position]));for(const type of ["solo","group"]){const list=document.getElementById(type);if(!list)continue;list.replaceChildren();records.filter(e=>e.type===type&&selected.has(e.id)).sort((a,b)=>selected.get(a.id)-selected.get(b.id)).forEach(e=>{const li=document.createElement("li");const year=document.createElement("span");year.className="year";year.textContent=e.year;const entry=document.createElement("div");entry.className="entry";const line=exhibitionLine(e);if(e.url&&e.url.startsWith("http")){const a=document.createElement("a");a.href=e.url;a.target="_blank";a.rel="noreferrer";a.textContent=line;entry.append(a);}else entry.textContent=line;li.append(year,entry);list.append(li);});}}catch(e){console.error("Could not load selected exhibitions",e);}}
function createExhibitionArchiveEntry(e){const card=document.createElement("article");card.className="archive-entry exhibition-entry";const body=document.createElement("div");body.className="archive-details";const heading=document.createElement("h2");heading.textContent=[e.id,e.name||e.gallery,e.year].filter(Boolean).join(" · ");body.append(heading);[["Type",e.type],["Name",e.name],["Gallery",e.gallery],["Location",e.location]].forEach(([label,value])=>{if(value){const p=document.createElement("p");p.className="archive-field";const strong=document.createElement("span");strong.className="archive-label";strong.textContent=label+": ";p.append(strong,document.createTextNode(text(value)));body.append(p);}});if(e.url){const p=document.createElement("p");p.className="archive-field";const a=document.createElement("a");a.href=e.url;a.target="_blank";a.rel="noreferrer";a.textContent=e.url;p.append(a);body.append(p);}card.append(body);return card;}
async function renderExhibitionArchive(){const root=document.querySelector("#exhibitions-grid");if(!root)return;try{const records=await readJson(DATA.exhibitions);root.replaceChildren();records.slice().sort((a,b)=>b.year-a.year||a.id.localeCompare(b.id)).forEach(e=>root.append(createExhibitionArchiveEntry(e)));}catch(e){root.innerHTML='<p class="empty-state">Exhibition archive could not be loaded.</p>';console.error(e);}}
async function renderInstagram(){try{const c=await readJson(DATA.config);if(safeExternalLink(c.instagramUrl))document.querySelectorAll("[data-instagram-link]").forEach(a=>a.href=c.instagramUrl);}catch(e){}}
document.addEventListener("DOMContentLoaded",()=>{
  const lockedArchive=document.body.classList.contains("artwork-archive")&&!document.documentElement.classList.contains("works-access");
  if(lockedArchive)return;
  renderGallery();renderArchive();renderCvTool();renderExhibitionArchive();renderCvExhibitions();renderInstagram();
});
window.addEventListener("works:unlocked",()=>{renderArchive();renderCvTool();});
