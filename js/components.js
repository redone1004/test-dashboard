window.FC = window.FC || {};

/* 공통 컴포넌트: 모두 HTML 문자열을 반환하는 순수 함수. 사용자 입력은 esc() 처리 */
FC.esc = (value) => String(value).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

FC.ui = (() => {
  const { esc, icon, store } = FC;

  const STATUS = {
    '접수': { tone: 'gray', icon: 'received' },
    '대응중': { tone: 'blue', icon: 'clock' },
    '완료보고': { tone: 'amber', icon: 'report' },
    '종결': { tone: 'green', icon: 'closed' },
    '반려': { tone: 'red', icon: 'rejected' },
  };
  const PRIORITY = { '긴급': 'urgent', '보통': 'normal', '낮음': 'low' };

  /* 상태는 색 + 아이콘 + 라벨을 항상 함께 */
  const StatusBadge = (status) => {
    const s = STATUS[status];
    return `<span class="badge tone-${s.tone}">${icon(s.icon, 14, 2)}${FC.statusLabel(status)}</span>`;
  };

  const PriorityLabel = (priority, { pill = false } = {}) =>
    `<span class="priority priority--${PRIORITY[priority]}${pill ? ' priority--pill' : ''}">${icon(PRIORITY[priority], 16, 2)}${priority}</span>`;

  const DdayPill = (item, { withDate = false } = {}) => {
    if (item.status === '종결') return '<span class="dday dday--done">처리 완료</span>';
    const d = store.dday(item);
    const text = d < 0 ? `기한 지남 D+${-d}` : d === 0 ? '오늘까지' : `D-${d}`;
    const tone = d < 0 || (withDate && d <= 3) ? 'over' : d <= 3 ? 'soon' : 'later';
    const date = withDate ? ` · ${store.mmdd(item.due)}(${store.weekday(item.due)})까지` : '';
    return `<span class="dday dday--${tone}">${withDate ? icon('clock', 14, 2) : ''}${text}${date}</span>`;
  };

  const FilterChip = ({ label, value = label, selected, count, action, role }) => {
    const aria = role === 'radio' ? `role="radio" aria-checked="${selected}"` : `aria-pressed="${selected}"`;
    return `<button type="button" class="chip${selected ? ' is-selected' : ''}" ${aria} data-action="${action}" data-value="${esc(value)}" data-key="${action}-${esc(value)}">
      <span>${esc(label)}</span>${count === undefined ? '' : `<span class="chip__count">${count}</span>`}
    </button>`;
  };

  const Thumbnail = (src) => (src
    ? `<img src="${esc(src)}" width="80" height="80" alt="">`
    : `<span class="card__nophoto">${icon('camera', 24)}</span>`);

  const IssueCard = (item) => `
    <a class="card" href="#/issue/${item.id}" data-key="card-${item.id}">
      <div class="card__top"><span class="card__id">${item.id}</span>${PriorityLabel(item.priority)}</div>
      <div class="card__main">
        <div class="card__text">
          <div class="card__title">${esc(item.title)}</div>
          <div class="card__meta">${item.trade}에게 부탁</div>
        </div>
        <div class="card__thumb" role="img" aria-label="${item.thumb ? '사진 썸네일' : '사진 없음'}">${Thumbnail(item.thumb)}</div>
      </div>
      <div class="card__bottom">
        ${StatusBadge(item.status)}${DdayPill(item)}
        <span class="card__who">${esc(item.who)} · ${store.mmdd(item.regDate)}</span>
      </div>
    </a>`;

  /* row: 가로 버튼 묶음, above: 버튼 위 영역(진행률 등) */
  const BottomCtaBar = ({ row, above = '' }) => `<div class="cta-bar">${above}<div class="cta-bar__row">${row}</div></div>`;

  const TextField = ({ id, label, value, type = 'text', multiline = false, help = '', error = '', counter = false, attrs = '', hideLabel = false }) => {
    const common = `id="${id}" class="field__input" data-field="${id}" data-key="${id}" aria-describedby="${id}-help" aria-invalid="${!!error}" ${attrs}`;
    const control = multiline
      ? `<textarea ${common}>${esc(value)}</textarea>`
      : `<input type="${type}" ${common} value="${esc(value)}">`;
    return `<div class="field${error ? ' is-error' : ''}">
      <label class="field__label${hideLabel ? ' sr-only' : ''}" for="${id}">${label}</label>
      <div class="field__box">${control}${counter ? `<span class="field__counter">${value.length} / 500자</span>` : ''}</div>
      <div class="field__help" id="${id}-help" data-help="${esc(help)}">${error || help}</div>
    </div>`;
  };

  const ProgressBar = ({ done, total, label }) => `
    <div class="progress${done === total ? ' is-complete' : ''}">
      <div class="progress__label">${label}</div>
      <div class="progress__track" role="progressbar" aria-label="입력 진행률" aria-valuemin="0" aria-valuemax="${total}" aria-valuenow="${done}">
        <div class="progress__fill" style="width:${Math.round((done / total) * 100)}%"></div>
      </div>
    </div>`;

  const Toggle = ({ checked, label, action }) => `
    <button type="button" class="toggle" role="switch" aria-checked="${checked}" aria-label="${label}" data-action="${action}" data-key="${action}">
      <span class="toggle__track"></span><span class="toggle__thumb"></span>
    </button>`;

  const Checkbox = ({ label, checked, field }) => `
    <label class="checkbox">
      <input type="checkbox" ${checked ? 'checked' : ''} data-field="${field}" data-value="${label}" data-key="${field}-${label}">${label}
    </label>`;

  /* 하단 탭: 부탁 · 내 할 일 · 알림 · 마이 */
  const TabBar = (current) => {
    const tabs = [['list', '부탁', 'issues'], ['mine', '내 할 일', 'tasks'], ['alerts', '알림', 'bell'], ['me', '마이', 'user']];
    const badge = { mine: store.mine().length, alerts: store.unreadCount() };
    return `<nav class="tabbar" aria-label="하단 탭">${tabs.map(([key, label, ic]) => {
      const on = key === current;
      return `<a href="#/${key}" ${on ? 'aria-current="page"' : ''}>${icon(ic, 24, on ? 2 : 1.75)}${label}${badge[key] && !on ? `<span class="tabbar__badge" aria-label="${badge[key]}개">${badge[key]}</span>` : ''}</a>`;
    }).join('')}</nav>`;
  };

  return { StatusBadge, PriorityLabel, DdayPill, FilterChip, IssueCard, BottomCtaBar, TextField, ProgressBar, Toggle, Checkbox, TabBar };
})();

FC.screens = {};
