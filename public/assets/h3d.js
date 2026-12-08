(function(){
var hero=document.querySelector('.hero');if(!hero)return;
var P='?auto=compress&cs=tinysrgb&w=1000',px=function(i){return 'https://images.pexels.com/photos/'+i+'/pexels-photo-'+i+'.jpeg'+P};
var S=[
{slug:'jacket',word:'PUFFER',name:'Puffer Jacket',price:5499,bg:'#c2410c',img:px(14707926),line:'Warm without the weight.',sub:'Built for cold mornings and long rides.'},
{slug:'denim_jacket',word:'DENIM',name:'Denim Jacket',price:3299,bg:'#1e3a8a',img:px(4258605),line:'Denim that gets better.',sub:'Washed once, worn for years.'},
{slug:'tee',word:'TEE',name:'Oversized Tee',price:1299,bg:'#9f1239',img:px(18425197),line:'The tee you reach for.',sub:'Heavy cotton. Custom embroidery on request.'},
{slug:'sweat',word:'KNIT',name:'Crew Knit',price:2499,bg:'#14532d',img:px(31589335),line:'Soft layers, sharp fit.',sub:'A crew knit for every season.'},
{slug:'hoodie',word:'HOODIE',name:'Everyday Hoodie',price:2299,bg:'#3b0764',img:px(30095401),line:'Made for every day.',sub:'Brushed inside, clean outside.'},
{slug:'pants',word:'JEANS',name:'Straight Jeans',price:2799,bg:'#111827',img:px(30710032),line:'Straight cut, no fuss.',sub:'Sizes 28 to 38.'}];
var DEF=S.slice();
Promise.all([fetch('/api/products').then(function(r){return r.json()}).catch(function(){return null}),fetch('/api/hero').then(function(r){return r.json()}).catch(function(){return null})]).then(function(a){
 var L=a[0]&&(a[0].products||a[0]);if(!Array.isArray(L))L=[];
 var byslug=function(sl){return L.filter(function(p){return p.slug===sl})[0]};
 var H=a[1]&&a[1].slides;
 if(Array.isArray(H)&&H.length){
  S=H.filter(function(x){return x.on!==false}).map(function(x){var m=x.slug&&byslug(x.slug);
   return {slug:x.slug,word:x.word||(m?m.n.split(' ').pop().toUpperCase():'THREAD'),name:m?m.n:'',price:m?m.p:0,bg:x.bg||'#1b1b1b',img:x.img||(m&&m.img)||'',line:x.line||(m?m.n:''),sub:x.sub||(m?m.d:''),tag:x.tag,link:x.link||(x.slug?'/product-'+x.slug+'.html':'/shop.html')}});
  if(!S.length)S=DEF;
 }else{
  S.forEach(function(s){var m=byslug(s.slug);if(m){s.name=m.n||s.name;s.price=m.p||s.price;if(m.img)s.img=m.img}});
 }
 i=0;dots.innerHTML='';S.forEach(function(_,k){var b=document.createElement('i');b.onclick=function(){go(k)};dots.appendChild(b)});draw();auto();
});
var el=document.createElement('section');el.className='h3d';el.setAttribute('aria-label','Featured products');el.tabIndex=0;
el.innerHTML='<div class="h3d-word"></div><div class="h3d-stage"><div class="h3d-ring"></div><div class="h3d-ring r2"></div><div class="h3d-needle"></div><div class="h3d-img"></div><div class="h3d-tag"></div></div><div class="h3d-copy"><h1></h1><p></p><a class="h3d-btn" href="#">Shop now</a></div><div class="h3d-nav"><button type="button" aria-label="Previous" data-d="-1">&larr;</button><div class="h3d-dots"></div><button type="button" aria-label="Next" data-d="1">&rarr;</button></div><div class="h3d-hint">Drag or swipe to explore</div>';
hero.style.display='none';document.body.classList.add('home3d');hero.parentNode.insertBefore(el,hero);
var q=function(s){return el.querySelector(s)},i=0,timer,dots=q('.h3d-dots');
S.forEach(function(_,k){var b=document.createElement('i');b.onclick=function(){go(k)};dots.appendChild(b)});
function draw(){
 var s=S[i];el.style.setProperty('--bg',s.bg);
 var w=q('.h3d-word');w.innerHTML='';w.style.setProperty('--n',Math.max(4,s.word.length));s.word.split('').forEach(function(c,k){var x=document.createElement('span');x.textContent=c;x.style.animationDelay=(k*45)+'ms';w.appendChild(x)});
 var im=q('.h3d-img');im.style.backgroundImage='url("'+s.img+'")';im.style.animation='none';void im.offsetWidth;im.style.animation='';
 var tg=q('.h3d-tag'),tt=s.tag||(s.name&&s.price?s.name+' · ₹'+s.price.toLocaleString('en-IN'):'');tg.textContent=tt;tg.style.display=tt?'':'none';
 q('.h3d-copy h1').textContent=s.line;q('.h3d-copy p').textContent=s.sub;
 q('.h3d-btn').href=s.link||('/product-'+s.slug+'.html');
 [].forEach.call(dots.children,function(d,k){d.className=k===i?'on':''});
}
function go(k){i=(k+S.length)%S.length;draw();auto()}
function auto(){clearInterval(timer);if(matchMedia('(prefers-reduced-motion:reduce)').matches)return;timer=setInterval(function(){go(i+1)},6500)}
el.addEventListener('click',function(e){var d=e.target.getAttribute&&e.target.getAttribute('data-d');if(d)go(i+ +d)});
el.addEventListener('keydown',function(e){if(e.key==='ArrowRight')go(i+1);if(e.key==='ArrowLeft')go(i-1)});
var sx=null;
el.addEventListener('pointerdown',function(e){sx=e.clientX});
el.addEventListener('pointerup',function(e){if(sx===null)return;var dx=e.clientX-sx;sx=null;if(Math.abs(dx)>50)go(i+(dx<0?1:-1))});
el.addEventListener('mousemove',function(e){var r=el.getBoundingClientRect(),x=(e.clientX-r.left)/r.width-.5,y=(e.clientY-r.top)/r.height-.5;
 q('.h3d-stage').style.transform='translate('+(-50+x*-3)+'%,'+(-50+y*-3)+'%) rotate('+(x*3)+'deg)';
 q('.h3d-word').style.transform='translate('+(-50+x*4)+'%,'+(-50+y*4)+'%)'});
el.addEventListener('mouseenter',function(){clearInterval(timer)});el.addEventListener('mouseleave',auto);
draw();auto();
})();
