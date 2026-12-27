/* 마이: 내 역할, 역할 바꾸기, 관리자 모드(왕) */
FC.screens.me = (() => {
  const { store, ui, icon } = FC;

  const view = () => {
    const role = FC.role.get();
    const info = FC.role.INFO[role];
    const items = store.state.items;
    const asked = items ? items.filter((x) => x.who === role).length : '-';
    const todo = items ? store.mine().length : '-';
    const done = items ? items.filter((x) => x.trade === role && x.status === '종결').length : '-';

    const admin = FC.role.isKing() ? `
      <section class="panel form-section">
        <div class="switch-row">
          <div><h2>${icon('shield', 18, 2)} 관리자 모드</h2><p>켜면 필요 없는 글을 삭제할 수 있어요. 목록의 카드마다 휴지통이 생기고, 글 화면 오른쪽 위에도 나와요.</p></div>
          ${ui.Toggle({ checked: FC.role.isAdmin(), label: '관리자 모드', action: 'admin' })}
        </div>
      </section>` : '';

    return `
      <header class="header"><h1 class="header__title" tabindex="-1">마이</h1></header>
      <div class="body">
        <section class="panel profile">
          ${FC.mascot(info.mascot, 96, info.crown)}
          <div class="profile__name">${role}</div>
          <div class="profile__sub">${info.text}${FC.role.isAdmin() ? ' · 관리자 모드 켜짐' : ''}</div>
          <a class="btn btn--outline" href="#/role">${icon('reset', 18, 2)}역할 바꾸기</a>
        </section>
        <div class="tiles">
          <div class="tile"><span class="tile__value">${asked}</span><span class="tile__label">내가 부탁</span></div>
          <div class="tile"><span class="tile__value">${todo}</span><span class="tile__label">남은 할 일</span></div>
          <div class="tile tile--done"><span class="tile__value">${done}</span><span class="tile__label">끝낸 일</span></div>
        </div>
        ${admin}
        <p class="hint" style="text-align:center">이 휴대폰에는 "${role}"로 저장되어 있어요.</p>
      </div>
      ${ui.TabBar('me')}`;
  };

  const actions = {
    admin() {
      const on = !FC.role.isAdmin();
      FC.role.setAdmin(on);
      FC.app.toast(on ? '관리자 모드를 켰어요. 글을 삭제할 수 있어요.' : '관리자 모드를 껐어요.');
    },
  };

  return { title: '마이', view, actions };
})();
