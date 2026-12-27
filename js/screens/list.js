/* 부탁 목록 (+ 불러오기·빈 상태) */
FC.screens.list = (() => {
  const { store, ui, icon, esc } = FC;
  const CHIPS = ['all', '접수', '대응중', '완료보고', '반려'];
  const EMPTY_TITLE = {
    all: '해당하는 부탁이 없어요', pending: '남은 부탁이 없어요', soon: '기한이 다가오는 부탁이 없어요',
    done: '오늘 끝낸 부탁이 없어요', '접수': '새로 들어온 부탁이 없어요', '대응중': '하는 중인 부탁이 없어요',
    '완료보고': '다 했다고 알린 부탁이 없어요', '반려': '다시 부탁한 일이 없어요',
  };

  const empty = (title, text, button = '') => `
    <div class="empty">
      <div class="empty__icon">${FC.mascot('chiikawa', 88)}</div>
      <div><h2>${title}</h2><p>${text}</p></div>
      ${button}
    </div>`;

  const content = (shown) => {
    const { items, error, list } = store.state;
    if (error) return empty('데이터를 불러오지 못했어요', esc(FC.errorMessage(error)));
    if (!items) return empty('불러오는 중…', '연결이 오래 걸리면 인터넷 상태를 확인해 주세요.');
    if (!items.length) {
      return empty('아직 부탁이 없어요', '가족에게 첫 번째 부탁을 해 보세요.',
        `<a class="btn btn--outline" href="#/new">${icon('plus', 18, 2)}부탁하기</a>`);
    }
    if (shown.length) {
      /* 관리자 모드(왕)일 때만 카드마다 삭제 버튼 */
      const admin = FC.role.isAdmin();
      const card = (x) => (admin
        ? `<div class="card-wrap">${ui.IssueCard(x)}<button type="button" class="card__delete" data-action="del" data-value="${x.id}" aria-label="${esc(x.title)} 삭제">${icon('trash', 18, 2)}</button></div>`
        : ui.IssueCard(x));
      return `<div class="card-list">${shown.map(card).join('')}</div>`;
    }
    return empty(EMPTY_TITLE[list.filter], '선택한 조건에 맞는 부탁이 없어요.<br>필터를 바꾸거나 전체 목록을 확인해 보세요.',
      `<button type="button" class="btn btn--outline" data-action="reset" data-key="reset">${icon('reset', 18, 2)}필터 초기화</button>`);
  };

  const view = () => {
    const { list } = store.state;
    const items = store.state.items || [];
    const count = (filter) => items.filter((x) => store.matches(x, filter)).length;
    const shown = store.visibleItems();

    const tiles = [['pending', '남은 부탁', 'pending'], ['soon', '곧 기한', 'clock'], ['done', '오늘 끝냄', 'check']]
      .map(([key, label, ic]) => `
        <button type="button" class="tile tile--${key}" aria-pressed="${list.filter === key}" data-action="tile" data-value="${key}" data-key="tile-${key}">
          <span class="tile__value">${icon(ic, 18, 2)}${count(key)}</span><span class="tile__label">${label}</span>
        </button>`).join('');

    const chips = CHIPS.map((key) => ui.FilterChip({
      label: key === 'all' ? '전체' : FC.statusLabel(key), value: key, selected: list.filter === key, count: count(key), action: 'chip',
    })).join('');

    return `
      <header class="header">
        <h1 class="header__title" tabindex="-1">우리 가족 부탁함</h1>
        <a class="icon-btn" href="#/new" aria-label="부탁하기">${icon('plus')}</a>
        <button type="button" class="icon-btn" aria-label="검색" data-action="todo">${icon('search')}</button>
        <button type="button" class="icon-btn" aria-label="알림" data-action="todo">${icon('bell')}</button>
      </header>
      <div class="body">
        <div class="hero">
          <div class="hero__mascots">${FC.mascot('chiikawa', 54)}${FC.mascot('hachiware', 54)}${FC.mascot('usagi', 54)}</div>
          <p>오늘도 서로 도와요!<br><b>필요한 걸 부탁해 보세요</b></p>
        </div>
        <div class="tiles">${tiles}</div>
        <div class="chips-scroll">${chips}</div>
        <div class="toolbar">
          <span class="toolbar__count" aria-live="polite">총 <b>${shown.length}</b>건</span>
          <button type="button" data-action="trade" data-key="trade">받는 사람 · ${list.trade}${icon('chevronDown', 18, 2)}</button>
          <button type="button" data-action="sort" data-key="sort">${icon('sort', 18, 2)}${list.sort === 'due' ? '기한순' : '긴급순'}</button>
        </div>
        ${content(shown)}
      </div>
      ${ui.TabBar('list')}`;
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
    del(el, context) {
      const item = store.find(el.dataset.value);
      if (!item || !window.confirm(`"${item.title}" 글을 삭제할까요?\n삭제하면 되돌릴 수 없어요.`)) return false;
      FC.app.save(() => store.deleteIssue(item.id), context, () => FC.app.toast('삭제했어요.'));
      return false;
    },
  };

  return { title: '부탁 목록', view, actions };
})();
