// Demo-only helpers. Nothing is sent anywhere; passwords are never stored.
window.$=(s,r=document)=>r.querySelector(s);window.$$=(s,r=document)=>[...r.querySelectorAll(s)];
window.emailOk=v=>/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v);
window.saveUser=p=>{const u=JSON.parse(localStorage.getItem("novra_user")||"{}");localStorage.setItem("novra_user",JSON.stringify({...u,...p}))};
window.getUser=()=>JSON.parse(localStorage.getItem("novra_user")||"{}");
window.wirePw=(inp)=>{const b=inp.parentElement.querySelector("button");b&&b.addEventListener("click",()=>{const s=inp.type==="password";inp.type=s?"text":"password";b.textContent=s?"Hide":"Show"})};
window.otpWire=(box,onfull)=>{const ins=$$("input",box);ins.forEach((el,i)=>{el.addEventListener("input",()=>{el.value=el.value.replace(/\D/g,"").slice(-1);if(el.value&&ins[i+1])ins[i+1].focus();if(ins.every(x=>x.value))onfull(ins.map(x=>x.value).join(""))});el.addEventListener("keydown",e=>{if(e.key==="Backspace"&&!el.value&&ins[i-1])ins[i-1].focus()});el.addEventListener("paste",e=>{const t=(e.clipboardData.getData("text")||"").replace(/\D/g,"").slice(0,ins.length);if(!t)return;e.preventDefault();[...t].forEach((c,k)=>ins[k].value=c);(ins[t.length]||ins[ins.length-1]).focus();if(t.length===ins.length)onfull(t)})});return ins};
