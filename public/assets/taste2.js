(function(){
if(window.__t2)return;window.__t2=1;
if(matchMedia('(prefers-reduced-motion:reduce)').matches)return;
var D=document,de=D.documentElement,fine=matchMedia('(hover:hover) and (pointer:fine)').matches;
var l=D.createElement('link');l.rel='stylesheet';l.href='assets/taste2.css';D.head.appendChild(l);
de.classList.add('t2');
/* scroll progress + hero parallax */
var bar=D.createElement('i');bar.className='t2-bar';D.body.appendChild(bar);
var ht=D.querySelector('.hero-text'),hi=D.querySelector('.hero-img'),tk=0;
function sc(){tk=0;var y=scrollY,h=de.scrollHeight-innerHeight;bar.style.transform='scaleX('+(h>0?Math.min(1,y/h):0)+')';
if(y<innerHeight*1.2){if(ht){ht.style.translate='0 '+(y*.2)+'px';ht.style.opacity=Math.max(0,1-y/(innerHeight*.7))}if(hi)hi.style.translate='0 '+(y*.1)+'px'}}
addEventListener('scroll',function(){if(!tk)tk=requestAnimationFrame(sc)},{passive:true});sc();
/* word-by-word headlines */
function split(el){
if(el.__s||el.children.length||el.closest('.hero'))return;
var t=el.textContent.trim();if(!t)return;el.__s=1;el.setAttribute('aria-label',t);el.textContent='';
t.split(/\s+/).forEach(function(w,i){var a=D.createElement('span'),b=D.createElement('span');a.className='t2w';a.setAttribute('aria-hidden','true');b.textContent=w;b.style.transitionDelay=(i*70)+'ms';a.appendChild(b);el.appendChild(a);el.appendChild(D.createTextNode(' '))});
el.classList.add('t2sp');so.observe(el)}
var so=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('t2in');so.unobserve(e.target)}})},{threshold:.2});
setTimeout(function(){document.querySelectorAll('.t2sp').forEach(function(e){e.classList.add('t2in')})},7000);
/* image unveil */
var cv=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.querySelectorAll('.cv:not(.cvin)').forEach(function(t,i){setTimeout(function(){t.classList.add('cvin');setTimeout(function(){t.classList.remove('cv','cvin')},1700)},i*90)})}})},{threshold:.12,rootMargin:'0px 0px -6% 0px'});
function img(el){if(el.__c||!el.parentNode)return;el.__c=1;el.classList.add('cv');var p=el.parentNode;cv.unobserve(p);cv.observe(p);setTimeout(function(){el.classList.remove('cv','cvin')},8000)}
/* tilt on cards */
function tilt(el){if(el.__t||!fine)return;el.__t=1;
el.addEventListener('pointermove',function(e){var r=el.getBoundingClientRect(),x=(e.clientX-r.left)/r.width-.5,y=(e.clientY-r.top)/r.height-.5;el.style.transform='perspective(900px) rotateX('+(-y*7)+'deg) rotateY('+(x*9)+'deg) translateY(-4px)'});
el.addEventListener('pointerleave',function(){el.style.transform=''});
el.classList.add('t2tilt')}
var sel={sp:'main h2,main .page-h h1,main .head h1',cv:'main .tile,main .edit-img,main .banner,main .cats .cat',ti:'main .grid>*,main .cats>*'};
var q=0;
function scan(){q=0;
D.querySelectorAll(sel.sp).forEach(split);
D.querySelectorAll(sel.cv).forEach(img);
D.querySelectorAll(sel.ti).forEach(tilt)}
function sched(){if(!q)q=requestAnimationFrame(scan)}
scan();new MutationObserver(sched).observe(D.body,{childList:true,subtree:true});
/* magnetic buttons + cursor */
if(fine){
var cur=null,c=D.createElement('i');c.className='t2-cur';D.body.appendChild(c);
var tx=0,ty=0,cx=0,cy=0,run=0;
function loop(){cx+=(tx-cx)*.2;cy+=(ty-cy)*.2;c.style.transform='translate3d('+cx+'px,'+cy+'px,0)';if(Math.abs(tx-cx)+Math.abs(ty-cy)>.4)requestAnimationFrame(loop);else run=0}
D.addEventListener('pointermove',function(e){
tx=e.clientX;ty=e.clientY;c.classList.add('on');if(!run){run=1;requestAnimationFrame(loop)}
var t=e.target.closest?e.target:null;
c.classList.toggle('hov',!!(t&&t.closest('a,button,.btn,input,select,label,[role=button]')));
var b=t&&t.closest('.btn');
if(cur&&cur!==b){cur.style.translate='';cur=null}
if(b){cur=b;var r=b.getBoundingClientRect();b.style.translate=((e.clientX-r.left-r.width/2)*.22)+'px '+((e.clientY-r.top-r.height/2)*.32)+'px'}},{passive:true});
D.documentElement.addEventListener('pointerleave',function(){c.classList.remove('on')});
}
/* page transitions */
D.addEventListener('click',function(e){
var a=e.target.closest&&e.target.closest('a[href]');
if(!a||e.defaultPrevented||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||e.button||a.target||a.hasAttribute('download'))return;
var u;try{u=new URL(a.href,location.href)}catch(x){return}
if(u.origin!==location.origin||(u.pathname===location.pathname&&u.search===location.search)||/^(mailto|tel):/.test(a.getAttribute('href')))return;
e.preventDefault();de.classList.add('t2-out');setTimeout(function(){location.href=a.href},260)});
addEventListener('pageshow',function(){de.classList.remove('t2-out')});
})();
