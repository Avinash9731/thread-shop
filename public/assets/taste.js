(function(){
if(window.__taste)return;window.__taste=1;
if(matchMedia('(prefers-reduced-motion:reduce)').matches||!('IntersectionObserver'in window))return;
var SEL='main .head,main .grid>*,main .cats>*,main .perks3>*,main .edit-text,main .edit-img,main .look>*,main .banner,main .page-h,main .box,main fieldset,main .recap,main .narrow>*,main .two>*,main .cols2>*,#ftr .wrap>*';
function done(el){setTimeout(function(){el.classList.remove('rv','in','rvi');el.style.transitionDelay='';el.style.animationDelay=''},1100)}
var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target);done(e.target)}})},{rootMargin:'0px 0px -8% 0px',threshold:.05});
function add(el){
if(el.__rv)return;el.__rv=1;
var i=Array.prototype.indexOf.call(el.parentNode.children,el),d=Math.min(i%4,3)*80;
var r=el.getBoundingClientRect();
if(r.bottom<=0)return;
if(r.top<innerHeight*.92){el.style.animationDelay=d+'ms';el.classList.add('rvi');done(el);return}
el.style.transitionDelay=d+'ms';el.classList.add('rv');io.observe(el)}
var q=0;
function scan(){q=0;document.querySelectorAll(SEL).forEach(add)}
function sched(){if(!q)q=requestAnimationFrame(scan)}
scan();
new MutationObserver(sched).observe(document.body,{childList:true,subtree:true});
var s2=document.createElement('script');s2.src='assets/taste2.js';document.head.appendChild(s2);
})();
