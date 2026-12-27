'use strict';

const $ = (selector, root = document) => root.querySelector(selector);
const all = (selector, root = document) => [...root.querySelectorAll(selector)];
const wrap = (i, list) => (i + list.length) % list.length;
const pad = n => String(n).padStart(2, '0');
const motion = matchMedia('(prefers-reduced-motion: reduce)');
const locations = [
  {name: 'Hollow Creek', frequency: '98.6', shots: ['creek', 'room', 'landing', 'rainwindow']},
  {name: 'Black Pine Lodge', frequency: '102.4', shots: ['lodgefront', 'radio', 'nursery', 'watcher']},
  {name: 'Briar Point', frequency: '106.3', shots: ['stationfront', 'mixing', 'records', 'mic']}
];
const uk = {
  pageTitle: document.title, on: 'Звук увімк.', playError: 'Не вдалося увімкнути звук',
  shots: {
    creek: 'Ґанок будинку', landing: 'Сходовий майданчик', room: 'Вітальня', team: 'Команда біля будинку',
    lodgefront: 'Лісовий пансіонат', radio: 'Кімната радіоприймачів', nursery: 'Дитяча кімната',
    watcher: 'Постать за вікном', stationfront: 'Радіостанція WBRP', mixing: 'Апаратна', records: 'Архів',
    mic: 'Студія звукозапису', detector: 'Відповідь по радіо', haunting: 'Зустріч із привидом',
    seal: 'Коло вигнання', rainwindow: 'Гість за склом'
  }
};
const texts = all('[data-t]');
const labels = all('[data-label]');
texts.forEach(el => uk[el.dataset.t] = el.textContent);
labels.forEach(el => uk[el.dataset.label] = el.getAttribute('aria-label'));
const languages = { uk, ...translations };
const locale = $('.locale');
const burger = $('.burger');
const menu = $('#options');
let t = uk;

function toggleMenu(open) {
  document.body.classList.toggle('open-nav', open);
  burger.setAttribute('aria-expanded', open);
}
function toggleLocales(open) {
  menu.hidden = !open;
  locale.setAttribute('aria-expanded', open);
}
burger.onclick = () => toggleMenu(burger.getAttribute('aria-expanded') !== 'true');
locale.onclick = () => toggleLocales(menu.hidden);
document.addEventListener('click', e => {
  if (!e.target.closest('.languages')) toggleLocales(false);
  if (!e.target.closest('.burger')) toggleMenu(false);
});
document.addEventListener('keydown', e => {
  if (e.key !== 'Escape') return;
  if (!menu.hidden) { toggleLocales(false); locale.focus() }
  if (document.body.classList.contains('open-nav')) { toggleMenu(false); burger.focus() }
});
const navLinks = all('nav a');
const sections = navLinks.map(a => $(a.hash));
function onScroll() {
  document.body.classList.toggle('scrolled', scrollY > 35);
  let active = -1;
  sections.forEach((el,i) => { if (el.getBoundingClientRect().top <= innerHeight * .36) active = i });
  if (scrollY + innerHeight >= document.documentElement.scrollHeight - 3) active = sections.length - 1;
  navLinks.forEach((a,i) => {
    if (i === active) a.setAttribute('aria-current', 'location');
    else a.removeAttribute('aria-current');
  });
}
addEventListener('scroll',onScroll,{passive:true});
onScroll();
if ('IntersectionObserver' in window && !motion.matches) {
  const enter = new IntersectionObserver(entries => {
    for (const entry of entries) if (entry.isIntersecting) {
      entry.target.classList.remove('wait');
      enter.unobserve(entry.target);
    }
  }, {rootMargin:'0px 0px 25px'});
  all('.reveal').forEach(el => { el.classList.add('wait'); enter.observe(el) });
}

