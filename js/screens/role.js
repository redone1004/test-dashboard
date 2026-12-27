/* 역할 선택: 처음 한 번 고르면 이 기기에 저장되어 다음부터 자동 적용 */
FC.screens.role = (() => {
  const { icon } = FC;

  const view = () => {
    const current = FC.role.get();
    const cards = FC.TRADES.map((role) => {
      const info = FC.role.INFO[role];
      return `
        <button type="button" class="role-card${role === current ? ' is-current' : ''}" data-action="pick" data-value="${role}" data-key="role-${role}">
          ${FC.mascot(info.mascot, 72, info.crown)}
          <span class="role-card__text"><b>${role}</b><span>${info.text}</span></span>
          ${role === current ? `<span class="role-card__now">${icon('check', 16, 3)}지금 나</span>` : ''}
        </button>`;
    }).join('');
    return `
      <header class="header">
        ${current ? `<a class="icon-btn" href="#/me" aria-label="돌아가기">${icon('chevronLeft')}</a>` : '<span class="icon-btn" aria-hidden="true"></span>'}
        <h1 class="header__title header__title--center" tabindex="-1">${current ? '역할 바꾸기' : '누구세요?'}</h1>
        <span class="icon-btn" aria-hidden="true"></span>
      </header>
      <div class="body">
        <p class="role-intro">${current ? '다른 역할로 바꿀 수 있어요.' : '처음 한 번만 골라 주세요.<br>이 휴대폰에 기억해 두고, 다음부터는 자동으로 들어와요!'}</p>
        <div class="role-list">${cards}</div>
      </div>`;
  };

  const actions = {
    pick(el) {
      FC.role.set(el.dataset.value);
      FC.app.toast(`${el.dataset.value}(으)로 시작할게요!`);
      FC.app.go('#/list', { replace: true });
      return false;
    },
  };

  return { title: '역할 선택', view, actions };
})();
