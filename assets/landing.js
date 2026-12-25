'use strict';
// The gallery shows actual Velumin screens with licensed sample media. No auto-advance.
const find = selector => document.querySelector(selector);
const revealAnswer = () => {
  const target = document.getElementById(location.hash.slice(1));
  if (target?.matches('#faq details')) target.open = true;
};
window.addEventListener('hashchange', revealAnswer);
find('.highlights a[href="#original-quality"]')?.addEventListener('click', () => {
  find('#original-quality').open = true;
});
revealAnswer();
// All examples are readable as static HTML when scripting is disabled.
const tierSwitch = find('#tier-switch');
if (tierSwitch) {
  const examples = document.querySelectorAll('.plan-case');
  const chooseTier = () => {
    const selected = tierSwitch.querySelector('input:checked');
    if (!selected) return;
    for (const item of examples) item.hidden = item.dataset.tier !== selected.value;
  };
  tierSwitch.addEventListener('change', chooseTier);
  window.addEventListener('pageshow', chooseTier);
  chooseTier();
  tierSwitch.hidden = false;
}
const menu = find('.languages');
if (menu) {
  const dismiss = e => {
    if (menu.open && !menu.contains(e.target)) menu.open = false;
  };
  document.addEventListener('click', dismiss);
  document.addEventListener('focusin', dismiss);
  menu.addEventListener('keydown', e => {
    if (menu.open && e.key === 'Escape') {
      menu.open = false;
      menu.querySelector('summary').focus();
    }
  });
  window.addEventListener('pageshow', () => { menu.open = false; });
}
const slides = Array.from(document.querySelectorAll('.screen img'));
let current = 0;
for (const [id, delta] of [['previous', -1], ['next', 1]]) {
  const button = find('#' + id);
  button.hidden = false;
  button.addEventListener('click', () => {
    current = (current + delta + slides.length) % slides.length;
    slides.forEach((slide, i) => { slide.hidden = i !== current; });
    find('#caption').textContent = slides[current].dataset.caption;
  });
}

const source = find('#source');
const after = find('#compressed');
const slider = find('#comparison input');
const original = Number(source.dataset.bytes);
const buttons = Array.from(document.querySelectorAll('[data-quality]'));
const locale = document.documentElement.lang;
const sizeLabel = new Intl.NumberFormat(locale, {
  style: 'unit', unit: 'kilobyte', minimumFractionDigits: 1, maximumFractionDigits: 1
});
const percent = new Intl.NumberFormat(locale, {style: 'percent'});
const kb = n => sizeLabel.format(n / 1000);
const canvas = document.createElement('canvas');
let ticket = 0;
let pictureURL;
function updateSplit() {
  find('.picture').style.setProperty('--pos', slider.value + '%');
  slider.setAttribute('aria-valuetext', find('.tag.left').textContent + ' ' + percent.format(Number(slider.value) / 100));
}
slider.addEventListener('input', updateSplit);
updateSplit();
function encode(button) {
  const request = ++ticket;
  canvas.toBlob(blob => {
    if (request !== ticket || !blob || blob.type !== 'image/jpeg') return;
    const newURL = URL.createObjectURL(blob);
    const preview = new Image();
    preview.onload = () => {
      if (request !== ticket) {
        URL.revokeObjectURL(newURL);
        return;
      }
      after.src = newURL;
      if (pictureURL) URL.revokeObjectURL(pictureURL);
      pictureURL = newURL;
      const diff = (blob.size - original) * 100 / original;
      const change = document.createElement('strong');
      change.textContent = (diff > 0 ? '+' : '') + percent.format(diff / 100);
      find('output').replaceChildren(kb(original) + ' → ' + kb(blob.size), change);
      buttons.forEach(b => b.setAttribute('aria-pressed', String(b === button)));
      find('#comparison').hidden = false;
      find('.readout').hidden = false;
      find('#fallback').hidden = true;
    };
    preview.onerror = () => URL.revokeObjectURL(newURL);
    preview.src = newURL;
  }, 'image/jpeg', Number(button.dataset.quality));
}
function prepare() {
  if (!source.naturalWidth || !canvas.toBlob) return;
  canvas.width = source.naturalWidth;
  canvas.height = source.naturalHeight;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.drawImage(source, 0, 0);
  for (const button of buttons) button.addEventListener('click', () => encode(button));
  encode(find('[aria-pressed="true"]'));
}
function start() {
  if (source.complete) prepare();
  else source.addEventListener('load', prepare, {once: true});
}
if ('IntersectionObserver' in window) {
  const observer = new IntersectionObserver(entries => {
    if (!entries.some(e => e.isIntersecting)) return;
    observer.disconnect();
    start();
  }, {rootMargin: '450px'});
  observer.observe(source);
} else {
  start();
}

// The linked file also works without JavaScript. Only a viewer gesture starts the stream.
const film = find('dialog.film');
const filmLink = find('a.play-film');
if (film && filmLink && typeof film.showModal === 'function') {
  const video = film.querySelector('video');
  filmLink.addEventListener('click', event => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    film.showModal();
    video.src = filmLink.href;
    video.play().catch(() => { /* Native controls remain available. */ });
  });
  film.querySelector('button').addEventListener('click', () => film.close());
  film.addEventListener('click', event => { if (event.target === film) film.close(); });
  film.addEventListener('close', () => {
    video.pause();
    video.removeAttribute('src');
    video.load();
    filmLink.focus({preventScroll:true});
  });
}