const ambience = $('#ambience');
const tune = $('#tune');
const sound = $('.sound');
const cinema = $('.cinema');
const video = $('video', cinema);
const viewer = $('.viewer');
let audible = false;
ambience.volume = .22;
tune.volume = .2;
video.volume = .45;
function showSound() {
  sound.setAttribute('aria-pressed', audible);
  $('.sound-state').textContent = audible ? t.on : t.off;
  sound.title = audible ? t.on : t.off;
}
function syncAudio() {
  showSound();
  if (!audible || document.hidden || cinema.open) {
    ambience.pause();
    tune.pause();
    return;
  }
  ambience.play().catch(error => {
    if (error.name === 'AbortError') return;
    audible = false;
    showSound();
    $('.sound-state').textContent = t.playError;
  });
}
sound.onclick = () => { audible = !audible; syncAudio() };
document.addEventListener('visibilitychange', () => {
  if (document.hidden) video.pause();
  syncAudio();
});
function crackle() {
  if (audible && !cinema.open) {
    tune.currentTime = 0;
    tune.play().catch(() => {});
  }
}

function arrows(container, move) {
  $('.prev',container).onclick = () => move(-1);
  $('.next',container).onclick = () => move(1);
}
function swipe(surface, move) {
  let start;
  surface.addEventListener('touchstart', e => { start = e.touches.length === 1 ? e.touches[0] : null },{passive:true});
  surface.addEventListener('touchend', e => {
    if (!start) return;
    const dx = start.clientX - e.changedTouches[0].clientX;
    const dy = start.clientY - e.changedTouches[0].clientY;
    if (Math.abs(dx) > Math.max(45,Math.abs(dy)*1.5)) move(Math.sign(dx));
    start = null;
  },{passive:true});
}
const frames = all('.scene img');
const dial = $('.dial input');
let station = 0;
function changeStation(next) {
  station = wrap(next, locations);
  const channel = locations[station];
  frames.forEach((img,index) => img.classList.toggle('active', index === station));
  $('.station-name').textContent = channel.name;
  $('.mhz').textContent = channel.frequency + ' MHz';
  dial.value = station;
  dial.setAttribute('aria-valuetext', channel.name + ', ' + channel.frequency + ' MHz');
  $('.dial').style.setProperty('--station', station);
  crackle();
}
dial.oninput = () => changeStation(Number(dial.value));
arrows($('.station'), delta => changeStation(station+delta));
swipe($('.hero-body'), delta => changeStation(station+delta));
swipe($('.scene'), delta => changeStation(station+delta));

// The location viewer and the gallery use the original in-game stills, not the masthead art.
const gallery = ['team','mixing','watcher','haunting'];
const stages = ['detector','team','seal'];
let at = 0, stage = 0, viewerShots = [], slide = 0;
const photo = id => './' + id + '.webp';
function setPicture(image, id) {
  image.alt = t.shots[id];
  if (image.getAttribute('src') === photo(id)) return;
  image.src = photo(id);
  image.classList.remove('flicker');
  requestAnimationFrame(() => image.classList.add('flicker'));
}
const thumbs = gallery.map((id, i) => {
  const button = document.createElement('button');
  const img = new Image();
  img.loading = 'lazy';
  img.src = photo(id);
  button.append(img);
  button.onclick = () => showStill(i);
  $('.thumbnails').append(button);
  return button;
});
function showStill(next) {
  at = wrap(next,gallery);
  setPicture($('.still img'),gallery[at]);
  $('.caption').textContent = t.shots[gallery[at]];
  $('#gallery .count').textContent = pad(at+1) + ' / ' + pad(gallery.length);
  thumbs.forEach((button,i) => {
    button.setAttribute('aria-pressed',i === at);
    button.setAttribute('aria-label',t.shots[gallery[i]]);
  });
}
function showStage(next) {
  stage = next;
  setPicture($('.monitor img'),stages[stage]);
  $('.tape').textContent = 'REC  ' + pad(stage+1);
}
all('.mechanics details').forEach((el,index,list) => {
  el.addEventListener('toggle', () => {
    if (!el.open) return;
    list.forEach(other => { if (other !== el) other.open = false });
    showStage(index);
  });
});
function showSlide(index) {
  slide = wrap(index,viewerShots);
  setPicture($('img', viewer),viewerShots[slide]);
  $('.viewer-caption').textContent = t.shots[viewerShots[slide]];
  $('.count',viewer).textContent = pad(slide+1) + ' / ' + pad(viewerShots.length);
}
function openDialog(title, list, first = 0) {
  $('.viewer-title').textContent = title;
  cinema.setAttribute('aria-label',title);
  viewer.hidden = !list;
  video.hidden = !!list;
  if (list) { viewerShots = list; showSlide(first) }
  cinema.showModal();
  syncAudio();
  if (!list) {
    video.muted = !audible;
    video.play().catch(() => { /* Native controls allow manual playback. */ });
  }
}
$('.trailer').onclick = () => openDialog('Midnight Frequency  /  ' + t.trailer + '  ·  01:12');
$('.exit').onclick = () => cinema.close();
cinema.onclick = e => { if (e.target === cinema) cinema.close() };
cinema.onclose = () => {
  video.pause();
  if (!video.hidden) video.currentTime = 0;
  syncAudio();
};
cinema.addEventListener('keydown', e => {
  if (viewer.hidden) return;
  if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
    e.preventDefault();
    showSlide(slide + (e.key === 'ArrowLeft' ? -1 : 1));
  }
});
$('.monitor .expand').onclick = () => openDialog(t.about,stages,stage);
all('.map').forEach((el,i) => el.onclick = () => openDialog(locations[i].name,locations[i].shots));
$('.still').onclick = () => openDialog(t.screens,gallery,at);
arrows($('#gallery'),delta => showStill(at+delta));
arrows(viewer,delta => showSlide(slide+delta));
swipe($('.still'),delta => showStill(at+delta));
swipe($('img', viewer),delta => showSlide(slide+delta));

