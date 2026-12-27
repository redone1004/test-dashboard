/* 해시 라우터 + 이벤트 위임. #/list, #/new, #/issue/:id, #/report/:id, #/done/:id */
FC.app = (() => {
  const { store, screens } = FC;
  const root = document.getElementById('app');
  const toastEl = document.getElementById('toast');
  const ROUTES = { list: 'list', new: 'new', issue: 'detail', report: 'report', done: 'done', mine: 'mine', alerts: 'alerts', me: 'me', role: 'role' };
  const PLAIN = ['list', 'new', 'mine', 'alerts', 'me', 'role']; // id가 필요 없는 화면
  let current = null; // { name, id, screen }
  let toastTimer;
  let composing = false; // 한글 조합 중
  let stale = false;     // 조합이 끝나면 다시 그려야 함

  function parseRoute() {
    const [, page = 'list', id] = location.hash.split('/');
    const name = ROUTES[page];
    if (!name) return { redirect: '#/list' };
    /* 역할을 고르기 전에는 역할 선택 화면만 보여줌 */
    if (!FC.role.get() && name !== 'role') return { redirect: '#/role' };
    if (PLAIN.includes(name)) return { name };
    /* 데이터가 오기 전에는 목록(불러오는 중)을 보여주고, 도착하면 원래 화면으로 전환 */
    if (!store.state.items) return { name: 'list' };
    const item = store.find(id);
    if (!item) return { redirect: '#/list' };
    if (name === 'report' && !store.canReport(item)) return { redirect: `#/issue/${id}` };
    if (name === 'done' && !item.report) return { redirect: `#/issue/${id}` };
    return { name, id };
  }

  /* 다시 그려도 스크롤과 포커스를 유지 */
  function snapshot() {
    const scroll = (sel, prop) => root.querySelector(sel)?.[prop] || 0;
    return {
      top: scroll('.body', 'scrollTop'),
      chips: scroll('.chips-scroll', 'scrollLeft'),
      gallery: scroll('.gallery', 'scrollLeft'),
      key: document.activeElement?.dataset?.key,
    };
  }

  function restore({ top, chips, gallery, key }) {
    const set = (sel, prop, value) => { const el = root.querySelector(sel); if (el) el[prop] = value; };
    set('.body', 'scrollTop', top);
    set('.chips-scroll', 'scrollLeft', chips);
    set('.gallery', 'scrollLeft', gallery);
    if (key) root.querySelector(`[data-key="${CSS.escape(key)}"]`)?.focus({ preventScroll: true });
    revealSelectedChip();
  }

  /* 선택한 상태 칩이 가장자리에 잘리면 가로 스크롤만 옮김 */
  function revealSelectedChip() {
    const chip = root.querySelector('.chips-scroll .is-selected');
    if (!chip) return;
    const track = chip.parentElement;
    const box = track.getBoundingClientRect();
    const rect = chip.getBoundingClientRect();
    if (rect.right > box.right - 16) track.scrollLeft += rect.right - box.right + 16;
    else if (rect.left < box.left + 16) track.scrollLeft -= box.left + 16 - rect.left;
  }

  function paint(keep) {
    root.innerHTML = current.screen.view(current.id);
    current.screen.mount?.(root, current.id);
    if (keep) restore(keep);
  }

  const rerender = () => paint(snapshot());
  const context = () => ({ id: current.id, root, rerender });

  function render() {
    const route = parseRoute();
    if (route.redirect) return go(route.redirect, { replace: true });
    const previous = current;
    if (previous?.name === 'list') {
      const keep = snapshot();
      Object.assign(store.state.list, { scrollTop: keep.top, chipsLeft: keep.chips });
    }
    current = { ...route, screen: screens[route.name] };
    paint();
    document.title = `${current.screen.title} · 우리 가족 부탁함`;
    if (current.name === 'list') {
      restore({ top: store.state.list.scrollTop, chips: store.state.list.chipsLeft, gallery: 0 });
    }
    if (previous) root.querySelector('h1')?.focus({ preventScroll: true });
  }

  function go(hash, { replace = false } = {}) {
    if (replace) {
      history.replaceState(null, '', hash);
      render();
    } else {
      location.hash = hash;
    }
  }

  /* 서버 데이터가 바뀌었을 때. 입력 화면(등록·완료보고)은 화면이 바뀌는 경우에만 다시 그림 */
  function refresh() {
    if (store.state.busy) return;
    if (composing) { stale = true; return; }
    const route = parseRoute();
    if (route.redirect || route.name !== current.name || route.id !== current.id) return render();
    if (current.name !== 'report' && current.name !== 'new') rerender();
  }

  /* 저장 작업: 중복 실행을 막고, 실패하면 이유를 알림 */
  async function save(task, ctx, done) {
    if (store.state.busy) return;
    store.state.busy = true;
    const from = current;
    ctx.rerender();
    try {
      const result = await task();
      store.state.busy = false;
      if (current === from) done(result);
    } catch (error) {
      console.error(error);
      store.state.busy = false;
      toast(FC.errorMessage(error));
    }
    if (current === from && !parseRoute().redirect) rerender();
    else refresh();
  }

  function toast(message) {
    toastEl.textContent = message;
    toastEl.style.whiteSpace = 'pre-line';
    toastEl.classList.add('is-visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('is-visible'), 2400);
  }

  /* 액션이 false를 반환하면 다시 그리지 않음 */
  function run(el) {
    const name = el.dataset.action;
    if (name === 'todo') return toast('준비 중인 기능이에요.');
    const action = current.screen.actions[name];
    if (action && action(el, context()) !== false) rerender();
  }

  root.addEventListener('click', (e) => {
    const el = e.target.closest('[data-action]');
    if (el && el.tagName !== 'FORM') run(el);
  });
  root.addEventListener('submit', (e) => {
    e.preventDefault();
    run(e.target);
  });
  const forward = (handler) => (e) => {
    if (e.target.dataset.field) current.screen[handler]?.(e.target, context());
  };
  root.addEventListener('input', (e) => {
    if (e.target.type !== 'file' && e.target.type !== 'checkbox') forward('onInput')(e);
  });
  root.addEventListener('change', (e) => {
    if (e.target.type === 'file' || e.target.type === 'checkbox') forward('onInput')(e);
  });
  root.addEventListener('focusout', forward('onBlur'));

  /* 라디오 그룹은 방향키로 이동 */
  root.addEventListener('keydown', (e) => {
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (!step || e.target.getAttribute('role') !== 'radio') return;
    e.preventDefault();
    const radios = [...e.target.parentElement.querySelectorAll('[role="radio"]')];
    const next = radios[(radios.indexOf(e.target) + step + radios.length) % radios.length];
    next.focus();
    next.click();
  });

  root.addEventListener('compositionstart', () => { composing = true; });
  root.addEventListener('compositionend', () => {
    composing = false;
    if (stale) { stale = false; setTimeout(refresh); }
  });

  const theme = new URLSearchParams(location.search).get('theme');
  if (theme === 'dark' || theme === 'light') document.documentElement.dataset.theme = theme;

  window.addEventListener('hashchange', render);
  render();
  FC.db.connect(
    (docs) => { store.setItems(docs); refresh(); },
    (error) => { console.error(error); store.state.error = error; refresh(); },
  );

  return { go, toast, refresh, save };
})();
