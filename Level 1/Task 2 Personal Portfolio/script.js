(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(pointer: fine)').matches;
  const $ = (s, c = document) => [...c.querySelectorAll(s)];
  const nav = document.querySelector('.nav');
  const bar = document.querySelector('.progress');

  /* 1. Split hero name into letters for the entrance animation */
  $('[data-split]').forEach((el, n) => {
    const text = el.textContent, offset = n * 6;
    el.textContent = '';
    [...text].forEach((ch, i) => {
      const s = document.createElement('span');
      s.className = 'ch'; s.textContent = ch; s.style.setProperty('--i', i + offset);
      el.appendChild(s);
    });
  });

  /* 2. Scroll progress bar + sticky nav background */
  const onScroll = () => {
    const h = document.documentElement, max = h.scrollHeight - h.clientHeight;
    bar.style.transform = `scaleX(${max > 0 ? h.scrollTop / max : 0})`;
    nav.classList.toggle('scrolled', h.scrollTop > 20);
  };
  addEventListener('scroll', onScroll, { passive: true }); onScroll();

  /* 3. Reveal elements as they enter the viewport */
  const revealIO = new IntersectionObserver((entries) => {
    entries.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); revealIO.unobserve(e.target); } });
  }, { threshold: 0.15, rootMargin: '0px 0px -40px 0px' });
  $('[data-reveal]').forEach(el => {
    el.style.setProperty('--d', (el.dataset.delay || 0) + 'ms');
    revealIO.observe(el);
  });

  /* 4. Count-up numbers */
  const countIO = new IntersectionObserver((entries) => {
    entries.forEach(e => {
      if (!e.isIntersecting) return;
      const el = e.target, to = +el.dataset.to, suf = el.dataset.suffix || '', t0 = performance.now();
      const tick = (t) => {
        const p = reduce ? 1 : Math.min((t - t0) / 1400, 1);
        el.textContent = Math.round(to * (1 - Math.pow(1 - p, 3))) + suf;
        if (p < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick); countIO.unobserve(el);
    });
  }, { threshold: 0.6 });
  $('.count').forEach(el => countIO.observe(el));

  /* 5. Typewriter for the role line */
  const typed = document.querySelector('.typed');
  const roles = ['Full-Stack Web Developer', 'React.js Developer', 'Open Source Contributor', 'Hackathon Builder'];
  if (typed && !reduce) {
    let r = 0, c = 0, del = false;
    const step = () => {
      const word = roles[r];
      typed.textContent = word.slice(0, c);
      if (!del && c === word.length) { del = true; return setTimeout(step, 1600); }
      if (del && c === 0) { del = false; r = (r + 1) % roles.length; return setTimeout(step, 400); }
      c += del ? -1 : 1;
      setTimeout(step, del ? 35 : 75);
    };
    typed.textContent = ''; setTimeout(step, 1200);
  }

  /* 6. Highlight the nav link of the section in view */
  const links = $('.nav-links a');
  const secIO = new IntersectionObserver((entries) => {
    entries.forEach(e => {
      if (!e.isIntersecting) return;
      links.forEach(a => a.setAttribute('aria-current', a.getAttribute('href') === '#' + e.target.id));
    });
  }, { rootMargin: '-45% 0px -50% 0px' });
  $('main section[id]').forEach(s => secIO.observe(s));

  /* 7. Mobile menu */
  const btn = document.querySelector('.menu-btn');
  btn.addEventListener('click', () => btn.setAttribute('aria-expanded', nav.classList.toggle('open')));
  links.forEach(a => a.addEventListener('click', () => { nav.classList.remove('open'); btn.setAttribute('aria-expanded', false); }));

  /* 8. Desktop only: cursor glow and 3D tilt on project cards */
  if (fine && !reduce) {
    const glow = document.querySelector('.glow');
    addEventListener('pointermove', (e) => {
      glow.style.opacity = 1;
      glow.style.transform = `translate(${e.clientX}px, ${e.clientY}px)`;
    }, { passive: true });
    $('.tilt').forEach(card => {
      card.addEventListener('pointermove', (e) => {
        const r = card.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
        card.style.setProperty('--mx', x + 'px'); card.style.setProperty('--my', y + 'px');
        card.style.transform = `perspective(800px) rotateX(${(.5 - y / r.height) * 8}deg) rotateY(${(x / r.width - .5) * 8}deg) translateY(-4px)`;
      });
      card.addEventListener('pointerleave', () => { card.style.transform = ''; });
    });
  }
})();
