// Ivoire — meniu, file de prețuri, galerie, programare
(() => {
  const root = document.documentElement;
  root.classList.add('js');
  if (location.search.includes('preview')) root.classList.add('preview');

  const btn = document.querySelector('.menu-btn');
  const overlay = document.getElementById('overlay');
  const setMenu = open => {
    overlay.classList.toggle('open', open);
    btn.setAttribute('aria-expanded', open);
    btn.textContent = open ? 'Închide' : 'Meniu';
    document.body.style.overflow = open ? 'hidden' : '';
  };
  btn.addEventListener('click', () => setMenu(!overlay.classList.contains('open')));
  overlay.addEventListener('click', e => { if (e.target.closest('a')) setMenu(false); });
  addEventListener('keydown', e => { if (e.key === 'Escape') setMenu(false); });
  // butonul de meniu rămâne deasupra suprapunerii
  document.querySelector('.top').style.zIndex = 20;

  const tabs = [...document.querySelectorAll('[role=tab]')];
  const select = tab => tabs.forEach(t => {
    const on = t === tab;
    t.setAttribute('aria-selected', on);
    t.tabIndex = on ? 0 : -1;
    document.getElementById(t.getAttribute('aria-controls')).hidden = !on;
  });
  tabs.forEach((tab, i) => {
    tab.addEventListener('click', () => select(tab));
    tab.addEventListener('keydown', e => {
      const step = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
      if (!step) return;
      e.preventDefault();
      const next = tabs[(i + step + tabs.length) % tabs.length];
      select(next); next.focus();
    });
  });

  const box = document.getElementById('lightbox');
  const large = box.querySelector('img');
  document.querySelectorAll('.shot').forEach(shot => shot.addEventListener('click', () => {
    large.src = shot.dataset.full;
    large.alt = shot.querySelector('img').alt;
    box.showModal();
  }));
  box.addEventListener('click', e => { if (e.target !== large) box.close(); });

  const form = document.getElementById('book');
  const msg = form.querySelector('.msg');
  const now = new Date();
  form.date.min = new Date(now - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
  form.addEventListener('submit', e => {
    e.preventDefault();
    const d = new FormData(form);
    let error = '';
    if (!d.get('service')) error = 'Alege un serviciu.';
    else if (!d.get('date') || d.get('date') < form.date.min) error = 'Alege o dată de azi înainte.';
    else if (new Date(d.get('date') + 'T12:00').getDay() === 0) error = 'Duminica salonul este închis.';
    else if (!d.get('time')) error = 'Alege o oră.';
    else if (d.get('name').trim().length < 2) error = 'Scrie numele tău.';
    else if (d.get('phone').replace(/\D/g, '').length < 8) error = 'Scrie un număr de telefon valid.';
    msg.textContent = error || 'Datele sunt complete. Acesta este un demo, deci nicio programare nu a fost trimisă.';
  });

  const items = document.querySelectorAll('.fade');
  if (root.classList.contains('preview') || !('IntersectionObserver' in window)) items.forEach(el => el.classList.add('in'));
  else {
    const io = new IntersectionObserver(list => list.forEach(x => {
      if (x.isIntersecting) { x.target.classList.add('in'); io.unobserve(x.target); }
    }), { threshold: .08 });
    items.forEach(el => io.observe(el));
  }
})();
