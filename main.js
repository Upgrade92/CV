'use strict';

const $ = selector => document.querySelector(selector);
const $$ = selector => [...document.querySelectorAll(selector)];
const root = document.documentElement;
const setPref = (key, value) => { try { localStorage.setItem('cz-' + key, value); } catch {} };
const getPref = key => { try { return localStorage.getItem('cz-' + key); } catch { return null; } };

// The three changed pairs in the public December 2026 D13 / Luna sample.
// Only the exact reference strings receive a hit in the original scoring.
const pairs = [
  ['M2B-05','FGBI:42','BFGI:42',
    'Dieselben vier Buchstaben, derselbe Wert. Nur die alphabetische Reihenfolge stimmt jetzt mit der Referenz überein.',
    'Same four letters, same total. This time the alphabetical order matches the reference.'],
  ['M2B-06','GIAF:42','AFGI:42',
    'Auch hier war die Auswahl schon richtig. Die strikte Textprüfung zählt die alphabetisch sortierte Antwort als zusätzlichen Treffer.',
    'The selection was already right here, too. The strict text check counts the alphabetically sorted answer as an extra hit.'],
  ['M2A-06','BDEH:54','ABEH:55',
    'Hier ersetzt A den Buchstaben D. Damit erreicht die Auswahl unter dem Gewichtslimit den höchstmöglichen Wert von 55.',
    'Here A replaces D. That change gives the highest possible total, 55, within the weight limit.']
];
let example = 0;
function showExample(n) {
  example = (n + pairs.length) % pairs.length;
  const [id, before, after, de, en] = pairs[example];
  $('#case-id').textContent = '0' + (example + 1) + ' / 03 · ' + id;
  $('#before').textContent = before;
  $('#after').textContent = after;
  $('#reading').textContent = root.lang === 'en' ? en : de;
}
$('.next').addEventListener('click', () => showExample(example+1));
$('.prev').addEventListener('click', () => showExample(example-1));

// The German document is usable even with scripts turned off.
const translations = $$('[data-en], [data-alt], [data-label]').map(el => {
  const prop = el.hasAttribute('data-label') ? 'aria-label' : el.hasAttribute('data-alt') ? 'alt' : null;
  const de = prop ? el.getAttribute(prop) : el.textContent;
  const en = el.dataset.en || el.dataset.alt || el.dataset.label;
  return {el, prop, de, en};
});
const deTitle = document.title;
function setLanguage(lang) {
  const en = lang === 'en';
  root.lang = lang;
  document.title = en ? 'Christoph Zach · Software Development, Engineering & AI' : deTitle;
  for (const t of translations) {
    if (t.prop) t.el.setAttribute(t.prop,t[lang]);
    else t.el.textContent = t[lang];
  }
  $$('[data-lang]').forEach(b => b.setAttribute('aria-pressed',String(b.dataset.lang===lang)));
  $$('.cv').forEach(el => el.href = en ? 'Christoph-Zach-Resume.pdf' : 'Christoph-Zach-Lebenslauf.pdf');
  $('#example-link').href = 'https://upgrade92.github.io/SRVA/?lang=' + lang + '#cases/D13/gains';
  $$('#srva a[href*="github.io/SRVA"]').forEach(el => el.href='https://upgrade92.github.io/SRVA/?lang='+lang);
  $('#copy-status').textContent = '';
  showExample(example);
}
const requested = new URL(location.href).searchParams.get('lang');
setLanguage((['de','en'].includes(requested) ? requested : getPref('lang')) === 'en' ? 'en' : 'de');
$$('[data-lang]').forEach(b => b.addEventListener('click', () => {
  const lang = b.dataset.lang;
  setLanguage(lang);
  setPref('lang',lang);
  const url = new URL(location.href);
  url.searchParams.set('lang',lang);
  try { history.replaceState(null,'',url); } catch {}
}));
function applyTheme() {
  const light = root.dataset.theme === 'light';
  $('.theme').setAttribute('aria-pressed',String(light));
  $('meta[name=theme-color]').content = light ? '#f7f9f8' : '#090f14';
}
applyTheme();
$('.theme').addEventListener('click', () => {
  root.dataset.theme = root.dataset.theme === 'light' ? 'dark' : 'light';
  setPref('theme',root.dataset.theme);
  applyTheme();
});

