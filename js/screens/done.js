/* 알림 완료 */
FC.screens.done = (() => {
  const { store, ui, icon, esc } = FC;

  const view = (id) => {
    const item = store.find(id);
    const { report } = item;
    const targets = report.notify && report.targets.length ? report.targets.join(', ') : '요청 안 함';
    const rows = [['알린 시각', report.at], ['처리 방법', report.type], ['확인 요청', targets], ['상태', '확인 기다리는 중']];
    return `
      <header class="header"><div class="header__title header__title--center">다 했어요</div></header>
      <div class="body body--done">
        <div class="done-hero">
          <div class="done-hero__ring">${FC.mascot('usagi', 96)}</div>
          <div><h1 tabindex="-1">가족에게 알렸어요!</h1><p>잘했어요 👏<br>확인이 끝나면 완료되거나 다시 부탁이 와요.</p></div>
        </div>
        <section class="panel done-card">
          <div class="card__top"><span class="card__id">${item.id}</span>${ui.StatusBadge(item.status)}</div>
          <div class="done-card__title">${esc(item.title)}</div>
          <dl class="info">${rows.map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>
        </section>
      </div>
      <div class="cta-bar">
        <a class="btn btn--primary" href="#/list">${icon('issues', 20, 2)}목록으로 돌아가기</a>
        <a class="btn btn--text" href="#/issue/${id}">알린 내용 보기</a>
      </div>`;
  };

  return { title: '알림 완료', view, actions: {} };
})();
