'use strict';
// The gallery uses the app’s own demo screenshots. No auto-advance.
const find = selector => document.querySelector(selector);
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
const zh = document.documentElement.lang === 'zh-Hans';
const kb = n => (n / 1000).toFixed(1) + ' kB';
const canvas = document.createElement('canvas');
let ticket = 0;
let pictureURL;
function updateSplit() {
  find('.picture').style.setProperty('--pos', slider.value + '%');
  slider.setAttribute('aria-valuetext', (zh ? '原图 ' : 'Original ') + slider.value + '%');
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
      change.textContent = (diff > 0 ? '+' : '') + Math.round(diff) + '%';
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