const nav = $('#nav'), toggle = $('.menu');
function menu(open) {
  nav.classList.toggle('open',open);
  toggle.setAttribute('aria-expanded',String(open));
}
toggle.addEventListener('click', () => {
  menu(!nav.classList.contains('open'));
  if (nav.classList.contains('open')) nav.querySelector('a').focus({preventScroll:true});
});
nav.addEventListener('click', () => menu(false));
document.addEventListener('click', e => { if (!e.target.closest('.menu, nav')) menu(false); });
document.addEventListener('focusin', e => { if (!e.target.closest('.menu, nav')) menu(false); });
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && nav.classList.contains('open')) {menu(false); toggle.focus();}
});
matchMedia('(max-width: 850px)').addEventListener('change', () => menu(false));
const links = $$('nav a');
const sections = links.map(a => $(a.hash));
let current = -1;
function markSection() {
  let index = sections.findLastIndex(section => section.getBoundingClientRect().top <= window.innerHeight * .35);
  if (window.innerHeight + scrollY >= root.scrollHeight-4) index = sections.length-1;
  if (index === current) return;
  current = index;
  links.forEach((a,i) => i === index ? a.setAttribute('aria-current','location') : a.removeAttribute('aria-current'));
}
window.addEventListener('scroll',markSection,{passive:true});
window.addEventListener('resize',markSection);
window.addEventListener('load',markSection);
const dialog = $('#intro');
$('#startIntro').addEventListener('click',()=>dialog.showModal());
dialog.addEventListener('click', e=>{ if(e.target === dialog || e.target.closest('button,a')) dialog.close(); });
let copyTimeout;
$('#copy').addEventListener('click',async()=>{
  let copied = false;
  try { await navigator.clipboard.writeText($('#email').textContent.trim()); copied = true; }
  catch {
    const range = document.createRange();
    range.selectNodeContents($('#email'));
    const selection = getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
  }
  const en = root.lang === 'en';
  $('#copy-status').textContent = copied ? (en?'Email address copied.':'E-Mail-Adresse kopiert.') :
    (en?'Address selected. Use your device’s Copy command.':'Adresse markiert. Bitte über das Gerätemenü kopieren.');
  clearTimeout(copyTimeout);
  copyTimeout = setTimeout(()=>$('#copy-status').textContent='',4500);
});

// A family of periodic curves wraps around the original portrait.
// Draw once, with a short, optional entrance animation and no render loop.
function plot() {
  const orbit=$('#orbit');
  const NS='http://www.w3.org/2000/svg';
  function add(tag,attrs,parent=orbit) {
    const el=document.createElementNS(NS,tag);
    Object.entries(attrs).forEach(([key,value])=>el.setAttribute(key,value));
    parent.append(el);
    return el;
  }
  const tau=Math.PI*2;
  const fixed=n=>n.toFixed(2);
  const lines=add('g',{stroke:'currentColor','stroke-width':.85});
  for(let i=0;i<48;i++){
    const u=i/47;
    let d='';
    for(let k=0;k<244;k++){
      const a=k*tau/244;
      const r=202+u*24+18*Math.cos(3*a+u*4.8)+13*Math.sin(2*a-u*3.1)+9*Math.sin(5*a+2.8*u);
      const x=1.13*r*Math.cos(a)+14*Math.cos(a*2+u*4);
      const y=.982*r*Math.sin(a)-7*Math.sin(a*3+u*5);
      d+=(k?'L':'M')+fixed(x)+' '+fixed(y);
    }
    add('path',{d:d+'Z',opacity:fixed(.24+.44*(Math.cos(tau*u)+1)/2)},lines);
  }
  const rings=add('g',{fill:'none',stroke:'currentColor'});
  add('circle',{r:192,'stroke-dasharray':'1 5',opacity:.68,'stroke-width':1.2},rings);
  add('circle',{r:264,'stroke-width':.65,opacity:.22,'stroke-dasharray':'2 6'},rings);
  const ticks=add('g',{stroke:'currentColor','stroke-width':1,opacity:.46});
  for(let i=0;i<96;i++){
    const len=i%12===0?10:i%4===0?5:1.6;
    add('line',{x1:0,x2:0,y1:258,y2:258+len,transform:'rotate('+(i*360/96)+')'},ticks);
  }
  for(const [a,r] of [[-.83,252],[2.65,260],[.51,198],[-2.08,194]]){
    const pos={cx:fixed(Math.cos(a)*r),cy:fixed(Math.sin(a)*r)};
    add('circle',{...pos,r:8,fill:'currentColor',opacity:.16});
    add('circle',{...pos,r:3.1,fill:'currentColor'});
  }
  if(!matchMedia('(prefers-reduced-motion: reduce)').matches && lines.animate){
    lines.animate([{transform:'rotate(-9deg) scale(.92)',opacity:0},{transform:'rotate(0) scale(1)',opacity:1}],{duration:1150,easing:'cubic-bezier(.16,.71,.24,1)'});
  }
}
plot();
