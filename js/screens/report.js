/* 완료보고 작성 */
FC.screens.report = (() => {
  const { store, ui, icon, esc } = FC;

  const TYPES = ['도면 수정', '설계 변경', '현장 협의', '사양 확인 회신', '조치 불필요'];
  const TARGETS = ['시공팀장', '감리', '공사 담당'];
  const DATE_OFFSETS = [1, 3, 5]; // 내일, 3일 뒤, 5일 뒤
  const MAX = 500;
  const phrases = (d) => [
    d.drawNo ? `도면 ${d.drawNo}${d.rev ? ` (Rev.${d.rev})` : ''}에 지적 사항을 반영하여 수정했습니다.` : '지적 사항을 반영하여 도면을 수정했습니다.',
    '관련 공종 검토 후 조치 방안을 회신합니다.',
    '현장 협의 결과를 반영하여 시공 가능 여부를 확인했습니다.',
  ];

  const textError = (d) => (d.touched.text && d.text.trim().length < 10 ? '10자 이상 입력해 주세요' : '');
  const dateError = (d) => (d.touched.date && !d.date ? '필수 항목입니다' : '');

  const section = (title, body, { required, hint, extra = '' } = {}) => `
    <section class="panel form-section">
      <div class="form-section__head">
        <h2>${title}</h2>
        ${required ? '<span class="required">필수</span>' : ''}
        ${hint ? `<span class="hint">${hint}</span>` : ''}
        ${extra}
      </div>
      ${body}
    </section>`;

  const dateChips = (d) => DATE_OFFSETS.map(store.addDays).map((iso) => ui.FilterChip({
    label: `${store.mmdd(iso)}(${store.weekday(iso)})`, value: iso, selected: d.date === iso, action: 'date',
  })).join('');

  const submitBar = (d) => {
    const r = store.requirements(d);
    const above = `<div class="submit-status">
      ${ui.ProgressBar({ done: r.done, total: r.total, label: `필수 항목 ${r.done}/${r.total}${r.ready ? ' · 제출 가능' : ''}` })}
      ${r.ready ? '' : `<div class="submit-status__missing">남은 항목: ${r.missing.join(', ')}</div>`}
    </div>`;
    const row = store.state.busy
      ? '<button type="button" class="btn" disabled>제출 중…</button>'
      : r.ready
      ? `<button type="button" class="btn btn--primary" data-action="submit" data-key="submit">${icon('send', 20, 2)}제출</button>`
      : `<button type="button" class="btn" disabled>${icon('lock', 20, 2)}필수 항목을 입력하면 제출할 수 있어요</button>`;
    return ui.BottomCtaBar({ above, row });
  };

  const drawingSection = (d) => section('수정 도면', `
    <div class="drawing-fields">
      ${ui.TextField({ id: 'drawNo', label: '도면 번호', value: d.drawNo })}
      ${ui.TextField({ id: 'rev', label: 'Rev', value: d.rev })}
    </div>
    <button type="button" class="upload" data-action="pick" data-value="files" data-key="pick-files">${icon('plus', 20, 2)}파일 추가</button>
    <input type="file" id="pick-files" data-field="files" multiple accept=".dwg,.dxf,.pdf,image/*" hidden>
    <div class="hint">파일 이름과 크기만 저장되고, 파일 자체는 업로드되지 않아요.</div>
    ${d.files.map((f, i) => `
      <div class="panel file-row attached">
        <span class="file-row__icon">${icon('file', 22)}</span>
        <div class="file-row__text"><div class="file-row__name">${esc(f.name)}</div><div class="file-row__sub">${esc(f.size)}</div></div>
        <button type="button" class="icon-btn" data-action="removeFile" data-value="${i}" aria-label="${esc(f.name)} 삭제">${icon('close', 20, 2)}</button>
      </div>`).join('')}
  `, { required: true });

  const shot = (d, key, label) => `
    <div class="shot">
      ${d.photos[key]
        ? `<img src="${d.photos[key]}" alt="${label} 사진"><span class="shot__label">${label}</span>
           <button type="button" class="shot__remove" data-action="removePhoto" data-value="${key}" aria-label="${label} 사진 삭제"><span>${icon('close', 16, 2)}</span></button>`
        : `<button type="button" class="shot__add" data-action="pick" data-value="${key}" data-key="pick-${key}">${icon('camera', 26)}<span>${label} 사진 추가</span></button>`}
      <input type="file" id="pick-${key}" data-field="${key}" accept="image/*" hidden>
    </div>`;

  const view = (id) => {
    const item = store.find(id);
    const d = store.getDraft(id);
    const days = store.dday(item);
    const ddText = days < 0 ? `기한 초과 D+${-days}` : days === 0 ? '기한 D-Day' : `기한 D-${days}`;
    return `
      <header class="header">
        <a class="icon-btn" href="#/issue/${id}" aria-label="닫기">${icon('close')}</a>
        <h1 class="header__title header__title--center" tabindex="-1">완료보고</h1>
        <button type="button" class="icon-btn btn--text" style="min-width:68px;font-weight:700" data-action="save" data-key="save">${d.saved ? '저장됨' : '임시저장'}</button>
      </header>
      <div class="body body--form">
        <section class="panel summary">
          <button type="button" class="summary__head" aria-expanded="${d.summaryOpen}" data-action="summary" data-key="summary">
            <span><span class="summary__id">${item.id} · ${ddText}</span><span class="summary__title">${esc(item.title)}</span></span>
            <span class="summary__chev">${icon('chevronDown', 22, 2)}</span>
          </button>
          ${d.summaryOpen ? `<div class="summary__body">${esc(item.site)} · ${item.trade} · ${esc(item.loc)}<br>${esc(item.desc)} (${esc(item.who)})</div>` : ''}
        </section>

        ${section('조치 유형', `<div class="wrap" role="radiogroup" aria-label="조치 유형">${TYPES.map((t) =>
          ui.FilterChip({ label: t, selected: d.type === t, action: 'type', role: 'radio' })).join('')}</div>`, { required: true })}

        ${section('조치 내용', `
          ${d.phraseOpen ? `<div class="phrases">${phrases(d).map((p, i) =>
            `<button type="button" data-action="phrase" data-value="${i}">${esc(p)}</button>`).join('')}</div>` : ''}
          ${ui.TextField({
            id: 'text', label: '조치 내용', hideLabel: true, value: d.text, multiline: true, counter: true,
            help: '10자 이상 입력해 주세요', error: textError(d),
            attrs: `maxlength="${MAX}" placeholder="어떻게 조치했는지 현장에서 바로 이해할 수 있게 적어 주세요."`,
          })}`, {
          required: true,
          extra: `<button type="button" class="btn btn--small" aria-expanded="${d.phraseOpen}" data-action="phrases" data-key="phrases">${icon('phrase', 16, 2)}자주 쓰는 문구</button>`,
        })}

        ${store.needsDrawing(d) ? drawingSection(d) : ''}

        ${section('조치 전 / 후 이미지', `<div class="shots">${shot(d, 'before', '조치 전')}${shot(d, 'after', '조치 후')}</div>`, { hint: '선택' })}

        ${section('영향 공종 확인', `<div class="checks">${FC.TRADES.map((t) =>
          ui.Checkbox({ label: t, checked: d.trades[t], field: 'trades' })).join('')}</div>`, { hint: '해당 공종 모두 선택' })}

        <section class="panel form-section">
          <div class="switch-row">
            <div><h2>현장 확인 요청</h2><p>제출하면 선택한 대상에게 확인 요청이 갑니다.</p></div>
            ${ui.Toggle({ checked: d.notify, label: '현장 확인 요청', action: 'notify' })}
          </div>
          ${d.notify ? `<div class="wrap">${TARGETS.map((t) =>
            ui.FilterChip({ label: t, selected: d.targets.includes(t), action: 'target' })).join('')}</div>` : ''}
        </section>

        ${section('시공 반영 필요일', `
          ${ui.TextField({ id: 'date', label: '시공 반영 필요일', hideLabel: true, type: 'date', value: d.date, error: dateError(d), attrs: `min="${store.today()}"` })}
          <div class="wrap" data-slot="date-chips">${dateChips(d)}</div>`, { required: true })}
      </div>
      <div data-slot="submit">${submitBar(d)}</div>`;
  };

  /* 입력 중에는 전체를 다시 그리지 않고 파생 영역만 갱신 (포커스·한글 조합 유지) */
  const refresh = (root, d) => {
    root.querySelector('[data-slot="submit"]').innerHTML = submitBar(d);
    root.querySelector('[data-slot="date-chips"]').innerHTML = dateChips(d);
    const save = root.querySelector('[data-key="save"]');
    save.textContent = d.saved ? '저장됨' : '임시저장';
  };

  const setError = (input, message) => {
    const field = input.closest('.field');
    const help = field.querySelector('.field__help');
    field.classList.toggle('is-error', !!message);
    input.setAttribute('aria-invalid', String(!!message));
    help.textContent = message || help.dataset.help;
  };

  const onInput = async (el, { id, root, rerender }) => {
    const d = store.getDraft(id);
    const name = el.dataset.field;
    d.saved = false;
    if (name === 'trades') {
      d.trades[el.dataset.value] = el.checked;
    } else if (el.type === 'file') {
      const files = [...el.files];
      if (!files.length) return;
      if (name === 'files') {
        files.forEach((f) => {
          const size = f.size < 1048576 ? `${Math.max(1, Math.round(f.size / 1024))}KB` : `${(f.size / 1048576).toFixed(1)}MB`;
          if (!d.files.some((x) => x.name === f.name)) d.files.push({ name: f.name, size });
        });
      } else {
        try {
          d.photos[name] = await FC.image.shrink(files[0]);
        } catch (e) {
          FC.app.toast('이 이미지는 열 수 없어요. JPG나 PNG를 선택해 주세요.');
          return;
        }
      }
      rerender();
      return;
    } else {
      d[name] = el.value;
      if (name === 'text') {
        el.parentElement.querySelector('.field__counter').textContent = `${el.value.length} / ${MAX}자`;
        if (!textError(d)) setError(el, '');
      }
      if (name === 'date') setError(el, dateError(d));
    }
    refresh(root, d);
  };

  const onBlur = (el, { id }) => {
    const d = store.getDraft(id);
    const name = el.dataset.field;
    if (name !== 'text' && name !== 'date') return;
    d.touched[name] = true;
    setError(el, name === 'text' ? textError(d) : dateError(d));
  };

  /* 값을 바꾸는 동작은 모두 '저장됨' 표시를 해제 */
  const edit = (fn) => (el, ctx) => {
    const d = store.getDraft(ctx.id);
    d.saved = false;
    return fn(d, el, ctx);
  };

  const actions = {
    summary(el, { id }) { const d = store.getDraft(id); d.summaryOpen = !d.summaryOpen; },
    phrases(el, { id }) { const d = store.getDraft(id); d.phraseOpen = !d.phraseOpen; },
    type: edit((d, el) => { d.type = el.dataset.value; }),
    phrase: edit((d, el) => {
      const add = phrases(d)[el.dataset.value];
      d.text = (d.text ? `${d.text}\n${add}` : add).slice(0, MAX);
      d.phraseOpen = false;
    }),
    pick(el, { root }) { root.querySelector(`#pick-${el.dataset.value}`).click(); return false; },
    removeFile: edit((d, el) => { d.files.splice(Number(el.dataset.value), 1); }),
    removePhoto: edit((d, el) => { d.photos[el.dataset.value] = null; }),
    notify: edit((d) => { d.notify = !d.notify; }),
    target: edit((d, el) => {
      const t = el.dataset.value;
      d.targets = d.targets.includes(t) ? d.targets.filter((x) => x !== t) : [...d.targets, t];
    }),
    date: edit((d, el) => { d.date = el.dataset.value; }),
    save(el, { id, root }) {
      FC.app.toast('저장하는 중…');
      store.saveDraft(id).then(() => {
        store.getDraft(id).saved = true;
        const button = root.querySelector('[data-key="save"]');
        if (button) button.textContent = '저장됨';
        FC.app.toast('임시저장했습니다. 사진은 다시 선택해야 해요.');
      }).catch((error) => FC.app.toast(FC.errorMessage(error)));
      return false;
    },
    submit(el, context) {
      FC.app.save(() => store.submit(context.id), context, (ok) => {
        if (ok) FC.app.go(`#/done/${context.id}`, { replace: true });
        else FC.app.toast('상태가 바뀌어 제출할 수 없어요.');
      });
      return false;
    },
  };
  return { title: '완료보고 작성', view, actions, onInput, onBlur };
})();
