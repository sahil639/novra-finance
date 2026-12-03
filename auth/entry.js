// Adds Log in / Create account to the header "Account menu" button (demo prototype).
(function(){
  function init(){
    var btn=document.querySelector('button[aria-label="Account menu"]');
    if(!btn||btn.dataset.authWired)return;btn.dataset.authWired="1";
    var u={};try{u=JSON.parse(localStorage.getItem("novra_user")||"{}")}catch(e){}
    var pop=document.createElement("div");
    pop.style.cssText="position:fixed;z-index:9999;display:none;min-width:210px;background:#fff;border:1px solid #deded9;border-radius:12px;padding:6px;box-shadow:0 12px 32px rgba(0,0,0,.14);font:14px Inter,system-ui,sans-serif";
    function item(t,h,fn){var a=document.createElement("a");a.textContent=t;a.href=h||"#";a.style.cssText="display:block;padding:10px 12px;border-radius:8px;color:#0b0b0a;text-decoration:none;font-weight:500";a.onmouseenter=function(){a.style.background="#f1f1ee"};a.onmouseleave=function(){a.style.background=""};if(fn)a.onclick=function(e){e.preventDefault();fn()};pop.appendChild(a)}
    if(u.signedIn){var h=document.createElement("div");h.textContent=(u.firstName?u.firstName+" "+(u.lastName||""):u.email)||"Signed in";h.style.cssText="padding:10px 12px;font-weight:600;border-bottom:1px solid #deded9;margin-bottom:4px";pop.appendChild(h);
      item("Log out","#",function(){var x=JSON.parse(localStorage.getItem("novra_user")||"{}");x.signedIn=false;localStorage.setItem("novra_user",JSON.stringify(x));location.reload()})}
    else{item("Log in","/login");item("Create account","/signup")}
    document.body.appendChild(pop);
    btn.addEventListener("click",function(e){var r=btn.getBoundingClientRect();pop.style.top=r.bottom+8+"px";pop.style.right=Math.max(8,innerWidth-r.right)+"px";pop.style.display=pop.style.display==="block"?"none":"block";e.stopPropagation()},true);
    document.addEventListener("click",function(e){if(!pop.contains(e.target))pop.style.display="none"});
  }
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",function(){setTimeout(init,300)});else setTimeout(init,300);
})();
