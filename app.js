(function(){
"use strict";

var WORKER='https://weathered-truth-998a.dcfranco613.workers.dev';

var $=function(id){return document.getElementById(id)};
var photo=$('photo'),preview=$('preview'),photoCta=$('photoCta');
var aiStatus=$('aiStatus'),aiMsg=$('aiMsg'),aiSpin=$('aiSpin');
var priceCard=$('priceCard'),listCard=$('listCard'),editCard=$('editCard');
var item=$('item'),brand=$('brand'),size=$('size'),price=$('price'),condition=$('condition'),notes=$('notes');
var aiBusy=false,hasResult=false;

/* ---------- helpers ---------- */
function show(el){el.style.display='block'}
function esc(s){return s}

function buildLinks(){
  var q=item.value.trim();
  if(!q){priceCard.style.display='none';return}
  var e=encodeURIComponent(q);
  $('vintedLink').href='https://www.vinted.com/catalog?search_text='+e+'&status[]=sold';
  $('mercariLink').href='https://www.mercari.com/search/?keyword='+e+'&status=sold_out';
  $('ebayLink').href='https://www.ebay.com/sch/i.html?_nkw='+e+'&LH_Sold=1&LH_Complete=1';
  $('amazonLink').href='https://www.amazon.com/s?k='+e;
  $('walmartLink').href='https://www.walmart.com/search?q='+e;
  show(priceCard);
}

function makeListing(){
  var name=item.value.trim()||'Item for sale';
  var b=brand.value.trim(),s=size.value.trim(),c=condition.value;
  var n=notes.value.trim(),p=price.value.trim();
  var title=name;
  if(s&&title.toLowerCase().indexOf(s.toLowerCase())<0)title+=' - Size '+s;
  var desc='';
  if(b)desc+='Brand: '+b+'\n';
  if(s)desc+='Size: '+s+'\n';
  desc+='Condition: '+c+'\n';
  if(n)desc+=n+'\n';
  desc+='\nFast shipping. Message me with any questions!';
  $('listingOut').textContent='TITLE: '+title+(p?'  -  $'+p:'')+'\n\n'+desc;
  show(listCard);
  window._cv={
    title:title,
    desc:desc,
    price:p?('$'+p):'',
    brandcond:(b?b+' - ':'')+c
  };
}

function copyText(txt,btn,label){
  if(!txt){return}
  navigator.clipboard.writeText(txt).then(function(){
    btn.textContent='Copied!';
    btn.classList.add('copied');
    setTimeout(function(){btn.textContent=label;btn.classList.remove('copied')},1500);
  });
}

$('copyBtn').addEventListener('click',function(){
  copyText($('listingOut').textContent,this,'⧉ Copy everything');
});
document.querySelectorAll('#copyRow .chip').forEach(function(btn){
  btn.addEventListener('click',function(){
    copyText(window._cv?window._cv[btn.dataset.k]:'',this,btn.textContent.replace('Copied!','')||btn.dataset.k);
    var labels={title:'Title',desc:'Description',price:'Price',brandcond:'Brand + condition'};
    setTimeout(function(){btn.textContent=labels[btn.dataset.k];btn.classList.remove('copied')},1500);
  });
});

/* ---------- edit panel ---------- */
$('editToggle').addEventListener('click',function(){
  var body=$('editBody'),open=body.style.display!=='none';
  body.style.display=open?'none':'block';
  $('editArrow').textContent=open?'▾':'▴';
});
[item,brand,size,price,condition,notes].forEach(function(el){
  el.addEventListener('input',function(){buildLinks();makeListing()});
  el.addEventListener('change',function(){buildLinks();makeListing()});
});

/* ---------- photo + auto AI ---------- */
photo.addEventListener('change',function(){
  var f=photo.files[0];
  if(!f)return;
  preview.src=URL.createObjectURL(f);
  preview.style.display='block';
  photoCta.textContent='Retake photo';
  show(editCard);
  runAI(f);
});

function img64(f){
  return new Promise(function(res,rej){
    var img=new Image();
    img.onload=function(){
      var c=document.createElement('canvas');
      var s=Math.min(1,560/Math.max(img.width,img.height));
      c.width=img.width*s;c.height=img.height*s;
      c.getContext('2d').drawImage(img,0,0,c.width,c.height);
      res(c.toDataURL("image/jpeg",0.72).split(',')[1]);
    };
    img.onerror=rej;
    img.src=URL.createObjectURL(f);
  });
}

function aiSay(msg,spinning){
  show(aiStatus);
  aiMsg.textContent=msg;
  aiSpin.className=spinning?'spinner':'spinner done';
}

async function runAI(f){
  if(aiBusy)return;
  aiBusy=true;
  aiSay('AI is looking at your item...',true);
  try{
    var b64=await img64(f);
    var r=await fetch(WORKER,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({image:b64,mime:'image/jpeg'})});
    var j=await r.json();
    if(j&&j.name){
      if(!item.value)item.value=j.name;
      if(j.brand&&!brand.value)brand.value=j.brand;
      if(j.size&&!size.value)size.value=j.size;
      if(j.condition){condition.value=j.condition}
      if(j.blurb&&!notes.value)notes.value=j.blurb;
      var tag=$('aiPriceTag');
      if(j.price_low&&j.price_high){
        tag.textContent='Estimate: $'+Math.round(j.price_low)+' - $'+Math.round(j.price_high)+' used (AI guess)';
        tag.style.display='inline-block';
        if(!price.value)price.value=Math.round((j.price_low+j.price_high)/2);
      }
      buildLinks();
      makeListing();
      hasResult=true;
      aiSay('Done: '+j.name+'. Anything can be edited below.',false);
    }else{
      aiSay('AI had no answer. Tap Edit details and type the name.',false);
    }
  }catch(e){
    aiSay('AI is offline right now. Tap Edit details and type the name.',false);
  }
  aiBusy=false;
}
})();
