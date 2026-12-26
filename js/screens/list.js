/* 지적 목록 (+ 불러오기·빈 상태) */
FC.screens.list = (() => {
  const { store, ui, icon, esc } = FC;
  const CHIPS = ['all', '접수', '대응중', '완료보고', '반려'];
  const EMPTY_TITLE = {
    all: '해당하는 지적이 없습니다', pending: '미처리 지적이 없습니다', soon: '기한이 임박한 지적이 없습니다',
    done: '오늘 완료한 지적이 없습니다', '접수': '접수된 지적이 없습니다', '대응중': '대응 중인 지적이 없습니다',
    '완료보고': '완료보고한 지적이 없습니다', '반려': '반려된 지적이 없습니다',
  };

  const empty = (title, text, button = '') => `
    <div class="empty">
      <div class="empty__icon">${icon('issuesDone', 44, 1.5)}</div>
      <div><h2>${title}</h2><p>${text}</p></div>
      ${button}
    </div>`;

  const content = (shown) => {
    const { items, error, list } = store.state;
    if (error) return empty('데이터를 불러오지 못했습니다', esc(FC.errorMessage(error)));
    if (!items) return empty('불러오는 중…', '연결이 오래 걸리면 인터넷 상태를 확인해 주세요.');
    if (!items.length) {
      return empty('등록된 지적이 없습니다', '첫 번째 지적을 등록해 보세요.',
        `<a class="btn btn--outline" href="#/new">${icon('plus', 18, 2)}지적 등록</a>`);
    }
    if (shown.length) return `<div class="card-list">${shown.map(ui.IssueCard).join('')}</div>`;
    return empty(EMPTY_TITLE[list.filter], '선택한 조건에 해당하는 지적이 없어요.<br>필터를 바꾸거나 전체 목록을 확인해 보세요.',
      `<button type="button" class="btn btn--outline" data-action="reset" data-key="reset">${icon('reset', 18, 2)}필터 초기화</button>`);
  };

  const view = () => {
    const { list } = store.state;
    const items = store.state.items || [];
    const count = (filter) => items.filter((x) => store.matches(x, filter)).length;
    const shown = store.visibleItems();

    const tiles = [['pending', '미처리', 'pending'], ['soon', '기한 임박', 'clock'], ['done', '오늘 완료', 'check']]
      .map(([key, label, ic]) => `
        <button type="button" class="tile tile--${key}" aria-pressed="${list.filter === key}" data-action="tile" data-value="${key}" data-key="tile-${key}">
          <span class="tile__value">${icon(ic, 18, 2)}${count(key)}</span><span class="tile__label">${label}</span>
        </button>`).join('');

    const chips = CHIPS.map((key) => ui.FilterChip({
      label: key === 'all' ? '전체' : key, value: key, selected: list.filter === key, count: count(key), action: 'chip',
    })).join('');

    const tab = (label, ic, current) => `
      <button type="button" ${current ? 'aria-current="page"' : 'data-action="todo"'}>${icon(ic, 24, current ? 2 : 1.75)}${label}</button>`;

    return `
      <header class="header">
        <h1 class="header__title" tabindex="-1">지적 목록</h1>
        <a class="icon-btn" href="#/new" aria-label="지적 등록">${icon('plus')}</a>
        <button type="button" class="icon-btn" aria-label="검색" data-action="todo">${icon('search')}</button>
        <button type="button" class="icon-btn" aria-label="알림" data-action="todo">${icon('bell')}</button>
      </header>
      <div class="body">
        <div class="tiles">${tiles}</div>
        <div class="chips-scroll">${chips}</div>
        <div class="toolbar">
          <span class="toolbar__count" aria-live="polite">총 <b>${shown.length}</b>건</span>
          <button type="button" data-action="trade" data-key="trade">공종 · ${list.trade}${icon('chevronDown', 18, 2)}</button>
          <button type="button" data-action="sort" data-key="sort">${icon('sort', 18, 2)}${list.sort === 'due' ? '기한순' : '긴급순'}</button>
        </div>
        ${content(shown)}
      </div>
      <nav class="tabbar" aria-label="하단 탭">
        ${tab('지적', 'issues', true)}${tab('내 작업', 'tasks')}${tab('알림', 'bell')}${tab('마이', 'user')}
      </nav>`;
  };

  const actions = {
    /* 타일: 다시 탭하면 해제 */
    tile(el) {
      const { list } = store.state;
      list.filter = list.filter === el.dataset.value ? 'all' : el.dataset.value;
    },
    chip(el) { store.state.list.filter = el.dataset.value; },
    trade() {
      const trades = ['전체', ...FC.TRADES];
      const { list } = store.state;
      list.trade = trades[(trades.indexOf(list.trade) + 1) % trades.length];
    },
    sort() {
      const { list } = store.state;
      list.sort = list.sort === 'due' ? 'urgent' : 'due';
    },
    reset() { Object.assign(store.state.list, { filter: 'all', trade: '전체' }); },
  };

  return { title: '지적 목록', view, actions };
})();
