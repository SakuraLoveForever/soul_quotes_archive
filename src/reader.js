/** Accordion, navigation and drawer lifecycle share the same layout scheduler. */
export function createReader() {
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const narrowScreen = matchMedia('(max-width: 880px)');
  const panels = new Map();
  const entrances = new Set();
  const sidebar = document.getElementById('sidebar');
  const menu = document.getElementById('menu-btn');
  let categories = [];
  let navigationVersion = 0;
  let ticking = false;
  let observer;
  let spotlightHeader;
  let spotlightPoint;
  let destinationId;
  let currentToc;

  function updateActions() {
    const expanded = categories.filter(category => document.getElementById(`title-${category.id}`).getAttribute('aria-expanded') === 'true').length;
    document.getElementById('expand-all').disabled = !categories.length || expanded === categories.length;
    document.getElementById('collapse-all').disabled = expanded === 0;
  }

  function activeToc(id) {
    if (currentToc === id) return;
    currentToc = id;
    document.querySelectorAll('.toc-item').forEach(item => {
      const active = item.id === `toc-${id}`;
      item.classList.toggle('active', active);
      if (active) item.setAttribute('aria-current', 'true');
      else item.removeAttribute('aria-current');
    });
    revealActiveToc();
  }

  function revealActiveToc() {
    if (!currentToc) return;
    const toc = document.getElementById('toc');
    const item = document.getElementById(`toc-${currentToc}`);
    const bounds = toc.getBoundingClientRect();
    const itemBounds = item.getBoundingClientRect();
    // Scroll this container only, and only by the amount obscuring the current item.
    if (itemBounds.top < bounds.top) toc.scrollTop += itemBounds.top - bounds.top;
    else if (itemBounds.bottom > bounds.bottom) toc.scrollTop += itemBounds.bottom - bounds.bottom;
  }

  function update() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      ticking = false;
      // Geometry reads precede writes, including the optional pointer spotlight.
      const distance = document.documentElement.scrollHeight - innerHeight;
      const progress = distance > 0 ? Math.min(1, Math.max(0, scrollY / distance)) : 0;
      const rect = spotlightHeader && spotlightPoint ? spotlightHeader.getBoundingClientRect() : null;
      let activeId;
      for (const category of categories) {
        if (document.getElementById(`section-${category.id}`).getBoundingClientRect().top <= 130) activeId = category.id;
        else break;
      }
      // A short final section cannot reach the normal 130px reading threshold.
      if (destinationId && distance - scrollY <= 2) activeId = destinationId;
      activeToc(activeId);
      document.getElementById('reading-progress').style.transform = `scaleX(${progress})`;
      if (rect) {
        spotlightHeader.style.setProperty('--light-x', `${spotlightPoint.x - rect.left}px`);
        spotlightHeader.style.setProperty('--light-y', `${spotlightPoint.y - rect.top}px`);
        spotlightPoint = null;
      }
    });
  }

  function setExpanded(ids, open, instant = false) {
    // Read every panel before changing any: expand-all does not force a layout per category.
    const changes = ids.map(id => {
      const panel = document.getElementById(id);
      const header = document.getElementById(`title-${id}`);
      if (header.classList.contains('open') === open) return null;
      return { id, panel, header, from: panel.getBoundingClientRect().height,
        to: open ? panel.firstElementChild.getBoundingClientRect().height : 0 };
    }).filter(Boolean);
    for (const change of changes) {
      const { id, panel, header, from, to } = change;
      panels.get(id)?.cancel();
      panels.delete(id);
      if (!open && panel.contains(document.activeElement)) header.focus({ preventScroll: true });
      panel.inert = !open;
      panel.setAttribute('aria-hidden', String(!open));
      panel.classList.toggle('open', open);
      header.classList.toggle('open', open);
      header.setAttribute('aria-expanded', String(open));
      if (!instant && !reducedMotion.matches && Math.abs(to - from) > 1) {
        const animation = panel.animate([{ height: `${from}px` }, { height: `${to}px` }],
          { duration: 320, easing: 'cubic-bezier(.22, .8, .25, 1)' });
        panels.set(id, animation);
        animation.onfinish = () => {
          if (panels.get(id) === animation) panels.delete(id);
          update();
        };
      }
    }
    updateActions();
    update();
  }

  function afterFolds(navigate) {
    const version = ++navigationVersion;
    const run = () => { if (version === navigationVersion) navigate(); };
    // Folds change both category positions and the document's final bottom.
    // Wait only for current folds; a newer navigation supersedes this request.
    if (panels.size) Promise.allSettled([...panels.values()].map(animation => animation.finished)).then(run);
    else run();
  }

  function closeSidebar(restoreFocus = true) {
    const hadFocus = sidebar.contains(document.activeElement);
    sidebar.classList.remove('open');
    document.getElementById('overlay').classList.remove('open');
    menu.setAttribute('aria-expanded', 'false');
    menu.setAttribute('aria-label', '打开目录');
    document.body.classList.remove('no-scroll');
    document.querySelector('main').inert = false;
    document.querySelector('.page-jump').inert = false;
    sidebar.inert = narrowScreen.matches;
    if (hadFocus && restoreFocus && narrowScreen.matches) menu.focus({ preventScroll: true });
  }

  function toggleSidebar() {
    if (!narrowScreen.matches) return;
    if (sidebar.classList.contains('open')) { closeSidebar(); return; }
    sidebar.inert = false;
    sidebar.classList.add('open');
    document.getElementById('overlay').classList.add('open');
    menu.setAttribute('aria-expanded', 'true');
    menu.setAttribute('aria-label', '关闭目录');
    document.body.classList.add('no-scroll');
    document.querySelector('main').inert = true;
    document.querySelector('.page-jump').inert = true;
    document.getElementById('drawer-close').focus({ preventScroll: true });
    revealActiveToc();
  }

  function navigate(categoryId, quoteId) {
    destinationId = categoryId;
    setExpanded([categoryId], true);
    // The reader is inert while the mobile directory is open.
    if (narrowScreen.matches) closeSidebar(false);
    if (!quoteId) document.getElementById(`title-${categoryId}`).focus({ preventScroll: true });
    afterFolds(() => {
      const target = document.getElementById(quoteId || `section-${categoryId}`);
      document.querySelector('.quote-item.is-target')?.classList.remove('is-target');
      if (quoteId) { target.classList.add('is-target'); target.focus({ preventScroll: true }); }
      target.scrollIntoView({ behavior: reducedMotion.matches ? 'instant' : 'smooth', block: 'start' });
      activeToc(categoryId);
    });
  }

  function enter(element, delay = 0) {
    if (reducedMotion.matches) return;
    const animation = element.animate([{ opacity: .25, transform: 'translateY(14px)' }, { opacity: 1, transform: 'none' }],
      { duration: 520, delay, easing: 'cubic-bezier(.22, .8, .25, 1)', fill: 'backwards' });
    entrances.add(animation);
    animation.onfinish = () => entrances.delete(animation);
  }

  function mount(nextCategories) {
    observer?.disconnect();
    panels.forEach(animation => animation.cancel());
    panels.clear();
    categories = nextCategories;
    navigationVersion++;
    destinationId = null;
    currentToc = null;
    let sequence = 0;
    observer = new IntersectionObserver(entries => entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      enter(entry.target, Math.min(sequence++, 3) * 65);
      observer.unobserve(entry.target);
    }), { threshold: 0 });
    document.querySelectorAll('.category').forEach(category => observer.observe(category));
    updateActions();
    update();
  }

  document.getElementById('content').addEventListener('click', event => {
    const header = event.target.closest('.category-header');
    if (!header) return;
    navigationVersion++;
    destinationId = null;
    setExpanded([header.getAttribute('aria-controls')], header.getAttribute('aria-expanded') !== 'true');
  });
  document.getElementById('toc').addEventListener('click', event => {
    const link = event.target.closest('.toc-item');
    if (!link) return;
    event.preventDefault();
    navigate(link.id.slice(4));
  });
  for (const [id, open] of [['expand-all', true], ['collapse-all', false]]) {
    document.getElementById(id).addEventListener('click', () => {
      navigationVersion++;
      destinationId = null;
      setExpanded(categories.map(category => category.id), open);
    });
  }
  for (const id of ['jump-top', 'jump-bottom']) document.getElementById(id).addEventListener('click', () => {
    destinationId = null;
    afterFolds(() => scrollTo({ top: id === 'jump-top' ? 0 : document.documentElement.scrollHeight,
      behavior: reducedMotion.matches ? 'instant' : 'smooth' }));
  });
  menu.addEventListener('click', toggleSidebar);
  sidebar.querySelector('.brand').addEventListener('click', event => {
    event.preventDefault();
    destinationId = null;
    closeSidebar();
    afterFolds(() => scrollTo({ top: 0, behavior: reducedMotion.matches ? 'instant' : 'smooth' }));
  });
  document.getElementById('drawer-close').addEventListener('click', () => closeSidebar());
  document.getElementById('overlay').addEventListener('click', () => closeSidebar());
  document.addEventListener('keydown', event => {
    if (!narrowScreen.matches || !sidebar.classList.contains('open')) return;
    if (event.key === 'Escape') { closeSidebar(); return; }
    if (event.key !== 'Tab') return;
    const controls = [...sidebar.querySelectorAll('button:not(:disabled), a[href]')].filter(element => element.getClientRects().length);
    const first = controls[0], last = controls.at(-1);
    if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
    else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
  });
  window.addEventListener('scroll', update, { passive: true });
  for (const type of ['wheel', 'touchstart']) window.addEventListener(type, () => { destinationId = null; }, { passive: true });
  window.addEventListener('pointerdown', () => { destinationId = null; }, { passive: true });
  window.addEventListener('keydown', event => {
    if (['PageUp', 'PageDown', 'Home', 'End', 'ArrowUp', 'ArrowDown', ' ', 'Tab'].includes(event.key)) destinationId = null;
  });
  window.addEventListener('resize', update);
  narrowScreen.addEventListener('change', () => {
    // On narrowing, move focus out of the now-hidden desktop navigation.
    const focused = sidebar.contains(document.activeElement);
    closeSidebar(false);
    if (narrowScreen.matches && focused) menu.focus({ preventScroll: true });
    if (!narrowScreen.matches) revealActiveToc();
    update();
  });
  reducedMotion.addEventListener('change', () => {
    if (!reducedMotion.matches) return;
    panels.forEach(animation => animation.finish());
    panels.clear();
    entrances.forEach(animation => animation.cancel());
    entrances.clear();
    // Explicit instant overrides an already-running native smooth scroll.
    scrollTo({ top: scrollY, behavior: 'instant' });
    spotlightPoint = null;
    update();
  });
  document.addEventListener('pointermove', event => {
    if (reducedMotion.matches || event.pointerType !== 'mouse') return;
    const header = event.target.closest('.category-header');
    if (!header) return;
    spotlightHeader = header;
    spotlightPoint = { x: event.clientX, y: event.clientY };
    update();
  }, { passive: true });
  new ResizeObserver(update).observe(document.getElementById('content'));
  closeSidebar(false);
  document.querySelectorAll('.hero-kicker, .hero h1, .hero-sub, .stats, .hero-tip, .hero-art').forEach((element, index) => enter(element, index * 65));
  return { mount, navigate, closeSidebar };
}
