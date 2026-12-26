/* 지적 상세 */
FC.screens.detail = (() => {
  const { store, ui, icon, esc } = FC;

  const EVENTS = {
    received: ['접수', 'check', 'gray'],
    comment: ['코멘트', 'chat', 'gray'],
    started: ['대응 시작', 'play', 'blue'],
    reported: ['완료보고', 'report', 'amber'],
    closed: ['종결', 'closed', 'green'],
    rejected: ['반려', 'rejected', 'red'],
  };
  const loading = new Set();

  const gallery = (item) => {
    if (!item.photoCount) return '';
    const photos = store.state.photos[item.id];
    if (!photos) return '<div class="panel prose hint">사진을 불러오는 중…</div>';
    const list = Object.keys(photos).filter((k) => k.startsWith('site-')).sort().map((k) => photos[k]);
    return `
      <div class="section">
        <div class="gallery" data-key="gallery" tabindex="0" aria-label="현장 사진 ${list.length}장">
          ${list.map((src, i) => `
            <figure class="photo">
              <img src="${esc(src)}" alt="현장 사진 ${i + 1}" draggable="false">
              <figcaption class="photo__caption">${i + 1} / ${list.length}</figcaption>
            </figure>`).join('')}
        </div>
        ${list.length > 1 ? `<div class="hint" style="text-align:center">옆으로 밀어 사진 ${list.length}장 보기</div>` : ''}
      </div>`;
  };

  const rows = (pairs) => `<dl class="panel info">${pairs.map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v || '-')}</dd></div>`).join('')}</dl>`;

  const info = (item) => rows([
    ['현장', item.site],
    ['공종', item.trade],
    ['위치', item.loc],
    ['관련 도면', item.drawings.map((d) => `${d.no} Rev.${d.rev || '-'}`).join(' · ')],
    ['지적자', item.who],
    ['등록일', `${item.regDate.replace(/-/g, '.')}(${store.weekday(item.regDate)}) ${item.regTime}`],
    ['담당자', item.assignee],
  ]);

  const reportSection = (item) => {
    const { report } = item;
    const photos = store.state.photos[item.id] || {};
    const shots = [['before', '조치 전'], ['after', '조치 후']].filter(([k]) => photos[k]);
    return `<section class="section"><h2 class="section__title">제출한 완료보고</h2>
      ${rows([
        ['조치 유형', report.type],
        ['조치 내용', report.text],
        ['수정 도면', store.needsDrawing(report) ? `${report.drawNo} Rev.${report.rev}\n${report.files.map((f) => f.name).join('\n')}` : '해당 없음'],
        ['영향 공종', FC.TRADES.filter((t) => report.trades[t]).join(' · ') || '없음'],
        ['반영 필요일', report.date.replace(/-/g, '.')],
      ])}
      ${shots.length ? `<div class="shots">${shots.map(([k, label]) => `<div class="shot"><img src="${esc(photos[k])}" alt="${label} 사진"><span class="shot__label">${label}</span></div>`).join('')}</div>` : ''}
    </section>`;
  };

  const cta = (item) => {
    const inquire = `<button type="button" class="btn btn--secondary" data-action="inquire">${icon('chat', 20)}현장 문의</button>`;
    let main = '';
    if (item.status === '접수') {
      main = store.state.busy
        ? '<button type="button" class="btn" disabled>저장 중…</button>'
        : `<button type="button" class="btn btn--primary" data-action="start" data-key="primary">${icon('play', 20, 2)}대응 시작</button>`;
    } else if (store.canReport(item)) {
      main = `<a class="btn btn--primary" href="#/report/${item.id}" data-key="primary">${icon('report', 20, 2)}완료보고 작성</a>`;
    } else if (item.status === '완료보고') {
      main = '<button type="button" class="btn" disabled>현장 확인 대기 중</button>';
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
        <button type="button" class="icon-btn" aria-label="더보기: 공유, 담당자 변경" data-action="todo">${icon('more', 24, 3)}</button>
      </header>
      <div class="body">
        <div class="detail-head">
          <h1 tabindex="-1">${esc(item.title)}</h1>
          <div class="badge-row">${ui.StatusBadge(item.status)}${ui.PriorityLabel(item.priority, { pill: true })}${ui.DdayPill(item, { withDate: true })}</div>
        </div>
        ${gallery(item)}
        ${info(item)}
        <section class="section">
          <h2 class="section__title">지적 내용</h2>
          <div class="panel prose"><p style="white-space:pre-line">${esc(item.desc)}</p></div>
        </section>
        ${item.report ? reportSection(item) : ''}
        <section class="section">
          <h2 class="section__title">관련 도면</h2>
          ${item.drawings.length ? item.drawings.map((d) => `
            <div class="panel file-row">
              <span class="file-row__icon">${icon('file')}</span>
              <div class="file-row__text"><div class="file-row__name">${esc(d.no)}</div><div class="file-row__sub">Rev.${esc(d.rev || '-')}</div></div>
              <button type="button" class="btn btn--small" data-action="open" aria-label="${esc(d.no)} 열기">열기</button>
            </div>`).join('') : '<div class="panel prose hint">등록된 도면이 없습니다.</div>'}
        </section>
        <section class="section">
          <h2 class="section__title">처리 이력</h2>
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
            <label class="sr-only" for="comment">코멘트 입력</label>
            <input id="comment" class="field__input" data-field="comment" data-key="comment" placeholder="코멘트를 입력하세요" autocomplete="off" maxlength="500" value="${esc(store.state.comments[id] || '')}">
            <button type="submit" aria-label="코멘트 전송">${icon('send', 22, 2)}</button>
          </form>
        </section>
      </div>
      ${cta(item)}`;
  };

  const actions = {
    start(el, context) {
      FC.app.save(() => store.startWork(context.id), context, (ok) => {
        FC.app.toast(ok ? '대응을 시작했습니다. 상태가 대응중으로 바뀌었어요.' : '이미 상태가 바뀐 지적이에요.');
      });
      return false;
    },
    inquire(el, { root }) {
      root.querySelector('#comment').focus();
      FC.app.toast('문의 내용을 코멘트로 남겨 주세요.');
      return false;
    },
    open() {
      FC.app.toast('도면 파일 보기는 아직 지원하지 않아요.');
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

  return { title: '지적 상세', view, actions, onInput, mount };
})();
