"use strict";
(() => {
  const ASSET = "assets/";
  const products = [
    {id:"collection",name:"Il set completo",category:"Set",type:"Set regalo · 6 sticker",price:1790,compare:2100,badge:"Collezione completa",image:"box.webp",desc:"Sei frasi, sei modi di ricordarti quello che conta. Una collezione completa per iniziare a riempire il tuo quotidiano di piccoli segni, oppure da regalare.",spec:"6 sticker sagomati · confezione regalo",tags:"set scatola regalo completo sei collezione motivazione"},
    {id:"money",name:"I soldi sono miei amici",category:"Sticker",type:"Sticker · Abbondanza",price:350,image:"abbondanza.webp",desc:"Un'affermazione da tenere a vista, in una grafica verde e oro ispirata alle banconote. Un promemoria personale per riflettere sul tuo rapporto con il denaro.",spec:"1 sticker sagomato · concept vinile satinato",tags:"soldi io me li merito attraggo moltiplico finanza abbondanza"},
    {id:"start",name:"Inizia prima di sentirti pronto",category:"Sticker",type:"Sticker · Iniziativa",price:350,image:"inizia.webp",desc:"Un piccolo invito all'azione, senza aspettare che tutto sia perfetto. Tipografia decisa, fondo crema e una freccia rossa per ricordarti di andare avanti.",spec:"1 sticker sagomato · concept vinile satinato",tags:"inizia pronto azione motivazione freccia"},
    {id:"step",name:"Un passo alla volta",category:"Sticker",type:"Sticker · Perseveranza",price:350,image:"passo.webp",desc:"Una scalinata blu e un messaggio semplice: non serve fare tutto oggi. L'importante è il prossimo passo.",spec:"1 sticker sagomato · concept vinile satinato",tags:"passo scala progresso perseveranza azzurro"},
    {id:"calm",name:"Non devi avere tutto sotto controllo",category:"Sticker",type:"Sticker · Serenità",price:350,image:"serenita.webp",desc:"Un sole che sorge su un paesaggio rosa. Un promemoria gentile per lasciare spazio anche alle cose che non puoi controllare.",spec:"1 sticker sagomato · concept vinile satinato",tags:"serenità calma sole rosa controllo"},
    {id:"courage",name:"Fai spazio al coraggio",category:"Sticker",type:"Sticker · Coraggio",price:350,image:"coraggio.webp",desc:"Una grafica energica e un giallo-verde acceso, per i giorni in cui hai bisogno di un promemoria deciso.",spec:"1 sticker sagomato · concept vinile satinato",tags:"coraggio forza energia giallo fluo"},
    {id:"grow",name:"Crescere richiede tempo",category:"Sticker",type:"Sticker · Crescita",price:350,image:"crescere.webp",desc:"Un fiore che cresce anche attraverso una crepa. Per ricordare che i processi importanti hanno bisogno del proprio tempo.",spec:"1 sticker sagomato · concept vinile satinato",tags:"crescita tempo fiore natura pazienza"},
    {id:"journal",name:"Quaderno — Un passo alla volta",category:"Cartoleria",type:"Quaderno · Formato A5",price:1690,image:"journal.webp",desc:"Uno spazio tutto tuo per idee, appunti e piccoli obiettivi. Un quaderno dal design essenziale, pensato per accompagnarti ogni giorno.",spec:"Concept A5 · pagine puntinate · copertina rigida",tags:"quaderno diario journal scrittura appunti obiettivi"},
    {id:"cards",name:"Carte — Ogni giorno",category:"Cartoleria",type:"Mazzo · 30 carte",price:1890,badge:"Piccoli rituali",image:"cards.webp",desc:"Trenta carte pensate per un piccolo rituale: pescane una, leggi la frase e scegli l'intenzione della tua giornata. Puoi tenerla sulla scrivania o regalarla.",spec:"Concept 30 carte · confezione coordinata",tags:"carte affermazioni mazzo rituali riflessione regalo"},
    {id:"ritual",name:"Set Piccoli rituali",category:"Set",type:"Set regalo · 2 oggetti",price:3190,compare:3580,image:"ritual.webp",desc:"Un quaderno e il mazzo Ogni giorno, insieme. Un regalo per chi vuole ritagliarsi qualche minuto di riflessione nella propria giornata.",spec:"1 quaderno A5 + 1 mazzo da 30 carte",tags:"rituale regalo quaderno carte set"},
  ];
  const byId = Object.fromEntries(products.map(p=>[p.id,p]));
  const stickers = products.filter(p=>p.category==="Sticker");
  const validStickerIds = new Set(stickers.map(p=>p.id));
  const MAX_QTY = 20;
  const CUSTOM_PRICE = 890;
  const FREE_THRESHOLD = 3500;
  const STORAGE = "segni-demo-cart-v1";
  const cartKey = ids => "custom:" + [...ids].sort().join(",");
  const validCustom = ids => Array.isArray(ids) && ids.length===3 && new Set(ids).size===3 && ids.every(id=>validStickerIds.has(id));
  const currency = cents => (cents/100).toLocaleString("it-IT",{style:"currency",currency:"EUR"});
  const esc = value => String(value??"").replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;").replaceAll("'","&#39;");
  const normalize = value => String(value??"").toLocaleLowerCase("it-IT").normalize("NFD").replace(/[\u0300-\u036f]/g,"").trim();
  const el = id => document.getElementById(id);
  const state = {category:"Tutti",search:"",sort:"curated",builder:[],cart:[],mode:null,modalProduct:null,modalQty:1,shipping:"standard"};
  let toastTimer;
  let previousFocus=null;
  let modalMax=MAX_QTY;

  function normalizeCart(raw) {
    if(!Array.isArray(raw)) return [];
    const map=new Map();
    for(const entry of raw) {
      if(!entry||typeof entry!=="object") continue;
      const qty=Number(entry.qty);
      if(!Number.isFinite(qty)||qty<1) continue;
      let normalized;
      if(typeof entry.id==="string"&&Object.hasOwn(byId,entry.id)) normalized={key:entry.id,id:entry.id,qty:Math.min(MAX_QTY,Math.floor(qty))};
      else if(validCustom(entry.ids)){const ids=[...entry.ids].sort(); normalized={key:cartKey(ids),ids,qty:Math.min(MAX_QTY,Math.floor(qty))};}
      else continue;
      const existing=map.get(normalized.key);
      if(existing) existing.qty=Math.min(MAX_QTY,existing.qty+normalized.qty); else map.set(normalized.key,normalized);
    }
    return [...map.values()];
  }
  function loadCart(){try{return normalizeCart(JSON.parse(localStorage.getItem(STORAGE)||"[]"));}catch{return [];}}
  function persist(){try{localStorage.setItem(STORAGE,JSON.stringify(state.cart));}catch{/* Still works for the open session. */}updateBadge();}
  state.cart=loadCart();

  function itemData(line) {
    if(line.ids) return {name:"Il tuo set personalizzato",type:line.ids.map(id=>byId[id].name).join(" · "),price:CUSTOM_PRICE,images:line.ids.map(id=>byId[id].image)};
    const p=byId[line.id];return {...p,images:p.pair??[p.image]};
  }
  function subtotal(){return state.cart.reduce((sum,line)=>sum+itemData(line).price*line.qty,0);}
  function shippingCost(method="standard"){const sub=subtotal();return sub===0?0:method==="express"?690:sub>=FREE_THRESHOLD?0:490;}
  function cartCount(){return state.cart.reduce((sum,line)=>sum+line.qty,0);}
  function updateBadge(){const count=cartCount();el("cartCount").textContent=count;el("openCart").setAttribute("aria-label",`Apri carrello, ${count} ${count===1?"articolo":"articoli"}`);}
  function toast(message){const t=el("toast");clearTimeout(toastTimer);t.textContent=message;t.classList.add("show");toastTimer=setTimeout(()=>{t.classList.remove("show");t.textContent="";},2700);}
  function addLine(line,qty=1) {
    const current=state.cart.find(x=>x.key===line.key);
    const old=current?.qty??0;
    const available=Math.min(MAX_QTY-old,Math.max(1,Math.floor(qty)));
    if(available<=0){toast("Quantità massima raggiunta per questo prodotto.");return false;}
    if(current)current.qty+=available;else state.cart.push({...line,qty:available});
    persist();
    if(available<qty)toast("Aggiunta la quantità disponibile (massimo 20 per prodotto).");
    return true;
  }
  function addProduct(id,qty=1){if(!Object.hasOwn(byId,id))return false;return addLine({key:id,id},qty);}
  function changeLine(key,delta){const line=state.cart.find(x=>x.key===key);if(!line)return;const next=line.qty+delta;if(next<=0)state.cart=state.cart.filter(x=>x.key!==key);else line.qty=Math.min(MAX_QTY,next);persist();}
  function removeLine(key){state.cart=state.cart.filter(x=>x.key!==key);persist();}

  function imgMarkup(p,modal=false) {
    const loading=modal?"eager":"lazy";
    if(p.pair)return `<div class="paired-img">${p.pair.map((src,i)=>`<img src="${ASSET+esc(src)}" alt="${i===0?"Quaderno":"Mazzo di carte"} del set" loading="${loading}">`).join("")}</div>`;
    return `<img src="${ASSET+esc(p.image)}" alt="${esc(p.name)}" loading="${loading}">`;
  }
  function priceMarkup(p){return `<span class="price">${p.compare?`<span class="compare">${currency(p.compare)}</span>`:""}${currency(p.price)}</span>`;}
  function productCard(p){return `<article class="product-card">
    <button class="product-image ${p.category==="Sticker"?"sticker":""}" data-details="${esc(p.id)}" aria-label="Scopri ${esc(p.name)}">
      ${p.badge?`<span class="product-badge">${esc(p.badge)}</span>`:""}${imgMarkup(p)}
    </button>
    <div class="product-info"><p class="product-type">${esc(p.type)}</p><button class="product-name" data-details="${esc(p.id)}">${esc(p.name)}</button><div class="card-bottom">${priceMarkup(p)}<button class="add-btn" type="button" data-add="${esc(p.id)}" aria-label="Aggiungi ${esc(p.name)} al carrello"><span aria-hidden="true">+</span><b class="add-label">Aggiungi</b></button></div></div></article>`;}
  function renderCatalog(){
    let result=products.filter(p=>(state.category==="Tutti"||p.category===state.category)&&normalize(p.name+" "+p.type+" "+p.tags).includes(normalize(state.search)));
    if(state.sort==="priceAsc")result.sort((a,b)=>a.price-b.price);
    else if(state.sort==="priceDesc")result.sort((a,b)=>b.price-a.price);
    else if(state.sort==="name")result.sort((a,b)=>a.name.localeCompare(b.name,"it"));
    el("productGrid").innerHTML=result.map(productCard).join("");
    el("productGrid").hidden=result.length===0;el("noResults").hidden=result.length!==0;
    el("resultsCount").textContent=`${result.length} ${result.length===1?"prodotto":"prodotti"}`;
    el("resetFilters").hidden=state.category==="Tutti"&&!state.search&&state.sort==="curated";
    document.querySelectorAll("[data-category]").forEach(b=>{const active=b.dataset.category===state.category;b.classList.toggle("active",active);b.setAttribute("aria-pressed",String(active));});
  }
  function setCategory(category,resetSearch=false){if(!["Tutti","Sticker","Set","Cartoleria"].includes(category))return;state.category=category;if(resetSearch){state.search="";el("searchInput").value="";}renderCatalog();}
  function resetFilters(){state.category="Tutti";state.search="";state.sort="curated";el("searchInput").value="";el("sortSelect").value="curated";renderCatalog();}
  function renderBuilder(keepFocus){
    el("builderGrid").innerHTML=stickers.map(p=>{
      const selected=state.builder.includes(p.id),disabled=state.builder.length===3&&!selected;
      return `<button type="button" class="builder-card ${selected?"selected":""}" data-build="${p.id}" aria-pressed="${selected}" aria-label="${selected?"Deseleziona":"Seleziona"} ${esc(p.name)}" ${disabled?"disabled":""}><span class="check" aria-hidden="true">${selected?"✓":"+"}</span><img src="${ASSET+p.image}" alt="" loading="lazy"><strong>${esc(p.name)}</strong></button>`;
    }).join("");
    el("builderSlots").innerHTML=Array.from({length:3},(_,i)=>{const p=byId[state.builder[i]];return p?`<div class="slot filled" aria-label="${esc(p.name)}"><img src="${ASSET+p.image}" alt="${esc(p.name)}"></div>`:`<div class="slot" aria-label="Spazio libero"><span>+</span></div>`;}).join("");
    const n=state.builder.length;
    el("builderStatus").textContent=n===3?"Set completo! Le tue tre frasi sono pronte.":n===0?"Seleziona 3 sticker.":`${n} di 3 selezionati · scegline ancora ${3-n}.`;
    el("addCustom").disabled=n!==3;el("clearBuilder").hidden=n===0;
    if(keepFocus){const target=el("builderGrid").querySelectorAll("[data-build]");[...target].find(b=>b.dataset.build===keepFocus)?.focus({preventScroll:true});}
  }
  function toggleBuilder(id){if(!validStickerIds.has(id))return;if(state.builder.includes(id))state.builder=state.builder.filter(x=>x!==id);else if(state.builder.length<3)state.builder.push(id);renderBuilder(id);}
  function closeMobile(){el("mobileNav").hidden=true;el("mobileToggle").setAttribute("aria-expanded","false");el("mobileToggle").setAttribute("aria-label","Apri menu");}
  function showMobile(){const open=el("mobileNav").hidden;el("mobileNav").hidden=!open;el("mobileToggle").setAttribute("aria-expanded",String(open));el("mobileToggle").setAttribute("aria-label",open?"Chiudi menu":"Apri menu");}

  const closeButton=()=>'<button class="dialog-close" type="button" data-close aria-label="Chiudi">×</button>';
  function showDialog(mode,content,{focus=true}={}){
    const dialog=el("dialog");
    if(!dialog.open){previousFocus=document.activeElement;}
    state.mode=mode;
    dialog.className=mode==="cart"?"drawer-dialog":mode==="checkout"?"checkout-dialog":"";
    el("dialogContent").innerHTML=content;
    el("dialogContent").scrollTop=0;
    if(!dialog.open){dialog.showModal();document.body.classList.add("modal-open");}
    if(focus)requestAnimationFrame(()=>{if(!dialog.open)return;const heading=el("modalTitle");if(heading){heading.tabIndex=-1;heading.focus({preventScroll:true});}});
  }
  function closeDialog(){if(el("dialog").open)el("dialog").close();}
  el("dialog").addEventListener("close",()=>{if(el("dialog").open)return;document.body.classList.remove("modal-open");state.mode=null;state.modalProduct=null;const target=previousFocus;previousFocus=null;if(target?.isConnected)target.focus({preventScroll:true});});
  el("dialog").addEventListener("click",event=>{if(event.target===el("dialog")){const rect=el("dialogContent").getBoundingClientRect();if(event.clientX<rect.left||event.clientX>rect.right||event.clientY<rect.top||event.clientY>rect.bottom)closeDialog();}});
  function stepper(qty,minusAttrs,plusAttrs,max=MAX_QTY,min=1,desc="Quantità"){return `<div class="stepper" role="group" aria-label="${esc(desc)}"><button type="button" ${minusAttrs} aria-label="Diminuisci quantità" ${qty<=min?"disabled":""}>−</button><span aria-live="polite">${qty}</span><button type="button" ${plusAttrs} aria-label="Aumenta quantità" ${qty>=max?"disabled":""}>+</button></div>`;}
  function showProduct(id){if(!Object.hasOwn(byId,id))return;state.modalProduct=id;state.modalQty=1;modalMax=Math.max(0,MAX_QTY-(state.cart.find(x=>x.key===id)?.qty??0));const p=byId[id];
    showDialog("product",`<div class="product-modal">${closeButton()}<div class="modal-image ${p.category==="Sticker"?"sticker":""}">${p.badge?`<span class="product-badge">${esc(p.badge)}</span>`:""}${imgMarkup(p,true)}</div><div class="product-modal-copy"><p class="eyebrow">${esc(p.type)}</p><h2 id="modalTitle">${esc(p.name)}</h2>${priceMarkup(p)}<p>${esc(p.desc)}</p><div class="product-specs"><strong>Dettagli</strong><br>${esc(p.spec)}</div><div class="purchase-row"><div id="productStepper">${stepper(1,'data-product-delta="-1"','data-product-delta="1"',modalMax)}</div><button class="btn primary" type="button" data-modal-add ${modalMax===0?"disabled":""}>${modalMax===0?"Quantità massima nel carrello":"Aggiungi al carrello"}</button></div><p class="demo-inline">Acquisto dimostrativo. Specifiche dei prodotti da confermare in produzione.</p></div></div>`);
  }
  function modalQuantity(delta){state.modalQty=Math.min(Math.max(1,modalMax),Math.max(1,state.modalQty+delta));const parent=el("productStepper");if(!parent)return;parent.innerHTML=stepper(state.modalQty,'data-product-delta="-1"','data-product-delta="1"',modalMax);const candidate=parent.querySelector(`[data-product-delta="${delta}"]`);if(candidate&&!candidate.disabled)candidate.focus({preventScroll:true});else parent.querySelector("button:not(:disabled)")?.focus({preventScroll:true});}
  function cartThumb(line,item){const imgs=item.images??[];return `<div class="cart-thumb ${line.ids?"bundle":""}">${imgs.slice(0,line.ids?3:1).map(src=>`<img src="${ASSET+esc(src)}" alt="">`).join("")}</div>`;}
  function totalsMarkup(method="standard"){const s=subtotal(),shipping=shippingCost(method);return `<div class="cart-totals"><div><span>Subtotale</span><strong>${currency(s)}</strong></div><div><span>Spedizione ${method==="express"?"express":"standard"} (demo)</span><strong>${shipping===0?"Gratuita":currency(shipping)}</strong></div><div class="grand"><span>Totale</span><span>${currency(s+shipping)}</span></div></div>`;}
  function renderCart(focusKey=null,focusDelta=null,scroll=0){
    const n=cartCount(),s=subtotal();
    const lines=state.cart.map(line=>{const p=itemData(line),key=esc(line.key);return `<div class="cart-line">${cartThumb(line,p)}<div class="line-info"><div class="cart-title"><strong>${esc(p.name)}</strong><span class="price">${currency(p.price*line.qty)}</span></div><p class="line-small">${esc(p.type)}</p><div class="cart-quantity">${stepper(line.qty,`data-line="${key}" data-delta="-1"`,`data-line="${key}" data-delta="1"`,MAX_QTY,1,`Quantità ${p.name}`)}<button class="remove" type="button" data-remove="${key}">Rimuovi</button></div></div></div>`;}).join("");
    const empty=`<div class="empty-cart"><span class="empty-icon" aria-hidden="true">✳</span><h3>Il tuo carrello è vuoto.</h3><p>Inizia scegliendo una frase che vuoi portare con te.</p><button type="button" class="btn primary" data-continue>Esplora la collezione</button></div>`;
    const shippingMessage=s>=FREE_THRESHOLD?"Hai raggiunto la spedizione standard gratuita.":`Ti mancano ${currency(FREE_THRESHOLD-s)} per la spedizione standard gratuita.`;
    showDialog("cart",`<div class="drawer-head"><h2 id="modalTitle">Carrello (${n})</h2>${closeButton()}</div><div class="drawer-body" id="cartScroll">${n?lines:empty}</div>${n?`<div class="drawer-bottom"><p class="shipping-message">${shippingMessage} (demo)</p><div class="shipping-progress" aria-hidden="true"><span style="width:${Math.min(100,s/FREE_THRESHOLD*100)}%"></span></div>${totalsMarkup()}<button class="btn primary full" type="button" data-checkout>Vai al checkout</button><p class="demo-inline">Nessun addebito: ordine esclusivamente dimostrativo.</p></div>`:""}`,{focus:!focusKey});
    el("cartScroll").scrollTop=scroll;
    if(focusKey){const buttons=[...el("cartScroll").querySelectorAll("[data-line]")];const match=buttons.find(b=>b.dataset.line===focusKey&&Number(b.dataset.delta)===focusDelta&&!b.disabled)||buttons.find(b=>b.dataset.line===focusKey&&!b.disabled)||el("modalTitle");if(match===el("modalTitle"))match.tabIndex=-1;match.focus({preventScroll:true});}
  }
  function showCart(){renderCart();}
  function showCheckout(){
    if(!state.cart.length){showCart();return;}
    state.shipping="standard";
    const items=state.cart.map(line=>{const p=itemData(line);return `<div class="checkout-item"><div><strong>${esc(p.name)} × ${line.qty}</strong><small>${esc(p.type)}</small></div><span>${currency(p.price*line.qty)}</span></div>`;}).join("");
    showDialog("checkout",`<div class="checkout-wrap">${closeButton()}<div class="checkout-head"><button type="button" class="back-btn" data-back-cart>Torna al carrello</button><h2 id="modalTitle">Checkout</h2></div><div class="checkout-demo"><strong>Modalità dimostrativa.</strong> Usa dati inventati. Non vengono inviati o salvati, non è necessario inserire una carta e nessun prodotto verrà spedito.</div><div class="checkout-grid"><form id="checkoutForm" class="checkout-form">
      <div class="fake-details"><h3>Dati di esempio</h3><button type="button" class="link-button" id="fillExample">Compila dati fittizi</button></div>
      <label>Email <input type="email" name="email" required autocomplete="off" placeholder="persona@esempio.it" maxlength="100"></label>
      <div class="form-row"><label>Nome <input name="firstName" required autocomplete="off" placeholder="Mario" maxlength="50"></label><label>Cognome <input name="lastName" required autocomplete="off" placeholder="Rossi" maxlength="50"></label></div>
      <label>Indirizzo <input name="address" required autocomplete="off" placeholder="Via Esempio 10" maxlength="120"></label>
      <div class="form-row"><label>Città <input name="city" required autocomplete="off" placeholder="Roma" maxlength="70"></label><label>CAP <input name="postal" required autocomplete="off" placeholder="00100" inputmode="numeric" pattern="[0-9]{5}" maxlength="5" title="Inserisci 5 cifre"></label></div>
      <h3>Spedizione simulata</h3><div class="shipping-options" role="group" aria-label="Metodo di spedizione">
      <label class="ship-option"><input name="shipping" type="radio" value="standard" checked><span>Standard<small>3–5 giorni lavorativi (esempio)</small></span><strong>${shippingCost("standard")?currency(shippingCost("standard")):"Gratis"}</strong></label>
      <label class="ship-option"><input name="shipping" type="radio" value="express"><span>Express<small>1–2 giorni lavorativi (esempio)</small></span><strong>${currency(shippingCost("express"))}</strong></label></div>
      <h3>Pagamento</h3><div class="pay-description"><strong>Pagamento simulato</strong>Non saranno richiesti dati bancari e non verrà effettuato alcun addebito.</div>
      <button class="btn primary full" type="submit" id="placeOrder">Conferma ordine demo · ${currency(subtotal()+shippingCost())}</button>
    </form><aside class="checkout-summary"><h3>Riepilogo ordine</h3>${items}<div id="checkoutTotals">${totalsMarkup()}</div></aside></div></div>`);
    const form=el("checkoutForm");
    form.addEventListener("change",e=>{if(e.target.name==="shipping"){state.shipping=e.target.value==="express"?"express":"standard";el("checkoutTotals").innerHTML=totalsMarkup(state.shipping);el("placeOrder").textContent="Conferma ordine demo · "+currency(subtotal()+shippingCost(state.shipping));}});
    el("fillExample").addEventListener("click",()=>{const values={email:"demo@esempio.it",firstName:"Mario",lastName:"Rossi",address:"Via Esempio 10",city:"Roma",postal:"00100"};for(const [name,value] of Object.entries(values))form.elements.namedItem(name).value=value;});
    form.addEventListener("submit",event=>{event.preventDefault();if(!form.reportValidity()||!state.cart.length)return;completeDemoOrder();});
  }
  function completeDemoOrder(){
    if(!state.cart.length)return;
    const orderId="DEMO-"+Date.now().toString(36).slice(-6).toUpperCase();
    const lines=state.cart.map(line=>({name:itemData(line).name,qty:line.qty,total:itemData(line).price*line.qty}));
    const total=subtotal()+shippingCost(state.shipping);
    state.cart=[];persist();
    showDialog("confirmation",`<div class="confirmation">${closeButton()}<div class="confirm-mark" aria-hidden="true">✓</div><h2 id="modalTitle">Il tuo ordine demo è confermato!</h2><p class="order-number">${esc(orderId)}</p><p>Grazie per aver scelto le tue intenzioni. Questo è solo il riepilogo della simulazione: non è stato addebitato o spedito nulla.</p><ul>${lines.map(line=>`<li><span>${esc(line.name)} × ${line.qty}</span><strong>${currency(line.total)}</strong></li>`).join("")}<li><strong>Totale simulato</strong><strong>${currency(total)}</strong></li></ul><button class="btn primary" type="button" data-continue>Continua a esplorare</button></div>`);
  }
  const info={
    shipping:{title:"Spedizione e resi",copy:["In questo concept store, le tariffe standard di €4,90, la spedizione gratuita da €35 e l'opzione express da €6,90 sono esclusivamente dimostrative.","Il catalogo non è collegato a un magazzino: nessuna spedizione, restituzione o transazione avrà luogo. Le condizioni commerciali effettive dovranno essere definite prima del lancio."]},
    privacy:{title:"Privacy e dati",copy:["Il carrello viene salvato localmente nel tuo browser per permetterti di continuare la simulazione anche dopo un aggiornamento della pagina.","I campi del checkout richiedono dati fittizi; non vengono inviati a un server né salvati nell'applicazione. Non ci sono integrazioni di pagamento. Puoi eliminare il carrello dall'interfaccia."]},
    demo:{title:"Come funziona la demo",copy:["Puoi esplorare il catalogo, aggiungere prodotti, creare un set personalizzato, modificare quantità e simulare un ordine completo.","Prezzi, disponibilità, packaging, tempi di spedizione e specifiche sono ipotesi del concept. Nessun acquisto reale verrà effettuato."]}
  };
  function showInfo(key){if(!Object.hasOwn(info,key))return;const p=info[key];showDialog("info",`<div class="info-modal">${closeButton()}<h2 id="modalTitle">${esc(p.title)}</h2>${p.copy.map(t=>`<p>${esc(t)}</p>`).join("")}<button class="btn primary" type="button" data-close>Chiudi</button></div>`);}
  function scrollShop(){location.hash="shop";el("shop").scrollIntoView({behavior:"auto",block:"start"});}
  document.addEventListener("click",event=>{
    const button=event.target.closest("button,a");
    if(!button)return;
    const d=button.dataset;
    if(d.shop){setCategory(d.shop,true);state.sort="curated";el("sortSelect").value="curated";renderCatalog();closeMobile();return;}
    if(d.category){setCategory(d.category);return;}
    if(d.details){showProduct(d.details);return;}
    if(d.add){if(addProduct(d.add))toast("Aggiunto al carrello · "+byId[d.add].name);return;}
    if(d.build){toggleBuilder(d.build);return;}
    if(d.info){showInfo(d.info);return;}
    if(button.hasAttribute("data-close")){closeDialog();return;}
    if(d.productDelta){modalQuantity(Number(d.productDelta));return;}
    if(button.hasAttribute("data-modal-add")){if(state.modalProduct&&addProduct(state.modalProduct,state.modalQty))showCart();return;}
    if(d.line&&d.delta){const scroll=el("cartScroll")?.scrollTop??0;changeLine(d.line,Number(d.delta));renderCart(d.line,Number(d.delta),scroll);return;}
    if(d.remove){const scroll=el("cartScroll")?.scrollTop??0;removeLine(d.remove);renderCart(null,null,scroll);return;}
    if(button.hasAttribute("data-checkout")){showCheckout();return;}
    if(button.hasAttribute("data-back-cart")){showCart();return;}
    if(button.hasAttribute("data-continue")){closeDialog();resetFilters();scrollShop();return;}
    if(button.closest("#mobileNav"))closeMobile();
  });
  el("openCart").addEventListener("click",showCart);
  el("mobileToggle").addEventListener("click",showMobile);
  document.querySelector(".search-toggle").addEventListener("click",()=>{closeMobile();setCategory("Tutti",true);scrollShop();el("searchInput").focus({preventScroll:true});});
  el("searchInput").addEventListener("input",e=>{state.search=e.target.value;renderCatalog();});
  el("sortSelect").addEventListener("change",e=>{state.sort=e.target.value;renderCatalog();});
  el("resetFilters").addEventListener("click",resetFilters);el("resetEmpty").addEventListener("click",resetFilters);
  el("clearBuilder").addEventListener("click",()=>{state.builder=[];renderBuilder();});
  el("addCustom").addEventListener("click",()=>{if(!validCustom(state.builder))return;const ids=[...state.builder].sort();if(addLine({key:cartKey(ids),ids})){state.builder=[];renderBuilder();showCart();}});
  window.addEventListener("storage",e=>{if(e.key!==STORAGE)return;state.cart=loadCart();updateBadge();if(state.mode==="cart")showCart();else if(state.mode==="checkout")showCart();});
  document.addEventListener("keydown",event=>{if(event.key==="Escape"&&!el("dialog").open&&!el("mobileNav").hidden){closeMobile();el("mobileToggle").focus();}});
  window.addEventListener("resize",()=>{if(window.innerWidth>760&&!el("mobileNav").hidden)closeMobile();});
  renderCatalog();renderBuilder();updateBadge();
})();
