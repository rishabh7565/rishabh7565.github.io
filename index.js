(() => {
  'use strict';

  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
  const query = (s, scope = document) => scope.querySelector(s);
  const queryAll = (s, scope = document) => Array.from(scope.querySelectorAll(s));
  const clamp = (x, min, max) => Math.max(min, Math.min(max, x));
  const ta = Math.PI * 2;

  // Filter real projects, then offer the same discovery flow from each skill.
  const filters = queryAll('.filters [data-filter]');
  const projects = queryAll('.project-card[data-area]');
  const results = query('#results');
  function filterProjects(area = 'all') {
    if (!filters.some(button => button.dataset.filter === area) && area !== 'all') area = 'all';
    let count = 0;
    for (const button of filters) {
      const active = button.dataset.filter === area;
      button.classList.toggle('is-active', active);
      button.setAttribute('aria-pressed', String(active));
    }
    for (const project of projects) {
      const visible = area === 'all' || project.dataset.area.toLowerCase().split(/[\s,|/]+/).includes(area);
      const wasHidden = project.hidden;
      project.hidden = !visible;
      project.classList.toggle('is-filtered-out', !visible);
      if (visible) {
        count++;
        if (wasHidden) project.classList.add('is-visible');
      }
    }
    if (results) results.textContent = count + ' ' + (count === 1 ? 'project' : 'projects');
  }
  filters.forEach(button => button.addEventListener('click', () => filterProjects(button.dataset.filter)));
  queryAll('[data-skill]').forEach(button => {
    button.addEventListener('click', event => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      filterProjects(button.dataset.skill);
      const work = query('#work');
      if (work) {
        if (history.replaceState) history.replaceState(null, '', '#work');
        work.scrollIntoView({ behavior: motion.matches ? 'auto' : 'smooth', block: 'start' });
        const heading = query('h2', work) || work;
        if (!heading.hasAttribute('tabindex')) heading.setAttribute('tabindex','-1');
        heading.focus({ preventScroll: true });
      }
    });
  });
  if (filters.length) {
    const group = query('.filters');
    if (group) group.hidden = false;
    filterProjects('all');
  }

  // Searchable portfolio navigation, with a native dialog for focus trapping.
  const dialog = query('#command-dialog');
  const commandSearch = query('#command-search');
  const commands = dialog ? queryAll('.command-list a', dialog) : [];
  let previousFocus = null;
  const empty = dialog ? document.createElement('p') : null;
  if (empty) {
    empty.textContent = 'No matching destinations.';
    empty.className = 'command-empty';
    empty.setAttribute('role', 'status');
    empty.hidden = true;
    query('.command-list', dialog)?.append(empty);
  }
  function visibleCommands() { return commands.filter(link => !link.hidden && !link.closest('li[hidden]')); }
  function searchCommands() {
    const value = (commandSearch?.value || '').toLowerCase().trim();
    const tokens = value.split(/\s+/).filter(Boolean);
    for (const link of commands) {
      const text = (link.textContent + ' ' + (link.dataset.keywords || '') + ' ' + (link.getAttribute('href') || '')).toLowerCase();
      const hide = !tokens.every(token => text.includes(token));
      link.hidden = hide;
      if (link.parentElement?.tagName === 'LI') link.parentElement.hidden = hide;
    }
    if (empty) empty.hidden = visibleCommands().length > 0;
  }
  function openCommands() {
    if (!dialog || dialog.open) return;
    previousFocus = document.activeElement;
    if (commandSearch) commandSearch.value = '';
    searchCommands();
    if (typeof dialog.showModal === 'function') dialog.showModal();
    else dialog.setAttribute('open', '');
    if (commandSearch) commandSearch.focus();
  }
  function closeCommands() {
    if (!dialog || !dialog.open) return;
    if (typeof dialog.close === 'function') dialog.close();
    else {
      dialog.removeAttribute('open');
      previousFocus?.focus({ preventScroll: true });
      previousFocus = null;
    }
  }
  if (dialog) {
    queryAll('.command-trigger').forEach(button => {
      button.hidden = false;
      button.addEventListener('click', openCommands);
    });
    queryAll('[data-close]', dialog).forEach(button => button.addEventListener('click', closeCommands));
    dialog.addEventListener('close', () => {
      if (previousFocus instanceof HTMLElement && document.contains(previousFocus)) previousFocus.focus({ preventScroll: true });
      previousFocus = null;
    });
    dialog.addEventListener('click', event => {
      if (event.target === dialog) {
        const r = dialog.getBoundingClientRect();
        if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) closeCommands();
      }
    });
    commandSearch?.addEventListener('input', searchCommands);
    commands.forEach(link => link.addEventListener('click', () => {
      const href = link.getAttribute('href');
      let target = null;
      if (href?.startsWith('#')) {
        target = document.getElementById(href.slice(1));
        if (target?.classList.contains('project-card') && target.hidden) filterProjects('all');
        if (target) {
          previousFocus = null;
          if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex','-1');
        }
      }
      closeCommands();
      if (target) requestAnimationFrame(() => target.focus({ preventScroll: true }));
    }));
    dialog.addEventListener('keydown', event => {
      const list = visibleCommands();
      const index = list.indexOf(document.activeElement);
      if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
        if (!list.length) return;
        event.preventDefault();
        const dir = event.key === 'ArrowDown' ? 1 : -1;
        const next = index < 0 ? (dir > 0 ? 0 : list.length - 1) : index + dir;
        if (next < 0 || next >= list.length) {
          if (commandSearch) commandSearch.focus();
          else list[(next + list.length) % list.length].focus();
        } else list[next].focus();
      } else if (event.key === 'Enter' && document.activeElement === commandSearch && list.length) {
        event.preventDefault();
        list[0].click();
      } else if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        closeCommands();
      }
    });
    document.addEventListener('keydown', event => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        if (dialog.open) closeCommands(); else openCommands();
      }
    });
  }

  // Reveal as progressive enhancement: no content remains invisible without support.
  const revealNodes = queryAll('[data-reveal]');
  let revealObserver = null;
  function startReveals() {
    revealObserver?.disconnect();
    if (motion.matches || !('IntersectionObserver' in window)) {
      document.documentElement.classList.remove('is-reveal-ready');
      revealNodes.forEach(node => node.classList.add('is-visible'));
      return;
    }
    document.documentElement.classList.add('is-reveal-ready');
    revealNodes.forEach(node => node.classList.add('reveal'));
    revealObserver = new IntersectionObserver(entries => entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-visible');
        revealObserver.unobserve(entry.target);
      }
    }), { rootMargin: '0px 0px -5% 0px', threshold: 0.07 });
    revealNodes.forEach(node => {
      if (!node.classList.contains('is-visible')) revealObserver.observe(node);
    });
  }
  startReveals();

  // Pointer spotlights never interfere with links or keyboard interaction.
  const spotlightNodes = queryAll('.project-card, .skill-card');
  function resetSpotlight(element) {
    element.style.setProperty('--mx','50%');
    element.style.setProperty('--my','50%');
    element.style.setProperty('--tilt-x','0deg');
    element.style.setProperty('--tilt-y','0deg');
  }
  spotlightNodes.forEach(element => {
    let frame = 0;
    let clientX = 0;
    let clientY = 0;
    element.addEventListener('pointermove', event => {
      if (!finePointer.matches || motion.matches || event.pointerType === 'touch' || document.documentElement.classList.contains('interaction-active')) return;
      clientX = event.clientX;
      clientY = event.clientY;
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        const rect = element.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        const x = clamp((clientX - rect.left) / rect.width, 0, 1);
        const y = clamp((clientY - rect.top) / rect.height, 0, 1);
        element.style.setProperty('--mx', (x * 100).toFixed(2) + '%');
        element.style.setProperty('--my', (y * 100).toFixed(2) + '%');
        element.style.setProperty('--tilt-x', ((0.5 - y) * 4).toFixed(2) + 'deg');
        element.style.setProperty('--tilt-y', ((x - 0.5) * 4).toFixed(2) + 'deg');
      });
    }, { passive: true });
    element.addEventListener('pointerleave', () => {
      if (frame) cancelAnimationFrame(frame);
      frame = 0;
      resetSpotlight(element);
    }, { passive: true });
  });

  // Active section navigation + reading position, using one frame per scroll burst.
  const progress = query('#scroll-progress');
  const navEntries = queryAll('.site-header .nav a[href^="#"]').map(link => {
    let section = null;
    try { section = query(decodeURIComponent(link.getAttribute('href'))); } catch { /* malformed fragment */ }
    return { link, section };
  }).filter(entry => entry.section);
  let scrollFrame = 0;
  function paintScroll() {
    scrollFrame = 0;
    const root = document.documentElement;
    const y = window.scrollY || root.scrollTop;
    const total = root.scrollHeight - window.innerHeight;
    if (progress) {
      progress.style.transform = 'scaleX(' + (total > 0 ? clamp(y / total, 0, 1) : 0) + ')';
      progress.style.transformOrigin = 'left center';
    }
    if (!navEntries.length) return;
    const offset = Math.min(220, window.innerHeight * 0.35);
    let active = null;
    for (const entry of navEntries) {
      if (entry.section.getBoundingClientRect().top <= offset) active = entry;
    }
    if (total > 0 && y >= total - 8) active = navEntries[navEntries.length - 1];
    for (const entry of navEntries) {
      const selected = entry === active;
      entry.link.classList.toggle('is-active', selected);
      if (selected) entry.link.setAttribute('aria-current', 'location');
      else entry.link.removeAttribute('aria-current');
    }
  }
  function scheduleScroll() { if (!scrollFrame) scrollFrame = requestAnimationFrame(paintScroll); }
  window.addEventListener('scroll', scheduleScroll, { passive: true });
  window.addEventListener('resize', scheduleScroll, { passive: true });
  scheduleScroll();

  if (motion.addEventListener) motion.addEventListener('change', () => { if (motion.matches) spotlightNodes.forEach(resetSpotlight); startReveals(); });
})();
