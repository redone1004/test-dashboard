/* 부탁 상세 */
FC.screens.detail = (() => {
  const { store, ui, icon, esc } = FC;

  const EVENTS = {
    received: ['부탁 도착', 'check', 'gray'],
    comment: ['한마디', 'chat', 'gray'],
    started: ['시작했어요', 'play', 'blue'],
    reported: ['다 했어요', 'report', 'amber'],
    closed: ['확인 완료', 'closed', 'green'],
    rejected: ['다시 부탁', 'rejected', 'red'],
  };
  const loading = new Set();

  const gallery = (item) => {
    if (!item.photoCount) return '';
    const photos = store.state.photos[item.id];
    if (!photos) return '<div class="panel prose hint">사진을 불러오는 중…</div>';
    const list = Object.keys(photos).filter((k) => k.startsWith('site-')).sort().map((k) => photos[k]);
    return `
      <div class="section">
        <div class="gallery" data-key="gallery" tabindex="0" aria-label="사진 ${list.length}장">
          ${list.map((src, i) => `
            <figure class="photo">
              <img src="${esc(src)}" alt="사진 ${i + 1}" draggable="false">
              <figcaption class="photo__caption">${i + 1} / ${list.length}</figcaption>
            </figure>`).join('')}
        </div>
        ${list.length > 1 ? `<div class="hint" style="text-align:center">옆으로 밀어 사진 ${list.length}장 보기</div>` : ''}
      </div>`;
  };

  const rows = (pairs) => `<dl class="panel info">${pairs.map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v || '-')}</dd></div>`).join('')}</dl>`;

  const info = (item) => rows([
    ['받는 사람', item.trade],
    ['요청자', item.who],
    ['처리 기한', `${item.due.replace(/-/g, '.')}(${store.weekday(item.due)})`],
    ['등록일', `${item.regDate.replace(/-/g, '.')}(${store.weekday(item.regDate)}) ${item.regTime}`],
  ]);

  const reportSection = (item) => {
    const { report } = item;
    const photos = store.state.photos[item.id] || {};
    const shots = [['action', '행동 사진'], ['before', '하기 전'], ['after', '한 후']].filter(([k]) => photos[k]);
    return `<section class="section"><h2 class="section__title">다 했어요 알림</h2>
      ${rows([
        ['처리 방법', report.type],
        ...(report.text ? [['처리 내용', report.text]] : []),
        [report.type === '일정 바꿔줘요' ? '바꿀 날짜' : '완료 날짜', report.date.replace(/-/g, '.')],
      ])}
      ${shots.length ? `<div class="shots">${shots.map(([k, label]) => `<div class="shot"><img src="${esc(photos[k])}" alt="${label} 사진"><span class="shot__label">${label}</span></div>`).join('')}</div>` : ''}
    </section>`;
  };

  const cta = (item) => {
    const inquire = `<button type="button" class="btn btn--secondary" data-action="inquire">${icon('chat', 20)}물어보기</button>`;
    let main = '';
    if (item.status === '접수') {
      main = store.state.busy
        ? '<button type="button" class="btn" disabled>저장 중…</button>'
        : `<button type="button" class="btn btn--primary" data-action="start" data-key="primary">${icon('play', 20, 2)}시작할게요</button>`;
    } else if (store.canReport(item)) {
      main = `<a class="btn btn--primary" href="#/report/${item.id}" data-key="primary">${icon('report', 20, 2)}다 했어요</a>`;
    } else if (store.canConfirm(item)) {
      if (store.state.busy) return ui.BottomCtaBar({ row: '<button type="button" class="btn" disabled>저장 중…</button>' });
      return ui.BottomCtaBar({ row: `<button type="button" class="btn btn--secondary" data-action="reject" data-key="reject">${icon('rejected', 20, 2)}다시 부탁</button>
        <button type="button" class="btn btn--primary" data-action="accept" data-key="primary">${icon('closed', 20, 2)}확인 완료</button>` });
    } else if (item.status === '완료보고') {
      main = '<button type="button" class="btn" disabled>확인 기다리는 중</button>';
    }
    return ui.BottomCtaBar({ row: inquire + main });
  };

  const view = (id) => {
    const item = store.find(id);
    const history = [...item.history].sort((a, b) => a.at - b.at);
    return `
      <header class="header">
        <a class="icon-btn" href="#/list" aria-label="목록으로 돌아가기">${icon('chevronLeft')}</a>
        <div class="header__title header__title--center" style="font-size:16px">${item.id}</div>
        ${FC.role.isAdmin()
          ? `<button type="button" class="icon-btn" style="color:var(--red)" aria-label="이 글 삭제" data-action="remove" data-key="remove">${icon('trash', 24, 2)}</button>`
          : `<button type="button" class="icon-btn" aria-label="더보기" data-action="todo">${icon('more', 24, 3)}</button>`}
      </header>
      <div class="body">
        <div class="detail-head">
          <h1 tabindex="-1">${esc(item.title)}</h1>
          <div class="badge-row">${ui.StatusBadge(item.status)}${ui.PriorityLabel(item.priority, { pill: true })}${ui.DdayPill(item, { withDate: true })}</div>
        </div>
        ${gallery(item)}
        ${info(item)}
        <section class="section">
          <h2 class="section__title">부탁 내용</h2>
          <div class="panel prose"><p style="white-space:pre-line">${esc(item.desc)}</p></div>
        </section>
        ${item.report ? reportSection(item) : ''}
        <section class="section">
          <h2 class="section__title">진행 기록</h2>
          <ol class="panel timeline">
            ${history.map((h) => {
              const [title, ic, tone] = EVENTS[h.type] || EVENTS.comment;
              return `<li>
                <div class="timeline__rail"><span class="timeline__dot tone-${tone}">${icon(ic, 14, 2)}</span><span class="timeline__line"></span></div>
                <div class="timeline__body">
                  <div class="timeline__head"><b>${title}</b><span>${esc(h.time)}</span></div>
                  <div class="timeline__text">${esc(h.text)}</div>
                </div>
              </li>`;
            }).join('')}
          </ol>
          <form class="comment" data-action="comment">
            <label class="sr-only" for="comment">한마디 입력</label>
            <input id="comment" class="field__input" data-field="comment" data-key="comment" placeholder="한마디 남기기" autocomplete="off" maxlength="500" value="${esc(store.state.comments[id] || '')}">
            <button type="submit" aria-label="한마디 보내기">${icon('send', 22, 2)}</button>
          </form>
        </section>
      </div>
      ${cta(item)}`;
  };

  const actions = {
    start(el, context) {
      FC.app.save(() => store.startWork(context.id), context, (ok) => {
        FC.app.toast(ok ? '시작했어요! 상태가 "하는 중"으로 바뀌었어요.' : '이미 상태가 바뀐 부탁이에요.');
      });
      return false;
    },
    accept(el, context) {
      FC.app.save(() => store.review(context.id, true), context, (ok) => {
        FC.app.toast(ok ? '확인 완료! 고마운 마음을 전했어요.' : '이미 상태가 바뀐 부탁이에요.');
      });
      return false;
    },
    reject(el, context) {
      const reason = window.prompt('다시 부탁하는 이유를 적어 주세요 (비워도 돼요)');
      if (reason === null) return false;
      FC.app.save(() => store.review(context.id, false, reason.trim().slice(0, 100)), context, (ok) => {
        FC.app.toast(ok ? '다시 부탁했어요.' : '이미 상태가 바뀐 부탁이에요.');
      });
      return false;
    },
    remove(el, context) {
      const item = store.find(context.id);
      if (!item || !window.confirm(`"${item.title}" 글을 삭제할까요?\n삭제하면 되돌릴 수 없어요.`)) return false;
      FC.app.save(() => store.deleteIssue(item.id), context, () => {
        FC.app.toast('삭제했어요.');
        FC.app.go('#/list', { replace: true });
      });
      return false;
    },
    inquire(el, { root }) {
      root.querySelector('#comment').focus();
      FC.app.toast('궁금한 내용을 한마디로 남겨 주세요.');
      return false;
    },
    comment(el, { id, root }) {
      const text = (store.state.comments[id] || '').trim();
      if (!text) return false;
      delete store.state.comments[id];
      root.querySelector('#comment').value = '';
      store.addComment(id, text).catch((error) => {
        store.state.comments[id] = text;
        FC.app.toast(FC.errorMessage(error));
        FC.app.refresh();
      });
      return false;
    },
  };

  const onInput = (el, { id }) => {
    if (el.dataset.field === 'comment') store.state.comments[id] = el.value;
  };

  /* 사진은 상세 화면을 열 때만 불러옴. 터치 스와이프는 기본 스크롤, 마우스는 드래그 */
  const mount = (root, id) => {
    const item = store.find(id);
    if ((item.photoCount || item.report) && !store.state.photos[id] && !loading.has(id)) {
      loading.add(id);
      store.loadPhotos(id)
        .then(() => FC.app.refresh())
        .catch((error) => FC.app.toast(FC.errorMessage(error)))
        .finally(() => loading.delete(id));
    }
    const track = root.querySelector('.gallery');
    if (!track) return;
    let start = null;
    track.addEventListener('pointerdown', (e) => {
      if (e.pointerType !== 'mouse' || e.button !== 0) return;
      start = { x: e.clientX, left: track.scrollLeft };
      track.setPointerCapture(e.pointerId);
      track.classList.add('is-dragging');
    });
    track.addEventListener('pointermove', (e) => {
      if (start) track.scrollLeft = start.left - (e.clientX - start.x);
    });
    const end = (e) => {
      if (!start) return;
      const moved = e.clientX - start.x;
      const step = track.firstElementChild.offsetWidth + 8;
      const from = Math.round(start.left / step);
      const to = Math.abs(moved) > 40 ? from - Math.sign(moved) : from;
      start = null;
      track.classList.remove('is-dragging');
      track.scrollTo({ left: to * step, behavior: 'smooth' });
    };
    track.addEventListener('pointerup', end);
    track.addEventListener('pointercancel', end);
  };

  return { title: '부탁 상세', view, actions, onInput, mount };
})();
