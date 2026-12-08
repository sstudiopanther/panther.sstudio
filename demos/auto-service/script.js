// FORJA — meniu, calculator de manoperă, programare în 3 pași
const $ = s => document.querySelector(s);
if (location.search.includes('preview')) document.documentElement.classList.add('preview');

const toggle = $('.toggle'), menu = $('#menu');
const setMenu = open => { menu.classList.toggle('open', open); toggle.setAttribute('aria-expanded', open); };
toggle.onclick = () => setMenu(!menu.classList.contains('open'));
menu.onclick = e => { if (e.target.closest('a')) setMenu(false); };
document.onkeydown = e => { if (e.key === 'Escape') setMenu(false); };

const checks = [...document.querySelectorAll('.row input')];
const update = () => $('#total').value = checks.filter(c => c.checked).reduce((sum, c) => sum + +c.value, 0) + ' MDL';
checks.forEach(c => c.onchange = update);
update();

const form = $('#job'), msg = form.querySelector('.msg');
const sets = [...form.querySelectorAll('fieldset')];
const marks = [...form.querySelectorAll('.progress li')];
const back = $('#back'), next = $('#next');
let step = 0;

function show(i) {
  step = i;
  sets.forEach((s, n) => s.hidden = n !== i);
  marks.forEach((m, n) => m.classList.toggle('on', n <= i));
  back.hidden = i === 0;
  next.textContent = i === sets.length - 1 ? 'Verifică cererea' : 'Pasul următor';
  msg.textContent = '';
}

function valid(el) {
  const v = el.value.trim();
  if (el.name === 'year') return /^\d{4}$/.test(v) && v >= 1950 && v <= new Date().getFullYear();
  if (el.name === 'phone') return v.replace(/\D/g, '').length >= 8;
  return v.length >= +el.dataset.min;
}

form.onsubmit = e => {
  e.preventDefault();
  const bad = [...sets[step].querySelectorAll('input, textarea')].find(el => !valid(el));
  if (bad) { msg.textContent = bad.dataset.error; bad.focus(); return; }
  if (step < sets.length - 1) { show(step + 1); sets[step].querySelector('input, textarea').focus(); return; }
  msg.textContent = 'Cererea este completă. Acesta este un demo: nu a fost trimisă nicăieri.';
};
back.onclick = () => show(step - 1);

$('#use').onclick = () => {
  const chosen = checks.filter(c => c.checked).map(c => c.dataset.name);
  if (chosen.length) form.elements.issue.value = 'Lucrări dorite: ' + chosen.join(', ');
};
