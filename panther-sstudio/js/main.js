/* PANTHER.SSTUDIO — interacțiuni. Configurarea se află în config.js. */
(() => {
  'use strict';
  const $ = (s, root = document) => root.querySelector(s);
  const $$ = (s, root = document) => [...root.querySelectorAll(s)];
  const config = window.SITE_CONFIG || { social: {} };
  const root = document.documentElement;

  /** Acceptă doar adrese https reale; placeholderele sunt ignorate. */
  const isUrl = value => /^https:\/\/\S+\.\S+/.test(value || '');

  /* Notificare scurtă */
  let toastTimer;
  function toast(text) {
    const el = $('#toast');
    el.textContent = text;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), 3200);
  }

  if (config.logoIncludesName) root.classList.add('logo-has-name');
  $('#year').textContent = new Date().getFullYear();
  $('#lang').addEventListener('click', () => toast('Site-ul este disponibil momentan în limba română.'));

  /* Linkuri sociale */
  $$('[data-social]').forEach(link => {
    const url = (config.social || {})[link.dataset.social];
    if (isUrl(url)) {
      Object.assign(link, { href: url, target: '_blank', rel: 'noopener noreferrer' });
    } else {
      link.addEventListener('click', event => {
        event.preventDefault();
        toast(`Linkul de ${link.textContent.trim()} va fi adăugat în curând.`);
      });
    }
  });

  /* Previzualizările din portofoliu se scalează la lățimea cardului */
  const fit = box => box.style.setProperty('--scale', box.clientWidth / 1280);
  $$('.work-media').forEach(box => {
    fit(box);
    if ('ResizeObserver' in window) new ResizeObserver(() => fit(box)).observe(box);
  });

  /* Meniu mobil */
  const burger = $('#burger');
  const behindMenu = [$('#main'), $('.footer')];
  function setMenu(open) {
    root.classList.toggle('menu-open', open);
    burger.setAttribute('aria-expanded', String(open));
    burger.setAttribute('aria-label', open ? 'Închide meniul' : 'Deschide meniul');
    behindMenu.forEach(el => { el.inert = open; });
  }
  burger.addEventListener('click', () => setMenu(burger.getAttribute('aria-expanded') !== 'true'));
  // Închide meniul înainte ca browserul să deruleze la secțiune.
  $$('.header a').forEach(a => a.addEventListener('click', () => setMenu(false)));
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && root.classList.contains('menu-open')) { setMenu(false); burger.focus(); }
  });
  matchMedia('(min-width: 901px)').addEventListener('change', e => { if (e.matches) setMenu(false); });

  /* Header la derulare și link activ */
  const header = $('#header');
  const navLinks = $$('.nav a');
  const sections = navLinks.map(a => $(a.getAttribute('href')));
  function onScroll() {
    header.classList.toggle('scrolled', scrollY > 10);
    const line = innerHeight * 0.4;
    let current = 0;
    sections.forEach((s, i) => { if (s.getBoundingClientRect().top <= line) current = i; });
    if (innerHeight + scrollY >= root.scrollHeight - 4) current = sections.length - 1;
    // „Despre” nu are link în meniu, deci nu marcăm „Prețuri” cât timp ea e vizibilă.
    const about = $('#despre').getBoundingClientRect();
    const inAbout = about.top <= line && about.bottom > line;
    navLinks.forEach((a, i) => {
      const active = i === current && !inAbout;
      a.classList.toggle('active', active);
      if (active) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
    });
  }
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* Apariție la intrarea în ecran */
  const reveals = $$('.reveal');
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('visible');
      observer.unobserve(entry.target);
    }), { threshold: 0.1 });
    reveals.forEach(el => observer.observe(el));
  } else {
    reveals.forEach(el => el.classList.add('visible'));
  }

  /* Butoanele din servicii și prețuri preselectează tipul proiectului */
  $$('[data-project]').forEach(el => el.addEventListener('click', () => {
    $('#project').value = el.dataset.project;
    showError($('#project'), '');
  }));

  /* Formular de contact */
  const form = $('#contact-form');
  const fields = $$('input, select, textarea', form);
  const submit = $('[type="submit"]', form);
  const status = $('#form-status');
  let summary = '';

  const rules = {
    name: v => v.length < 2 ? 'Scrie numele tău (minimum 2 caractere).' : '',
    business: () => '',
    email: v => !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v) ? 'Introdu o adresă de e-mail validă.' : '',
    phone: v => (!/^\+?[\d\s().-]+$/.test(v) || v.replace(/\D/g, '').length < 8) ? 'Introdu un număr de telefon valid (minimum 8 cifre).' : '',
    project: v => !v ? 'Alege tipul proiectului.' : '',
    message: v => v.length < 10 ? 'Descrie pe scurt proiectul (minimum 10 caractere).' : ''
  };

  function showError(field, text) {
    $(`#${field.id}-error`).textContent = text;
    field.setAttribute('aria-invalid', String(Boolean(text)));
  }
  function validate(field) {
    const text = rules[field.name](field.value.trim());
    showError(field, text);
    return !text;
  }
  fields.forEach(field => field.addEventListener('input', () => {
    if (field.getAttribute('aria-invalid') === 'true') validate(field);
    status.hidden = true;
  }));

  function showStatus(text, withFallback) {
    $('#status-text').textContent = text;
    $('#status-actions').hidden = !withFallback;
    const mail = $('#mailto');
    mail.hidden = !config.email;
    if (config.email) mail.href = `mailto:${config.email}?subject=${encodeURIComponent('Solicitare de ofertă')}&body=${encodeURIComponent(summary)}`;
    status.hidden = false;
    status.focus();
  }

  form.addEventListener('submit', async event => {
    event.preventDefault();
    status.hidden = true;
    const invalid = fields.filter(field => !validate(field));
    if (invalid.length) { invalid[0].focus(); return; }

    summary = fields
      .filter(f => f.value.trim())
      .map(f => `${f.labels[0].firstChild.textContent.trim()}: ${f.value.trim()}`)
      .join('\n');

    if (!isUrl(config.formEndpoint)) {
      showStatus('Datele sunt completate corect, dar mesajul NU a fost trimis: trimiterea online nu este încă activă. Copiază mesajul și trimite-ni-l direct pe Instagram, Telegram sau WhatsApp.', true);
      return;
    }

    submit.disabled = true;
    submit.textContent = 'Se trimite…';
    try {
      const response = await fetch(config.formEndpoint, { method: 'POST', body: new FormData(form), headers: { Accept: 'application/json' } });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      form.reset();
      fields.forEach(f => f.removeAttribute('aria-invalid'));
      showStatus('Mulțumim! Solicitarea ta a fost trimisă.', false);
    } catch (error) {
      console.error(error);
      showStatus('Mesajul nu a putut fi trimis. Încearcă din nou sau copiază mesajul și trimite-ni-l direct.', true);
    } finally {
      submit.disabled = false;
      submit.textContent = 'Trimite solicitarea';
    }
  });

  $('#copy').addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(summary);
      toast('Mesajul a fost copiat.');
    } catch {
      toast('Copierea automată nu a reușit. Selectează textul din formular.');
    }
  });
})();
