(function(){
var of=window.fetch.bind(window),mode='cod',cfg=null;
function J(u,b){return of(u,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(b)}).then(function(r){return r.json()})}
function load(){return new Promise(function(ok,no){if(window.Razorpay)return ok();var s=document.createElement('script');s.src='https://checkout.razorpay.com/v1/checkout.js';s.onload=ok;s.onerror=function(){no(new Error('x'))};document.head.appendChild(s)})}
function online(body){
return J('/api/order',Object.assign({},body,{action:'init'})).then(function(r){
if(!r.ok)return r;
return load().then(function(){return new Promise(function(res){
var done=false;
var rp=new Razorpay({key:r.online.key,amount:r.online.amount,currency:'INR',order_id:r.online.order_id,name:'THREAD',description:'Order payment',
prefill:{name:body.to.name,email:body.to.email,contact:body.to.phone},method:r.online.method,theme:{color:'#14161a'},
handler:function(p){done=true;J('/api/order',{action:'verify',razorpay_order_id:p.razorpay_order_id,razorpay_payment_id:p.razorpay_payment_id,razorpay_signature:p.razorpay_signature}).then(res).catch(function(){res({ok:false,error:'Payment received but we could not confirm the order. Contact us with payment ID '+p.razorpay_payment_id+'.'})})},
modal:{ondismiss:function(){if(!done)res({ok:false,error:'Payment cancelled. You were not charged.'})}}});
rp.open()})},function(){return{ok:false,error:'Could not load the payment window. Check your connection.'}})
},function(){return{ok:false,error:'Could not reach the server. Try again.'}})}
window.fetch=function(u,o){
if(typeof u==='string'&&/api\/order$/.test(u)&&o&&o.method==='POST'&&mode==='online'){
return online(JSON.parse(o.body)).then(function(r){return new Response(JSON.stringify(r),{status:200,headers:{'Content-Type':'application/json'}})})}
return of(u,o)};
function build(){
var f=document.getElementById('co');if(!f)return;
var btn=f.querySelector('button[type=submit]');
var fs=Array.prototype.filter.call(f.querySelectorAll('fieldset'),function(x){return /cash when your order/i.test(x.textContent)})[0];
var opts=[];
if(cfg.open&&cfg.cod)opts.push(['cod','Cash on delivery','Pay in cash when your order arrives. We call to confirm before dispatch.']);
if(cfg.open&&cfg.online)opts.push(['online','Pay online','UPI (GPay, PhonePe, CRED, Paytm), cards, net banking']);
if(!fs)return;
if(!opts.length){fs.innerHTML='<legend>Payment</legend><p style="margin:0;color:#b00020">Checkout is paused right now. Please check back soon.</p>';btn.disabled=true;return}
mode=opts[0][0];
fs.innerHTML='<legend>Payment</legend>'+opts.map(function(x,i){return '<label style="display:flex;gap:12px;align-items:flex-start;padding:12px 0;cursor:pointer"><input type="radio" name="paym" value="'+x[0]+'"'+(i?'':' checked')+' style="margin-top:4px"><span><strong style="font-weight:600">'+x[1]+'</strong><br><span style="font-size:.9em;color:var(--mute)">'+x[2]+'</span></span></label>'}).join('');
function lab(){btn.textContent=mode==='online'?'Pay and place order':'Place order'}
lab();
fs.addEventListener('change',function(e){if(e.target.name==='paym'){mode=e.target.value;lab()}});
}
if(document.getElementById('co')||/checkout/.test(location.pathname)){
of('/api/settings',{cache:'no-store'}).then(function(r){return r.json()}).then(function(c){cfg=c;if(document.getElementById('co'))build();else document.addEventListener('DOMContentLoaded',build)}).catch(function(){})}
if(/success/.test(location.pathname)){
var o=null;try{o=JSON.parse(localStorage.getItem('mono_order')||sessionStorage.getItem('mono_order'))}catch(e){}
if(o&&o.payLabel){var n=0,t=setInterval(function(){var el=document.getElementById('ok');if(el){var w=document.createTreeWalker(el,4),x;while(x=w.nextNode()){if(/^\s*(Card|UPI)\s*$/.test(x.nodeValue)){x.nodeValue=o.payLabel;clearInterval(t);return}}}if(++n>40)clearInterval(t)},100)}}
})();
