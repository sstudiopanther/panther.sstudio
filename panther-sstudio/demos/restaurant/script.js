// Codru & Sare — categorii de meniu, program, rezervare
(function () {
  if (location.search.indexOf('preview') > -1) document.documentElement.className = 'preview';

  var cats = document.querySelectorAll('[data-cat]');
  cats.forEach(function (button) {
    button.addEventListener('click', function () {
      cats.forEach(function (b) { b.setAttribute('aria-pressed', b === button); });
      document.querySelectorAll('[data-panel]').forEach(function (panel) {
        panel.hidden = panel.dataset.panel !== button.dataset.cat;
      });
    });
  });

  // Program: ziua curentă și starea deschis/închis, după ora Chișinăului
  var parts = {};
  new Intl.DateTimeFormat('en-US', { timeZone: 'Europe/Chisinau', weekday: 'short', hour: 'numeric', hourCycle: 'h23' })
    .formatToParts(new Date()).forEach(function (p) { parts[p.type] = p.value; });
  var day = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(parts.weekday);
  var hours = day === 0 ? [12, 22] : day >= 5 ? [11, 24] : [11, 22];
  document.querySelectorAll('[data-days]').forEach(function (row) {
    if (row.dataset.days.split(' ').indexOf(String(day)) > -1) row.className = 'today';
  });
  var open = Number(parts.hour) >= hours[0] && Number(parts.hour) < hours[1];
  document.getElementById('state').textContent = open ? 'Acum suntem deschiși.' : 'Acum suntem închiși.';

  var form = document.getElementById('res');
  var output = form.querySelector('output');
  var message = form.querySelector('.msg');
  var date = form.querySelector('[name=date]');
  var today = new Date();
  date.min = new Date(today - today.getTimezoneOffset() * 60000).toISOString().slice(0, 10);

  form.querySelectorAll('[data-step]').forEach(function (b) {
    b.addEventListener('click', function () {
      output.value = Math.min(12, Math.max(1, Number(output.value) + Number(b.dataset.step)));
    });
  });

  form.addEventListener('submit', function (event) {
    event.preventDefault();
    var v = function (n) { return form.querySelector('[name=' + n + ']').value.trim(); };
    var error = '';
    if (!v('date') || v('date') < date.min) error = 'Alege o dată de azi înainte.';
    else {
      var d = new Date(v('date') + 'T12:00').getDay();
      var first = d === 0 ? '12:00' : '11:00';
      var last = d === 5 || d === 6 ? '23:00' : '21:00';
      if (!v('time') || v('time') < first || v('time') > last) error = 'Pentru ziua aleasă, rezervările sunt între ' + first + ' și ' + last + '.';
      else if (v('name').length < 2) error = 'Scrie numele pentru rezervare.';
      else if (v('phone').replace(/\D/g, '').length < 8) error = 'Scrie un număr de telefon valid.';
    }
    message.textContent = error || 'Totul e completat pentru ' + output.value + ' persoane. Fiind un demo, rezervarea nu a fost trimisă.';
  });

  // Marchează în navigare secțiunea vizibilă
  if ('IntersectionObserver' in window) {
    var links = document.querySelectorAll('.rail nav a');
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        links.forEach(function (a) {
          if (a.hash === '#' + entry.target.id) a.classList.toggle('on', entry.isIntersecting);
        });
      });
    }, { rootMargin: '-45% 0px -45% 0px' });
    links.forEach(function (a) { observer.observe(document.querySelector(a.hash)); });
  }
})();
