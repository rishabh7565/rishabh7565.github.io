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
      if (!finePointer.matches || motion.matches || event.pointerType === 'touch') return;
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

  // Signal Atlas: a procedural, depth-sorted star lattice and orbital tracks.
  // All geometry is original and drawn in Canvas2D; no network/assets/libraries.
  const canvas = query('#signal-canvas');
  if (!canvas) return;
  const context = canvas.getContext('2d', { alpha: true });
  if (!context) return;
  const visual = canvas.closest('.hero-visual') || canvas.parentElement;
  const motionButton = query('#signal-motion');
  let userPaused = false;
  const state = { width: 0, height: 0, ratio: 1, time: 0, visible: true, last: 0, frame: 0, x: 0, y: 0, px: 0, py: 0, primary: '#78ffe1', secondary: '#ffac70' };
  // Fibonacci sphere + deterministic accents, preserving registration between frames.
  const nodes = [];
  const nodeCount = 86;
  const golden = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < nodeCount; i++) {
    const z = 1 - 2 * (i + 0.5) / nodeCount;
    const r = Math.sqrt(1 - z * z);
    const theta = i * golden;
    nodes.push({ x: Math.cos(theta) * r, y: Math.sin(theta) * r, z, accent: i % 11 === 0, pulse: i * 0.913, index: i });
  }
  const edges = [];
  for (let i = 0; i < nodes.length; i++) {
    const a = nodes[i];
    const nearest = nodes.map((b, j) => ({ j, d: (a.x - b.x) ** 2 + (a.y - b.y) ** 2 + (a.z - b.z) ** 2 }))
      .filter(item => item.j > i && item.d < 0.27).sort((a,b) => a.d - b.d).slice(0, 3);
    nearest.forEach(item => edges.push([i,item.j]));
  }
  const lanes = [
    { angle: -0.63, tilt: 0.46, radius: 1.18, speed: 0.56 },
    { angle: 0.64, tilt: 0.35, radius: 1.32, speed: -0.32 },
    { angle: -1.22, tilt: 0.82, radius: 1.43, speed: 0.21 },
    { angle: 0.11, tilt: 0.96, radius: 1.08, speed: -0.43 }
  ];
  const cos = Math.cos;
  const sin = Math.sin;
  function palette() {
    const css = getComputedStyle(canvas);
    const root = getComputedStyle(document.documentElement);
    const getColor = (key, fallback) => {
      const value = css.getPropertyValue(key).trim() || root.getPropertyValue(key).trim();
      return value && (!window.CSS || CSS.supports('color', value)) ? value : fallback;
    };
    state.primary = getColor('--signal-primary', getColor('--accent', '#78ffe1'));
    state.secondary = getColor('--signal-secondary', getColor('--accent-2', '#ffac70'));
  }

  function resizeCanvas() {
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    state.width = Math.round(rect.width);
    state.height = Math.round(rect.height);
    state.ratio = Math.min(window.devicePixelRatio || 1, state.width < 450 ? 1.5 : 2);
    canvas.width = Math.round(state.width * state.ratio);
    canvas.height = Math.round(state.height * state.ratio);
    context.setTransform(state.ratio, 0, 0, state.ratio, 0, 0);
    palette();
    draw(state.time);
  }

  function draw(t) {
    const W = state.width, H = state.height;
    if (!W || !H) return;
    const ctx = context;
    ctx.clearRect(0, 0, W, H);
    if (!motion.matches) {
      state.px += (state.x - state.px) * 0.045;
      state.py += (state.y - state.py) * 0.045;
    } else { state.px = 0; state.py = 0; }
    const cx = W * 0.5;
    const cy = H * 0.49;
    const radius = Math.min(W, H) * 0.324;
    const az = t * 0.22 + 0.56 + state.px * .14;
    const ax = 0.43 + sin(t * 0.26) * 0.075 - state.py * .13;
    const cz = cos(az), sz = sin(az), ca = cos(ax), sa = sin(ax);
    const project = (x, y, z) => {
      const X = x * cz - z * sz;
      const Z0 = x * sz + z * cz;
      const Y = y * ca - Z0 * sa;
      const Z = y * sa + Z0 * ca;
      const perspective = 1 / (1 - Z * 0.115);
      return { x: cx + X * radius * perspective, y: cy + Y * radius * perspective, z: Z, scale: perspective };
    };

    // Atmospheric wash beneath every curve; alpha values keep it theme-friendly.
    let halo = ctx.createRadialGradient(cx, cy, radius * .05, cx, cy, radius * 1.54);
    halo.addColorStop(0, state.primary);
    halo.addColorStop(.46, state.primary);
    halo.addColorStop(1, 'transparent');
    ctx.globalAlpha = .052;
    ctx.fillStyle = halo;
    ctx.fillRect(0, 0, W, H);

    // Calibrated surrounding circles and cardinal points.
    ctx.globalAlpha = .12;
    ctx.strokeStyle = state.primary;
    ctx.lineWidth = .65;
    ctx.setLineDash([2, 9]);
    ctx.beginPath();
    ctx.arc(cx, cy, radius * 1.40, 0, ta);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.globalAlpha = .14;
    ctx.beginPath();
    ctx.arc(cx, cy, radius * 1.50, -0.17, 1.05);
    ctx.moveTo(cx + cos(3.01) * radius * 1.50, cy + sin(3.01) * radius * 1.50);
    ctx.arc(cx, cy, radius * 1.50, 3.01, 4.28);
    ctx.stroke();
    ctx.globalAlpha = .30;
    for (let i = 0; i < 36; i++) {
      const a = i * ta / 36;
      const R = radius * 1.42;
      const tick = i % 3 === 0 ? 7 : 3;
      ctx.beginPath();
      ctx.moveTo(cx + cos(a) * (R - tick), cy + sin(a) * (R - tick));
      ctx.lineTo(cx + cos(a) * R, cy + sin(a) * R);
      ctx.stroke();
    }

    // An inclined set of rings, with independent orbiting signal emitters.
    const satellites = [];
    lanes.forEach((lane, index) => {
      const angle = lane.angle + sin(t * .19 + index) * .065;
      const cr = cos(angle), sr = sin(angle);
      function ringPoint(a) {
        const u = cos(a) * lane.radius;
        const v = sin(a) * lane.radius * lane.tilt;
        const z = sin(a) * lane.radius * Math.sqrt(1 - lane.tilt ** 2);
        return { x: cx + (u * cr - v * sr) * radius, y: cy + (u * sr + v * cr) * radius, z };
      }
      ctx.strokeStyle = index === 2 ? state.secondary : state.primary;
      for (let side = 0; side < 2; side++) {
        ctx.beginPath();
        for (let i = 0; i <= 64; i++) {
          const a = side * Math.PI + i * Math.PI / 64;
          const p = ringPoint(a);
          if (i === 0) ctx.moveTo(p.x,p.y); else ctx.lineTo(p.x,p.y);
        }
        ctx.globalAlpha = side === 0 ? .22 : .10;
        ctx.lineWidth = side === 0 ? 1.0 : .70;
        ctx.stroke();
      }
      const a = index * 1.8 + t * lane.speed;
      const point = ringPoint(a);
      satellites.push({ ...point, color: index === 2 || index === 1 ? state.secondary : state.primary });
      ctx.globalAlpha = .45;
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      for (let i = 0; i < 11; i++) {
        const p = ringPoint(a - .004 - (lane.speed > 0 ? 1 : -1) * i * .032);
        if (i === 0) ctx.moveTo(p.x,p.y); else ctx.lineTo(p.x,p.y);
      }
      ctx.stroke();
    });

    // The spherical mesh. Back geometry recedes, front geometry is precise.
    const points = nodes.map(node => ({ ...project(node.x,node.y,node.z), ...{ index: node.index, accent: node.accent, pulse: node.pulse } }));
    ctx.strokeStyle = state.primary;
    ctx.lineWidth = .72;
    for (const pair of edges) {
      const a = points[pair[0]], b = points[pair[1]];
      const z = (a.z + b.z) / 2;
      ctx.globalAlpha = clamp(.11 + (z + 1) * .14, .06, .42);
      ctx.beginPath();
      ctx.moveTo(a.x,a.y);
      ctx.lineTo(b.x,b.y);
      ctx.stroke();
    }
    points.sort((a,b) => a.z - b.z);
    for (const p of points) {
      const depth = clamp((p.z + 1) * .5, 0, 1);
      const pulse = .5 + .5 * sin(p.pulse + t * 1.2);
      const size = p.accent ? 2.2 + depth * 1.5 : .72 + depth * 1.15;
      ctx.fillStyle = p.accent ? state.secondary : state.primary;
      ctx.globalAlpha = .22 + depth * .55 + pulse * .09;
      if (p.accent && depth > .52) {
        ctx.globalAlpha = .10 + pulse * .12;
        ctx.beginPath();
        ctx.arc(p.x,p.y,size * (2.8 + pulse),0,ta);
        ctx.fill();
        ctx.globalAlpha = .83;
      }
      ctx.beginPath();
      ctx.arc(p.x,p.y,size,0,ta);
      ctx.fill();
    }

    // A small luminous core, plus the brightest moving ring emitters.
    ctx.strokeStyle = state.primary;
    ctx.globalAlpha = .42;
    ctx.lineWidth = .85;
    ctx.beginPath();
    ctx.arc(cx,cy,Math.max(9,radius * .17),0,ta);
    ctx.stroke();
    ctx.globalAlpha = .18;
    ctx.beginPath();
    ctx.arc(cx,cy,radius * .23, -.64 + t*.16,1.84+t*.16);
    ctx.stroke();
    const core = ctx.createRadialGradient(cx,cy,0,cx,cy,radius*.17);
    core.addColorStop(0,state.primary);
    core.addColorStop(.25,state.primary);
    core.addColorStop(1,'transparent');
    ctx.fillStyle = core;
    ctx.globalAlpha = .32;
    ctx.beginPath();
    ctx.arc(cx,cy,radius*.17,0,ta);
    ctx.fill();
    ctx.fillStyle = state.primary;
    ctx.globalAlpha = .86;
    ctx.beginPath();
    ctx.arc(cx,cy,2.5,0,ta);
    ctx.fill();
    for (const satellite of satellites) {
      const size = Math.max(2.2, radius * .016);
      ctx.fillStyle = satellite.color;
      ctx.globalAlpha = .18;
      ctx.beginPath();
      ctx.arc(satellite.x,satellite.y,size*3.7,0,ta);
      ctx.fill();
      ctx.globalAlpha = .92;
      ctx.beginPath();
      ctx.arc(satellite.x,satellite.y,size,0,ta);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function loop(now) {
    state.frame = 0;
    if (!state.visible || document.hidden || motion.matches || userPaused) return;
    const dt = state.last ? Math.min((now - state.last) / 1000, .05) : 0;
    state.last = now;
    state.time += dt;
    draw(state.time);
    state.frame = requestAnimationFrame(loop);
  }
  function syncMotion() {
    if (state.frame) cancelAnimationFrame(state.frame);
    state.frame = 0;
    state.last = 0;
    if (motion.matches || userPaused || !state.visible || document.hidden) {
      if (state.visible && !document.hidden) draw(state.time);
    } else {
      state.frame = requestAnimationFrame(loop);
    }
  }
  if (motionButton) {
    motionButton.hidden = false;
    const labelMotion = () => {
      motionButton.hidden = motion.matches;
      motionButton.textContent = userPaused ? 'Resume motion ▶' : 'Pause motion Ⅱ';
    };
    motionButton.addEventListener('click', () => {
      userPaused = !userPaused;
      labelMotion();
      syncMotion();
    });
    if (motion.addEventListener) motion.addEventListener('change', labelMotion);
    else if (motion.addListener) motion.addListener(labelMotion);
    labelMotion();
  }
  if (visual) {
    visual.addEventListener('pointermove', event => {
      if (!finePointer.matches || motion.matches || userPaused || event.pointerType === 'touch') return;
      const rect = canvas.getBoundingClientRect();
      if (rect.width && rect.height) {
        state.x = clamp((event.clientX - rect.left) / rect.width * 2 - 1, -1, 1);
        state.y = clamp((event.clientY - rect.top) / rect.height * 2 - 1, -1, 1);
      }
    }, { passive: true });
    visual.addEventListener('pointerleave', () => { state.x = 0; state.y = 0; }, { passive: true });
  }

  if ('ResizeObserver' in window) new ResizeObserver(resizeCanvas).observe(canvas);
  else window.addEventListener('resize', resizeCanvas, { passive: true });
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(entries => {
      state.visible = Boolean(entries[0]?.isIntersecting);
      syncMotion();
    }).observe(canvas);
  }
  document.addEventListener('visibilitychange', syncMotion);
  const mediaChange = () => {
    if (motion.matches) spotlightNodes.forEach(resetSpotlight);
    startReveals();
    syncMotion();
  };
  if (typeof motion.addEventListener === 'function') motion.addEventListener('change', mediaChange);
  else motion.addListener(mediaChange);
  resizeCanvas();
  syncMotion();
})();
