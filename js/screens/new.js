/* 지적 등록 */
FC.screens.new = (() => {
  const { store, ui, icon, esc } = FC;
  const PRIORITIES = ['긴급', '보통', '낮음'];
  const MAX_PHOTOS = 3;

  const section = (title, body, required) => `
    <section class="panel form-section">
      <div class="form-section__head"><h2>${title}</h2>${required ? '<span class="required">필수</span>' : '<span class="hint">선택</span>'}</div>
      ${body}
    </section>`;

  const chips = (values, selected, action, label) => `<div class="wrap" role="radiogroup" aria-label="${label}">${values.map((v) =>
    ui.FilterChip({ label: v, selected: v === selected, action, role: 'radio' })).join('')}</div>`;

  const submitBar = (f) => {
    const r = store.formRequirements(f);
    const above = `<div class="submit-status">
      ${ui.ProgressBar({ done: r.done, total: r.total, label: `필수 항목 ${r.done}/${r.total}` })}
      ${r.ready ? '' : `<div class="submit-status__missing">남은 항목: ${r.missing.join(', ')}</div>`}
    </div>`;
    const row = store.state.busy
      ? '<button type="button" class="btn" disabled>등록 중…</button>'
      : r.ready
        ? `<button type="button" class="btn btn--primary" data-action="create" data-key="create">${icon('plus', 20, 2)}지적 등록</button>`
        : `<button type="button" class="btn" disabled>${icon('lock', 20, 2)}필수 항목을 입력해 주세요</button>`;
    return ui.BottomCtaBar({ above, row });
  };

  const view = () => {
    const f = store.getForm();
    return `
      <header class="header">
        <a class="icon-btn" href="#/list" aria-label="닫기">${icon('close')}</a>
        <h1 class="header__title header__title--center" tabindex="-1">지적 등록</h1>
        <span class="icon-btn" aria-hidden="true"></span>
      </header>
      <div class="body body--form">
        ${section('기본 정보', `
          ${ui.TextField({ id: 'title', label: '제목', value: f.title, attrs: 'maxlength="100"' })}
          ${ui.TextField({ id: 'site', label: '현장', value: f.site, attrs: 'maxlength="100"' })}
          ${ui.TextField({ id: 'loc', label: '위치', value: f.loc, attrs: 'maxlength="100"' })}
          ${ui.TextField({ id: 'who', label: '지적자', value: f.who, attrs: 'maxlength="50"' })}
          ${ui.TextField({ id: 'due', label: '처리 기한', type: 'date', value: f.due })}`, true)}
        ${section('공종', chips(FC.TRADES, f.trade, 'trade', '공종'), true)}
        ${section('우선순위', chips(PRIORITIES, f.priority, 'priority', '우선순위'), true)}
        ${section('지적 내용', ui.TextField({ id: 'desc', label: '지적 내용', hideLabel: true, multiline: true, value: f.desc, attrs: 'maxlength="1000"' }), true)}
        ${section('관련 도면', `<div class="drawing-fields">
          ${ui.TextField({ id: 'drawNo', label: '도면 번호', value: f.drawNo, attrs: 'maxlength="40"' })}
          ${ui.TextField({ id: 'rev', label: 'Rev', value: f.rev, attrs: 'maxlength="10"' })}
        </div>`)}
        ${section('현장 사진', `
          <div class="shots">
            ${f.photos.map((src, i) => `<div class="shot"><img src="${esc(src)}" alt="현장 사진 ${i + 1}">
              <button type="button" class="shot__remove" data-action="removePhoto" data-value="${i}" aria-label="현장 사진 ${i + 1} 삭제"><span>${icon('close', 16, 2)}</span></button></div>`).join('')}
            ${f.photos.length < MAX_PHOTOS ? `<div class="shot"><button type="button" class="shot__add" data-action="pick" data-key="pick-site">${icon('camera', 26)}<span>사진 추가 (${f.photos.length}/${MAX_PHOTOS})</span></button></div>` : ''}
          </div>
          <input type="file" id="pick-site" data-field="photos" accept="image/*" hidden>`)}
      </div>
      <div data-slot="submit">${submitBar(f)}</div>`;
  };

  const onInput = async (el, { root, rerender }) => {
    const f = store.getForm();
    if (el.type === 'file') {
      const file = el.files[0];
      if (!file) return;
      try {
        const src = await FC.image.shrink(file);
        if (f.photos.length < MAX_PHOTOS) f.photos.push(src);
        rerender();
      } catch (e) {
        FC.app.toast('이 이미지는 열 수 없어요. JPG나 PNG를 선택해 주세요.');
      }
      return;
    }
    f[el.dataset.field] = el.value;
    root.querySelector('[data-slot="submit"]').innerHTML = submitBar(f);
  };

  const actions = {
    trade(el) { store.getForm().trade = el.dataset.value; },
    priority(el) { store.getForm().priority = el.dataset.value; },
    pick(el, { root }) { root.querySelector('#pick-site').click(); return false; },
    removePhoto(el) { store.getForm().photos.splice(Number(el.dataset.value), 1); },
    create(el, context) {
      FC.app.save(() => store.createIssue(), context, (id) => FC.app.go(`#/issue/${id}`, { replace: true }));
      return false;
    },
  };

  return { title: '지적 등록', view, actions, onInput };
})();
