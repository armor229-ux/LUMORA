/* LUMORA v27 — one lightweight interaction layer.
   Replaces header-autohide (section-intercepting nav). No scroll-linked
   layout work: one passive listener, class toggle only on change. */
(function(){
'use strict';
var root=document.documentElement;root.classList.add('lum27');
/* Correct active nav from URL only — never from scroll position. */
var path=location.pathname.split('/').pop()||'index.html';
var type=new URLSearchParams(location.search).get('type');
document.querySelectorAll('.zeus-nav-item').forEach(function(a){
  var href=a.getAttribute('href')||'';
  var on=false;
  if(path==='index.html'||path==='') on=(href==='/'||href==='index.html');
  else if(path==='browse.html') on=href.indexOf('browse.html')>-1 && href.indexOf('type='+(type||'movie'))>-1;
  else on=href.split('?')[0]===path;
  a.classList.toggle('active',on);
  if(on)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');
});
/* Solid nav after scroll: passive, rAF-coalesced, change-only. */
var scrolled=false,ticking=false;
function onScroll(){
  if(ticking)return;ticking=true;
  requestAnimationFrame(function(){
    ticking=false;
    var on=window.scrollY>24;
    if(on!==scrolled){scrolled=on;document.body.classList.toggle('lum27-scrolled',on);}
  });
}
addEventListener('scroll',onScroll,{passive:true});onScroll();
/* Prefetch nav destinations on intent (hover/focus/touchstart). */
var prefetched={};
function prefetch(a){
  var href=a&&a.getAttribute('href');if(!href||prefetched[href])return;prefetched[href]=1;
  var l=document.createElement('link');l.rel='prefetch';l.href=href;document.head.appendChild(l);
}
document.querySelectorAll('.zeus-nav-item').forEach(function(a){
  a.addEventListener('pointerenter',function(){prefetch(a);},{passive:true});
  a.addEventListener('focus',function(){prefetch(a);});
  a.addEventListener('touchstart',function(){prefetch(a);},{passive:true});
});
/* Below-fold shelves: mark visible via IntersectionObserver (no scroll reads). */
if('IntersectionObserver' in window){
  var io=new IntersectionObserver(function(entries){
    entries.forEach(function(e){if(e.isIntersecting){e.target.classList.add('lum27-in');io.unobserve(e.target);}});
  },{rootMargin:'240px 0px'});
  document.querySelectorAll('.content-section').forEach(function(s){io.observe(s);});
}
/* Back/forward: native restoration, no forced top (except settings rule in premium layer). */
if('scrollRestoration' in history && !/settings\.html$/.test(path)) history.scrollRestoration='auto';
})();
