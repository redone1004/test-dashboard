/* 내 할 일: 내가 받은 부탁 + 내가 한 부탁 */
FC.screens.mine = (() => {
  const { store, ui } = FC;

  const group = (title, items, emptyText) => `
    <section class="section">
      <h2 class="section__title">${title} <span class="hint">${items.length}건</span></h2>
      ${items.length ? `<div class="card-list">${items.map(ui.IssueCard).join('')}</div>` : `<div class="panel prose hint">${emptyText}</div>`}
    </section>`;

  const view = () => {
    const role = FC.role.get();
    const info = FC.role.INFO[role];
    const loading = !store.state.items;
    return `
      <header class="header"><h1 class="header__title" tabindex="-1">내 할 일</h1></header>
      <div class="body">
        <div class="hero">${FC.mascot(info.mascot, 54, info.crown)}<p><b>${role}의 할 일</b><br>${loading ? '불러오는 중…' : `남은 일이 ${store.mine().length}개 있어요`}</p></div>
        ${loading ? '' : group('내가 해야 할 일', store.mine(), '지금 해야 할 일이 없어요. 푹 쉬세요!')}
        ${loading ? '' : group('내가 부탁한 일', store.requested(), '내가 부탁한 일이 없어요.')}
      </div>
      ${ui.TabBar('mine')}`;
  };

  return { title: '내 할 일', view, actions: {} };
})();
