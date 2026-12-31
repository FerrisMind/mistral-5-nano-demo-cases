(() => {
  'use strict';

  const data = window.GALLERY_DATA || { cases: [] };
  const cases = data.cases;
  const $ = (id) => document.getElementById(id);

  const el = {
    sidebar: $('sidebar'),
    menuBtn: $('menuBtn'),
    search: $('search'),
    cats: $('cats'),
    list: $('caseList'),
    activeCat: $('activeCat'),
    activeTitle: $('activeTitle'),
    sourceLink: $('sourceLink'),
    stats: $('stats'),
    prevBtn: $('prevBtn'),
    nextBtn: $('nextBtn'),
    reloadBtn: $('reloadBtn'),
    shotBtn: $('shotBtn'),
    openLink: $('openLink'),
    fullBtn: $('fullBtn'),
    frame: $('frame'),
    loading: $('loading'),
    stage: $('stage'),
    shotModal: $('shotModal'),
    shotImg: $('shotImg'),
    shotClose: $('shotClose'),
    wasmBadge: $('wasmBadge'),
  };

  const state = {
    cat: 'All',
    query: '',
    active: 0,
    visible: cases.map(() => true),
  };
  let wasm = null;

  const categories = ['All', ...new Set(cases.map((c) => c.category))];

  function escapeHtml(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function fmtTime(seconds) {
    const s = Math.max(0, Math.round(Number(seconds) || 0));
    const m = Math.floor(s / 60);
    const r = s % 60;
    if (m >= 60) {
      const h = Math.floor(m / 60);
      return `${h}:${String(m % 60).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
    }
    return `${m}:${String(r).padStart(2, '0')}`;
  }

  function fmtNum(n) {
    return Number(n || 0).toLocaleString('en-US');
  }

  async function initWasm() {
    try {
      const res = await fetch('wasm/gallery_core.wasm', { cache: 'no-store' });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const { instance } = await WebAssembly.instantiate(await res.arrayBuffer(), {});
      wasm = instance.exports;
      el.wasmBadge.textContent = 'WASM nav active';
      el.wasmBadge.className = 'badge';
      el.wasmBadge.setAttribute('data-variant', 'secondary');
    } catch (err) {
      wasm = null;
      el.wasmBadge.textContent = 'JS nav fallback';
      el.wasmBadge.className = 'badge';
      el.wasmBadge.setAttribute('data-variant', 'outline');
      console.warn('WASM gallery core unavailable:', err);
    }
  }

  function matchesQuery(c, query) {
    if (!query) return true;
    const hay = [
      c.case, c.title, c.category, c.author,
      (c.tags || []).join(' '),
      c.final_text || '',
    ].join(' ').toLowerCase();
    return query.split(/\s+/).filter(Boolean).every((word) => hay.includes(word));
  }

  function computeVisible() {
    const q = state.query.trim().toLowerCase();
    state.visible = cases.map((c) => (state.cat === 'All' || c.category === state.cat) && matchesQuery(c, q));
  }

  function visibleCount() {
    return state.visible.reduce((n, v) => n + (v ? 1 : 0), 0);
  }

  function stepIndex(current, direction) {
    const count = cases.length;
    if (!count) return 0;
    if (wasm && typeof wasm.step_matching === 'function') {
      try {
        const mem = new Uint8Array(wasm.memory.buffer);
        const off = 1024;
        for (let i = 0; i < count; i++) mem[off + i] = state.visible[i] ? 1 : 0;
        const next = wasm.step_matching(current | 0, count, direction | 0, off);
        if (next >= 0 && next < count && state.visible[next]) return next;
      } catch (err) {
        console.warn('WASM step failed, using JS fallback:', err);
      }
    }
    for (let step = 1; step <= count; step++) {
      const i = ((current + direction * step) % count + count) % count;
      if (state.visible[i]) return i;
    }
    return current;
  }

  function ensureActiveVisible() {
    if (!cases.length) return;
    if (state.visible[state.active]) return;
    const first = state.visible.findIndex(Boolean);
    if (first >= 0) state.active = first;
  }

  function buildChips() {
    el.cats.innerHTML = '';
    for (const cat of categories) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'btn chip';
      btn.dataset.size = 'xs';
      btn.dataset.variant = cat === state.cat ? 'secondary' : 'ghost';
      btn.setAttribute('aria-pressed', cat === state.cat ? 'true' : 'false');
      const count = cat === 'All' ? cases.length : cases.filter((c) => c.category === cat).length;
      btn.textContent = `${cat} ${count}`;
      btn.addEventListener('click', () => {
        state.cat = cat;
        applyFilter();
      });
      el.cats.appendChild(btn);
    }
  }

  function buildList() {
    el.list.innerHTML = '';
    let shown = 0;
    cases.forEach((c, idx) => {
      if (!state.visible[idx]) return;
      shown++;
      const item = document.createElement('button');
      item.type = 'button';
      item.className = 'case-item' + (idx === state.active ? ' active' : '');
      item.setAttribute('role', 'option');
      item.setAttribute('aria-selected', idx === state.active ? 'true' : 'false');
      item.dataset.index = String(idx);
      const statusDot = c.timed_out ? 'warn' : '';
      item.innerHTML = `
        <img src="${escapeHtml(c.screenshot)}" alt="" loading="lazy">
        <div class="case-meta">
          <div class="case-title">${escapeHtml(c.title)}</div>
          <div class="case-sub">
            <span class="dot ${statusDot}"></span>
            <span>${escapeHtml(c.category)}</span>
            <span>·</span>
            <span>${fmtTime(c.wall_s)}</span>
          </div>
        </div>`;
      item.addEventListener('click', () => {
        selectCase(idx, true);
        el.sidebar.classList.remove('open');
      });
      el.list.appendChild(item);
    });
    if (!shown) {
      const empty = document.createElement('div');
      empty.className = 'case-empty';
      empty.textContent = 'No cases match this filter.';
      el.list.appendChild(empty);
    }
  }

  function renderStats(c) {
    const statusText = c.timed_out ? 'timeout · rendered' : 'completed';
    const renderText = c.render_errors === 0 ? '0 runtime errors' : `${c.render_errors} render errors`;
    const statusVariant = c.timed_out ? 'destructive' : 'secondary';
    const toolErrors = c.tool_errors > 0
      ? `<span class="badge" data-variant="destructive">${fmtNum(c.tool_errors)} tool errors</span>`
      : '';
    el.stats.innerHTML = `
      <span class="badge" data-variant="${statusVariant}">${statusText}</span>
      <span class="badge" data-variant="outline">WebGL · ${renderText}</span>
      <span class="badge" data-variant="outline">${fmtTime(c.wall_s)} wall</span>
      <span class="badge" data-variant="outline">${fmtNum(c.output_tokens)} output tok</span>
      <span class="badge" data-variant="outline">${fmtNum(c.tool_calls)} tool calls</span>${toolErrors}`;
  }

  function selectCase(index, updateHash) {
    if (!cases.length) return;
    if (index < 0) index = 0;
    if (index >= cases.length) index = cases.length - 1;
    state.active = index;
    const c = cases[index];

    el.activeCat.textContent = c.category;
    el.activeTitle.textContent = c.title;
    document.title = `${c.title} · Mistral 5 Nano Demo Cases`;
    el.sourceLink.href = c.source_url;
    el.openLink.href = c.html;
    renderStats(c);

    el.loading.textContent = 'Loading build…';
    el.loading.classList.remove('hidden');
    el.frame.src = c.html;

    el.list.querySelectorAll('.case-item').forEach((node) => {
      const active = Number(node.dataset.index) === index;
      node.classList.toggle('active', active);
      node.setAttribute('aria-selected', active ? 'true' : 'false');
      if (active) node.scrollIntoView({ block: 'nearest' });
    });

    if (updateHash) {
      const hash = '#' + encodeURIComponent(c.case);
      if (location.hash !== hash) history.replaceState(null, '', hash);
    }
  }

  function stepBy(direction) {
    if (!cases.length) return;
    computeVisible();
    if (!visibleCount()) return;
    const target = stepIndex(state.active, direction);
    if (state.visible[target]) selectCase(target, true);
  }

  function applyFilter() {
    computeVisible();
    ensureActiveVisible();
    buildChips();
    buildList();
    if (cases.length) selectCase(state.active, true);
  }

  function caseFromHash() {
    const raw = decodeURIComponent(location.hash.replace(/^#/, ''));
    if (!raw) return -1;
    return cases.findIndex((c) => c.case === raw);
  }

  function openScreenshot() {
    const c = cases[state.active];
    if (!c) return;
    el.shotImg.src = c.screenshot;
    el.shotImg.alt = `${c.title} screenshot`;
    el.shotModal.hidden = false;
  }

  function closeScreenshot() {
    el.shotModal.hidden = true;
    el.shotImg.removeAttribute('src');
  }

  // Events
  el.frame.addEventListener('load', () => {
    el.loading.classList.add('hidden');
  }, { once: false });

  el.search.addEventListener('input', () => {
    state.query = el.search.value;
    applyFilter();
  });

  el.prevBtn.addEventListener('click', () => stepBy(-1));
  el.nextBtn.addEventListener('click', () => stepBy(1));
  el.reloadBtn.addEventListener('click', () => {
    const c = cases[state.active];
    if (c) el.frame.src = c.html;
  });
  el.shotBtn.addEventListener('click', openScreenshot);
  el.shotClose.addEventListener('click', closeScreenshot);
  el.shotModal.addEventListener('click', (event) => {
    if (event.target === el.shotModal) closeScreenshot();
  });
  el.fullBtn.addEventListener('click', () => {
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    } else if (el.stage.requestFullscreen) {
      el.stage.requestFullscreen().catch(() => {});
    }
  });
  el.menuBtn.addEventListener('click', () => el.sidebar.classList.toggle('open'));

  document.addEventListener('keydown', (event) => {
    const tag = (event.target && event.target.tagName || '').toLowerCase();
    const typing = tag === 'input' || tag === 'textarea' || (event.target && event.target.isContentEditable);
    if (event.key === 'Escape') {
      if (!el.shotModal.hidden) closeScreenshot();
      else el.sidebar.classList.remove('open');
      return;
    }
    if (typing) return;
    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      stepBy(-1);
    } else if (event.key === 'ArrowRight') {
      event.preventDefault();
      stepBy(1);
    } else if (event.key === '/') {
      event.preventDefault();
      el.search.focus();
    }
  });

  window.addEventListener('hashchange', () => {
    const idx = caseFromHash();
    if (idx >= 0 && idx !== state.active) {
      computeVisible();
      if (!state.visible[idx]) {
        // A deep link to a case outside the current sidebar filter: clear the filter.
        state.cat = 'All';
        state.query = '';
        el.search.value = '';
        computeVisible();
        buildChips();
        buildList();
      }
      selectCase(idx, false);
      el.sidebar.classList.remove('open');
    }
  });

  // Boot
  (async () => {
    await initWasm();
    computeVisible();
    const fromHash = caseFromHash();
    state.active = fromHash >= 0 ? fromHash : 0;
    buildChips();
    buildList();
    if (cases.length) selectCase(state.active, false);
    // If no hash, write one so the current view is linkable.
    if (cases.length && !location.hash) {
      history.replaceState(null, '', '#' + encodeURIComponent(cases[state.active].case));
    }
  })();
})();
