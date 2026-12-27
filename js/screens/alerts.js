/* 알림: 내가 받는 사람이거나 요청자인 글에 생긴 소식 */
FC.screens.alerts = (() => {
  const { store, ui, icon, esc } = FC;

  const KIND = {
    received: ['새 부탁이 왔어요', 'plus', 'gray'],
    started: ['부탁을 시작했어요', 'play', 'blue'],
    reported: ['다 했다고 알렸어요', 'report', 'amber'],
    closed: ['확인이 끝났어요', 'closed', 'green'],
    rejected: ['다시 부탁이 왔어요', 'rejected', 'red'],
    comment: ['한마디가 왔어요', 'chat', 'gray'],
  };

  const view = () => {
    const seen = FC.role.seen();
    const list = store.state.items ? store.alerts() : [];
    const rows = list.map(({ item, h }) => {
      const [label, ic, tone] = KIND[h.type] || KIND.comment;
      const fresh = h.at > seen;
      return `
        <a class="alert${fresh ? ' is-new' : ''}" href="#/issue/${item.id}">
          <span class="timeline__dot tone-${tone}">${icon(ic, 14, 2)}</span>
          <span class="alert__text">
            <b>${esc(item.title)}</b>
            <span>${h.type === 'comment' ? esc(h.text) : `${h.by ? `${esc(h.by)}: ` : ''}${label}`}</span>
          </span>
          <span class="alert__time">${esc(h.time)}</span>
        </a>`;
    }).join('');
    return `
      <header class="header"><h1 class="header__title" tabindex="-1">알림</h1></header>
      <div class="body">
        ${rows
          ? `<div class="panel alert-list">${rows}</div>`
          : `<div class="empty"><div class="empty__icon">${FC.mascot('hachiware', 88)}</div><div><h2>새 소식이 없어요</h2><p>가족의 부탁이나 답이 오면 여기에 보여요.</p></div></div>`}
      </div>
      ${ui.TabBar('alerts')}`;
  };

  /* 화면을 연 시점까지 읽은 걸로 처리 */
  const mount = () => FC.role.markSeen();

  return { title: '알림', view, actions: {}, mount };
})();
