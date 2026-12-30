{
  for (const box of document.querySelectorAll('.ba')) {
    const range = box.querySelector('input');
    const set = () => box.style.setProperty('--p', range.value + '%');
    range.addEventListener('input', set);
    set();
  }

  // On phones the sections open from the menu button.
  const menu = document.getElementById('menu');
  const toggle = open => menu.setAttribute('aria-expanded', String(open));
  menu.addEventListener('click', () => toggle(menu.getAttribute('aria-expanded') !== 'true'));
  document.getElementById('sections').addEventListener('click', e => { if (e.target.closest('a')) toggle(false); });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && menu.getAttribute('aria-expanded') === 'true') { toggle(false); menu.focus(); }
  });

  // The video starts once by itself when it is on screen, and pauses when it is not.
  // It does not start again after ending or after the visitor pauses it.
  const film = document.getElementById('film');
  let start = !matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (film) new IntersectionObserver(([e]) => {
    if (e.isIntersecting && start) { start = false; film.play().catch(() => {}); }
    else if (!e.isIntersecting && !film.paused) { start = true; film.pause(); }
  }, { threshold: 0.4 }).observe(film);

  // English is the page's own text. Spanish lives in the data-es* attributes.
  const parts = [
    ['data-es', el => el.textContent, (el, v) => { el.textContent = v; }],
    ['data-es-alt', el => el.alt, (el, v) => { el.alt = v; }],
    ['data-es-aria', el => el.getAttribute('aria-label'), (el, v) => el.setAttribute('aria-label', v)],
    ['data-es-href', el => el.getAttribute('href'), (el, v) => el.setAttribute('href', v)]
  ];
  const texts = parts.flatMap(([attr, read, write]) =>
    [...document.querySelectorAll('[' + attr + ']')].map(el => ({ el, write, en: read(el), es: el.getAttribute(attr) })));
  const buttons = document.querySelectorAll('[data-lang]');
  const show = lang => {
    for (const t of texts) t.write(t.el, t[lang]);
    document.documentElement.lang = lang;
    for (const b of buttons) b.setAttribute('aria-pressed', String(b.dataset.lang === lang));
  };
  for (const b of buttons) b.addEventListener('click', () => {
    show(b.dataset.lang);
    try { localStorage.setItem('lang', b.dataset.lang); } catch {}
  });
  // A link ending in #es or #en opens that language; otherwise the last choice, or English.
  let saved = null;
  try { saved = localStorage.getItem('lang'); } catch {}
  const asked = location.hash.slice(1);
  show(['es', 'en'].includes(asked) ? asked : saved === 'es' ? 'es' : 'en');
  // Keep a language that came in the link when moving to the other page.
  if (['es', 'en'].includes(asked)) try { localStorage.setItem('lang', asked); } catch {}

  // Light or dark follows the visitor's device until they pick one here.
  const root = document.documentElement;
  const device = matchMedia('(prefers-color-scheme: dark)');
  const modes = document.querySelectorAll('[data-mode]');
  const mark = () => {
    const mode = root.dataset.theme || (device.matches ? 'dark' : 'light');
    for (const b of modes) b.setAttribute('aria-pressed', String(b.dataset.mode === mode));
  };
  for (const b of modes) b.addEventListener('click', () => {
    root.dataset.theme = b.dataset.mode;
    try { localStorage.setItem('mode', b.dataset.mode); } catch {}
    mark();
  });
  device.addEventListener('change', mark);
  mark();
  // Phones show only the other option of each pair, so focus moves to it.
  for (const b of document.querySelectorAll('.lang button')) b.addEventListener('click', () => {
    if (!b.offsetParent) b.parentElement.querySelector('[aria-pressed=false]').focus();
  });

  // The contact form sends without leaving the page. If it fails, the text stays and the email is offered.
  const ask = document.getElementById('ask');
  const say = document.getElementById('say');
  const said = {
    wait: { en: 'Sending…', es: 'Enviando…' },
    done: { en: 'Message sent. Thank you, I will reply by email.', es: 'Mensaje enviado. Gracias, te responderé por correo.' },
    fail: { en: 'The message could not be sent. Please write to me at gonzaloortizmingorance@gmail.com', es: 'No se ha podido enviar. Escríbeme a gonzaloortizmingorance@gmail.com' }
  };
  const tell = key => { say.textContent = said[key][root.lang === 'es' ? 'es' : 'en']; };
  ask.addEventListener('submit', async e => {
    e.preventDefault();
    const send = ask.querySelector('button');
    send.disabled = true;
    tell('wait');
    try {
      const r = await fetch(ask.action, { method: 'POST', body: new FormData(ask), headers: { Accept: 'application/json' } });
      if (!r.ok) throw new Error(r.status);
      ask.reset();
      tell('done');
    } catch { tell('fail'); }
    send.disabled = false;
  });
}
