/* 완료보고 작성 */
FC.screens.report = (() => {
  const { store, ui, icon, esc } = FC;

  const TYPES = ['했어요', '일정 바꿔줘요', '안 해도 돼요'];
  const TARGETS = FC.TRADES;
  const DATE_OFFSETS = [0, 1, 2]; // 오늘, 내일, 모레
  const MAX = 500;
  const phrases = () => [
    '부탁한 대로 다 했어요!',
    '조금 늦어질 것 같아요. 다른 날로 바꿔 주세요.',
    '이번엔 안 해도 괜찮을 것 같아요.',
  ];

  const textError = () => ''; // 처리 내용은 선택이라 오류 없음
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
      ${ui.ProgressBar({ done: r.done, total: r.total, label: `입력 ${r.done}/${r.total}${r.ready ? ' · 보낼 수 있어요' : ''}` })}
      ${r.ready ? '' : `<div class="submit-status__missing">남은 항목: ${r.missing.join(', ')}</div>`}
    </div>`;
    const row = store.state.busy
      ? '<button type="button" class="btn" disabled>보내는 중…</button>'
      : r.ready
      ? `<button type="button" class="btn btn--primary" data-action="submit" data-key="submit">${icon('send', 20, 2)}알리기</button>`
      : `<button type="button" class="btn" disabled>${icon('lock', 20, 2)}빈 칸을 채우면 알릴 수 있어요</button>`;
    return ui.BottomCtaBar({ above, row });
  };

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
    const ddText = days < 0 ? `기한 지남 D+${-days}` : days === 0 ? '오늘까지' : `기한 D-${days}`;
    return `
      <header class="header">
        <a class="icon-btn" href="#/issue/${id}" aria-label="닫기">${icon('close')}</a>
        <h1 class="header__title header__title--center" tabindex="-1">다 했어요</h1>
        <button type="button" class="icon-btn btn--text" style="min-width:68px;font-weight:700" data-action="save" data-key="save">${d.saved ? '저장됨' : '임시저장'}</button>
      </header>
      <div class="body body--form">
        <section class="panel summary">
          <button type="button" class="summary__head" aria-expanded="${d.summaryOpen}" data-action="summary" data-key="summary">
            <span><span class="summary__id">${item.id} · ${ddText}</span><span class="summary__title">${esc(item.title)}</span></span>
            <span class="summary__chev">${icon('chevronDown', 22, 2)}</span>
          </button>
          ${d.summaryOpen ? `<div class="summary__body">${item.trade}에게 · ${esc(item.who)}의 부탁<br>${esc(item.desc)}</div>` : ''}
        </section>

        ${section('처리 방법', `<div class="wrap" role="radiogroup" aria-label="처리 방법">${TYPES.map((t) =>
          ui.FilterChip({ label: t, selected: d.type === t, action: 'type', role: 'radio' })).join('')}</div>`, { required: true })}

        ${section('처리 내용 (선택)', `
          ${d.phraseOpen ? `<div class="phrases">${phrases().map((p, i) =>
            `<button type="button" data-action="phrase" data-value="${i}">${esc(p)}</button>`).join('')}</div>` : ''}
          ${ui.TextField({
            id: 'text', label: '처리 내용', hideLabel: true, value: d.text, multiline: true, counter: true,
            help: '', error: textError(d),
            attrs: `maxlength="${MAX}" placeholder="어떻게 했는지 가족이 알기 쉽게 적어 주세요."`,
          })}`, {
          extra:`<button type="button" class="btn btn--small" aria-expanded="${d.phraseOpen}" data-action="phrases" data-key="phrases">${icon('phrase', 16, 2)}자주 쓰는 말</button>`,
        })}

        ${section('행동 사진', `<div class="shots">${shot(d, 'action', '행동 사진')}</div>`, { hint: '선택' })}

        <section class="panel form-section">
          <div class="switch-row">
            <div><h2>확인 부탁하기</h2><p>알리면 선택한 가족에게 확인 요청이 가요.</p></div>
            ${ui.Toggle({ checked: d.notify, label: '확인 부탁하기', action: 'notify' })}
          </div>
          ${d.notify ? `<div class="wrap">${TARGETS.map((t) =>
            ui.FilterChip({ label: t, selected: d.targets.includes(t), action: 'target' })).join('')}</div>` : ''}
        </section>

        ${section(d.type === '일정 바꿔줘요' ? '언제로 바꿀까요?' : '완료 날짜', `
          ${ui.TextField({ id: 'date', label: '날짜', hideLabel: true, type: 'date', value: d.date, error: dateError(d), attrs: `min="${store.today()}"` })}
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
    if (el.type === 'file') {
      const files = [...el.files];
      if (!files.length) return;
      try {
        d.photos[name] = await FC.image.shrink(files[0]);
      } catch (e) {
        FC.app.toast('이 이미지는 열 수 없어요. JPG나 PNG를 선택해 주세요.');
        return;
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
    type: edit((d, el) => {
      d.type = el.dataset.value;
      if (d.type === '일정 바꿔줘요' && d.date <= store.today()) d.date = store.addDays(1);
    }),
    phrase: edit((d, el) => {
      const add = phrases()[el.dataset.value];
      d.text = (d.text ? `${d.text}\n${add}` : add).slice(0, MAX);
      d.phraseOpen = false;
    }),
    pick(el, { root }) { root.querySelector(`#pick-${el.dataset.value}`).click(); return false; },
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
        FC.app.toast('임시저장했어요. 사진은 다시 선택해야 해요.');
      }).catch((error) => FC.app.toast(FC.errorMessage(error)));
      return false;
    },
    submit(el, context) {
      FC.app.save(() => store.submit(context.id), context, (ok) => {
        if (ok) FC.app.go(`#/done/${context.id}`, { replace: true });
        else FC.app.toast('상태가 바뀌어서 알릴 수 없어요.');
      });
      return false;
    },
  };
  return { title: '다 했어요', view, actions, onInput, onBlur };
})();
