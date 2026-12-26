/* 제출 완료 */
FC.screens.done = (() => {
  const { store, ui, icon, esc } = FC;

  const view = (id) => {
    const item = store.find(id);
    const { report } = item;
    const targets = report.notify && report.targets.length
      ? report.targets.map((t) => (t === '감리' && item.who.endsWith('감리') ? `감리 · ${item.who.split(' ')[0]}` : t)).join(', ')
      : '요청 안 함';
    const rows = [['제출 시각', report.at], ['조치 유형', report.type], ['확인 요청', targets], ['상태', '현장 확인 대기']];
    return `
      <header class="header"><div class="header__title header__title--center">완료보고</div></header>
      <div class="body body--done">
        <div class="done-hero">
          <div class="done-hero__ring"><div class="done-hero__check">${icon('check', 36, 3)}</div></div>
          <div><h1 tabindex="-1">현장에 전달되었습니다</h1><p>완료보고가 제출되었습니다.<br>현장 확인 후 종결 또는 반려됩니다.</p></div>
        </div>
        <section class="panel done-card">
          <div class="card__top"><span class="card__id">${item.id}</span>${ui.StatusBadge(item.status)}</div>
          <div class="done-card__title">${esc(item.title)}</div>
          <dl class="info">${rows.map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>
        </section>
      </div>
      <div class="cta-bar">
        <a class="btn btn--primary" href="#/list">${icon('issues', 20, 2)}목록으로 돌아가기</a>
        <a class="btn btn--text" href="#/issue/${id}">제출 내용 보기</a>
      </div>`;
  };

  return { title: '제출 완료', view, actions: {} };
})();
