(function(){
  if(window.TA)return;
  function api(a,d){d=d||{};d.action=a;return fetch("api/account",{method:"POST",credentials:"same-origin",headers:{"Content-Type":"application/json","x-acct":"1"},body:JSON.stringify(d)}).then(function(r){return r.json()}).catch(function(){return{ok:false,error:"Could not reach the server. Please try again."}})}
  window.TA={api:api};
  if(!document.querySelector('link[href^="assets/account.css"]')){var l=document.createElement("link");l.rel="stylesheet";l.href="assets/account.css";document.head.appendChild(l)}
  function mount(){
    if(document.querySelector(".acctbtn"))return true;
    var c=document.querySelector(".cartbtn");if(!c)return false;
    var a=document.createElement("a");a.className="cartbtn acctbtn";a.href="account.html";a.setAttribute("aria-label","My account");
    a.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7"/></svg>';
    c.parentNode.insertBefore(a,c);return true;
  }
  var n=0,t=setInterval(function(){if(mount()||++n>50)clearInterval(t)},100);
})();

(function(){if(!document.querySelector('link[href^="assets/taste.css"]')){var k=document.createElement("link");k.rel="stylesheet";k.href="assets/taste.css";document.head.appendChild(k)}})();
(function(){var s=document.createElement("script");s.src="assets/taste.js";document.head.appendChild(s)})();
(function(){if(window.__pay)return;window.__pay=1;var s=document.createElement("script");s.src="assets/pay.js";document.head.appendChild(s)})();