function useLanguage(lang) {
  if (!Object.hasOwn(languages,lang)) lang = 'uk';
  t = languages[lang];
  document.documentElement.lang = lang;
  document.title = t.pageTitle;
  $('.locale span').textContent = lang === 'uk' ? 'UA' : lang.toUpperCase();
  texts.forEach(el => el.textContent = t[el.dataset.t]);
  labels.forEach(el => el.setAttribute('aria-label',t[el.dataset.label]));
  all('[data-lang]').forEach(button => button.setAttribute('aria-pressed',button.dataset.lang === lang));
  showSound();
  showStill(at);
  showStage(stage);
}
let saved;
try { saved = localStorage.getItem('mf-lang') } catch {}
useLanguage(saved);
all('[data-lang]').forEach(button => {
  button.onclick = () => {
    const lang = button.dataset.lang;
    useLanguage(lang);
    toggleLocales(false);
    locale.focus();
    try { localStorage.setItem('mf-lang',lang) } catch {}
  };
});

// A light foreground shower. Stop the canvas when the hero is not on screen.
const rain = $('#rain');
const ctx = rain.getContext('2d');
let drops = [], last = 0, loop = 0, inView = true;
function resize() {
  rain.width = rain.clientWidth;
  rain.height = rain.clientHeight;
  drops = Array.from({length:Math.min(220,Math.ceil(rain.width/8))}, () => ({
    x:Math.random()*rain.width, y:Math.random()*rain.height,
    speed: 360 + Math.random()*360, length: 7 + Math.random()*14,
    opacity: .04 + Math.random()*.15
  }));
}
function shower(now) {
  loop = requestAnimationFrame(shower);
  const elapsed = Math.min((now-last)/1000,.05);
  if (elapsed < .031) return;
  last = now;
  const {width,height} = rain;
  ctx.clearRect(0,0,width,height);
  ctx.lineWidth = .85;
  ctx.strokeStyle = '#ccece8';
  for (const d of drops) {
    d.y += elapsed*d.speed;
    d.x -= elapsed*d.speed*.12;
    if (d.y > height || d.x < 0) { d.y = -24; d.x = Math.random()*(width+height*.12) }
    ctx.globalAlpha = d.opacity;
    ctx.beginPath();
    ctx.moveTo(d.x,d.y);
    ctx.lineTo(d.x-d.length*.12,d.y+d.length);
    ctx.stroke();
  }
}
function weather() {
  cancelAnimationFrame(loop);
  if (!motion.matches && !document.hidden && inView) loop = requestAnimationFrame(shower);
  else ctx.clearRect(0,0,rain.width,rain.height);
}
if (ctx) {
  resize();
  addEventListener('resize',resize);
  motion.addEventListener('change',weather);
  document.addEventListener('visibilitychange',weather);
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => { inView = entry.isIntersecting; weather() }).observe(rain);
  }
  weather();
}
