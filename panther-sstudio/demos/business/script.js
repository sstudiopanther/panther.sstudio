// Meridian — meniu, contoare, testimoniale, formular
document.addEventListener('DOMContentLoaded', () => {
  const preview = location.search.includes('preview');
  const menu = document.querySelector('.menu');
  const links = document.getElementById('links');
  const setMenu = open => {
    links.classList.toggle('open', open);
    menu.setAttribute('aria-expanded', open);
  };
  menu.addEventListener('click', () => setMenu(!links.classList.contains('open')));
  links.addEventListener('click', e => { if (e.target.closest('a')) setMenu(false); });
  addEventListener('keydown', e => { if (e.key === 'Escape') setMenu(false); });

  // Contoare animate la prima apariție
  const still = preview || matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!still && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver(entries => entries.forEach(({ target, isIntersecting }) => {
      if (!isIntersecting) return;
      io.unobserve(target);
      const goal = Number(target.dataset.count);
      const start = performance.now();
      const tick = now => {
        const t = Math.max(0, Math.min((now - start) / 1200, 1));
        target.textContent = Math.round(goal * (1 - (1 - t) ** 3));
        if (t < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    }), { threshold: .5 });
    document.querySelectorAll('[data-count]').forEach(el => io.observe(el));
  }

  // Testimoniale
  const slides = [...document.querySelectorAll('.quote-box figure')];
  let current = 0;
  document.querySelectorAll('[data-dir]').forEach(button => button.addEventListener('click', () => {
    current = (current + Number(button.dataset.dir) + slides.length) % slides.length;
    slides.forEach((s, i) => { s.hidden = i !== current; });
    document.getElementById('count').textContent = `${current + 1} / ${slides.length}`;
  }));

  // Formular
  const form = document.getElementById('lead');
  const ok = form.querySelector('.ok');
  const messages = { name: 'Scrie numele complet.', email: 'Introdu un e-mail valid.', message: 'Scrie cel puțin 10 caractere.' };
  const check = field => {
    const good = field.checkValidity() && field.value.trim().length >= (field.minLength > 0 ? field.minLength : 1);
    field.nextElementSibling.textContent = good ? '' : messages[field.name];
    field.setAttribute('aria-invalid', !good);
    return good;
  };
  form.addEventListener('input', e => { ok.textContent = ''; if (e.target.getAttribute('aria-invalid') === 'true') check(e.target); });
  form.addEventListener('submit', e => {
    e.preventDefault();
    const bad = [...form.querySelectorAll('input, textarea')].filter(f => !check(f));
    if (bad.length) return bad[0].focus();
    ok.textContent = 'Formular completat corect. Acesta este un demo, deci mesajul nu a fost trimis.';
  });
});
