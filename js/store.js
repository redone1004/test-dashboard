window.FC = window.FC || {};

/* 화면 상태 + 날짜 계산 + 지적 상태 변경 (저장은 FC.db) */
FC.store = (() => {
  const WEEK = ['일', '월', '화', '수', '목', '금', '토'];
  const STATUSES = ['접수', '대응중', '완료보고', '종결', '반려'];
  const PRIORITIES = ['긴급', '보통', '낮음'];
  const PENDING = ['접수', '대응중', '반려'];

  const state = {
    items: null,  // null = 불러오는 중
    error: null,
    busy: false,  // 저장 중(중복 제출 방지)
    list: { filter: 'all', trade: '전체', sort: 'due', scrollTop: 0, chipsLeft: 0 },
    drafts: {},   // 완료보고 작성 중인 값
    comments: {}, // 입력 중인 코멘트
    photos: {},   // 불러온 사진 { id: { 'site-0': src, before: src } }
    form: null,   // 지적 등록 입력값
  };

  const pad = (n) => String(n).padStart(2, '0');
  const isoDate = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const parse = (iso) => new Date(iso + 'T00:00:00');
  const today = () => isoDate(new Date());
  const addDays = (n) => { const d = parse(today()); d.setDate(d.getDate() + n); return isoDate(d); };
  const mmdd = (iso) => iso.slice(5).replace('-', '.');
  const weekday = (iso) => WEEK[parse(iso).getDay()];
  const dday = (item) => Math.round((parse(item.due) - parse(today())) / 86400000);
  const clock = () => { const d = new Date(); return `${pad(d.getHours())}:${pad(d.getMinutes())}`; };
  const now = () => `${mmdd(today())} ${clock()}`;
  const event = (type, text) => ({ type, time: now(), text, at: Date.now() });

  /* DB의 값은 누가 어떻게 넣었을지 모르므로 화면에 쓰기 전에 형식을 맞춤 */
  const str = (v) => (typeof v === 'string' ? v : '');
  const arr = (v) => (Array.isArray(v) ? v.filter((x) => x !== null && x !== undefined) : []);
  const oneOf = (v, list, fallback) => (list.includes(v) ? v : fallback);
  const date = (v) => (/^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(parse(v).getTime()) ? v : today());
  const image = (v) => (/^data:image\/(jpeg|png);base64,[A-Za-z0-9+/=]+$/.test(v) ? v : '');

  const normalize = (doc) => ({
    id: doc.id,
    title: str(doc.title) || '(제목 없음)',
    site: str(doc.site),
    trade: oneOf(doc.trade, FC.TRADES, FC.TRADES[0]),
    loc: str(doc.loc),
    status: oneOf(doc.status, STATUSES, '접수'),
    priority: oneOf(doc.priority, PRIORITIES, '보통'),
    due: date(doc.due),
    who: str(doc.who),
    desc: str(doc.desc),
    assignee: str(doc.assignee),
    regDate: date(doc.regDate),
    regTime: str(doc.regTime),
    doneDate: str(doc.doneDate),
    thumb: image(doc.thumb),
    photoCount: Number(doc.photoCount) || 0,
    drawings: arr(doc.drawings).map((d) => ({ no: str(d.no), rev: str(d.rev) })),
    history: arr(doc.history).map((h) => ({ type: str(h.type), time: str(h.time), text: str(h.text), at: Number(h.at) || 0 })),
    draft: doc.draft || null,
    report: doc.report ? normalizeReport(doc.report) : null,
  });

  const normalizeReport = (r) => ({
    type: str(r.type), text: str(r.text), drawNo: str(r.drawNo), rev: str(r.rev), date: str(r.date), at: str(r.at),
    files: arr(r.files).map((f) => ({ name: str(f.name), size: str(f.size) })),
    trades: r.trades || {},
    notify: !!r.notify,
    targets: arr(r.targets).map(str),
  });

  const setItems = (docs) => {
    state.items = docs.filter((d) => /^[\w-]+$/.test(d.id)).map(normalize);
    state.error = null;
  };

  const find = (id) => state.items?.find((x) => x.id === id);
  const isPending = (x) => PENDING.includes(x.status);
  const isSoon = (x) => isPending(x) && dday(x) <= 3;
  const canReport = (x) => x.status === '대응중' || x.status === '반려';

  function matches(x, filter) {
    if (filter === 'all') return true;
    if (filter === 'pending') return isPending(x);
    if (filter === 'soon') return isSoon(x);
    if (filter === 'done') return x.status === '종결' && x.doneDate === today();
    return x.status === filter;
  }

  function visibleItems() {
    const { filter, trade, sort } = state.list;
    const rank = { '긴급': 0, '보통': 1, '낮음': 2 };
    const closed = (x) => (x.status === '종결' ? 1 : 0);
    return (state.items || [])
      .filter((x) => (trade === '전체' || x.trade === trade) && matches(x, filter))
      .sort((a, b) =>
        closed(a) - closed(b) ||
        (sort === 'urgent' ? rank[a.priority] - rank[b.priority] : 0) ||
        dday(a) - dday(b) ||
        b.id.localeCompare(a.id));
  }

  /* ---------- 지적 등록 ---------- */
  function getForm() {
    state.form ||= { title: '', site: '', trade: FC.TRADES[0], loc: '', priority: '보통', due: '', who: '', desc: '', drawNo: '', rev: '', photos: [] };
    return state.form;
  }

  function formRequirements(f) {
    const list = [['제목', f.title], ['현장', f.site], ['위치', f.loc], ['기한', f.due], ['지적자', f.who], ['지적 내용', f.desc]];
    const missing = list.filter(([, v]) => !v.trim()).map(([k]) => k);
    return { done: list.length - missing.length, total: list.length, ready: !missing.length, missing };
  }

  async function createIssue() {
    const f = getForm();
    const data = {
      title: f.title.trim(), site: f.site.trim(), trade: f.trade, loc: f.loc.trim(), priority: f.priority,
      due: f.due, who: f.who.trim(), desc: f.desc.trim(), status: '접수', assignee: FC.CONFIG.userName,
      regDate: today(), regTime: clock(),
      drawings: f.drawNo.trim() ? [{ no: f.drawNo.trim(), rev: f.rev.trim() }] : [],
      history: [event('received', `${f.who.trim()}의 지적이 등록되었습니다.`)],
      photoCount: f.photos.length,
      thumb: f.photos.length ? await FC.image.shrink(f.photos[0], 160) : '',
    };
    const id = await FC.db.createIssue(new Date().getFullYear(), data, f.photos);
    if (!find(id)) state.items = [...(state.items || []), normalize({ ...data, id })];
    state.photos[id] = Object.fromEntries(f.photos.map((src, i) => [`site-${i}`, src]));
    state.form = null;
    return id;
  }

  /* ---------- 상태 변경 ---------- */
  const apply = (id, patch) => {
    const item = find(id);
    if (item) Object.assign(item, patch);
  };

  async function startWork(id) {
    const patch = await FC.db.transition(id, (data) => (data.status === '접수'
      ? { status: '대응중', history: [...arr(data.history), event('started', `${FC.CONFIG.userName}님이 대응을 시작했습니다.`)] }
      : null));
    if (patch) apply(id, patch);
    return !!patch;
  }

  const addComment = (id, text) => FC.db.addHistory(id, event('comment', `${FC.CONFIG.userName}: ${text}`));

  async function loadPhotos(id) {
    const photos = await FC.db.getPhotos(id);
    state.photos[id] = Object.fromEntries(Object.entries(photos).map(([k, v]) => [k, image(v)]));
  }

  /* ---------- 완료보고 ---------- */
  function getDraft(id) {
    if (state.drafts[id]) return state.drafts[id];
    const item = find(id);
    const drawing = item.drawings[0];
    const nextRev = /^[A-Ya-y]$/.test(drawing?.rev) ? String.fromCharCode(drawing.rev.charCodeAt(0) + 1) : '';
    const saved = item.draft || {};
    const draft = {
      type: str(saved.type) || '도면 수정',
      text: str(saved.text),
      drawNo: saved.drawNo ?? drawing?.no ?? '',
      rev: saved.rev ?? nextRev,
      files: arr(saved.files).map((f) => ({ name: str(f.name), size: str(f.size) })),
      photos: { before: null, after: null },
      trades: Object.fromEntries(FC.TRADES.map((t) => [t, saved.trades ? !!saved.trades[t] : t === item.trade])),
      notify: saved.notify ?? true,
      targets: saved.targets ? arr(saved.targets).map(str) : ['감리'],
      date: str(saved.date),
      summaryOpen: false,
      phraseOpen: false,
      saved: false,
      touched: {},
    };
    state.drafts[id] = draft;
    return draft;
  }

  const draftValues = ({ type, text, drawNo, rev, files, trades, notify, targets, date }) =>
    ({ type, text, drawNo, rev, files, trades, notify, targets, date });

  async function saveDraft(id) {
    const values = draftValues(getDraft(id));
    await FC.db.saveDraft(id, values);
    apply(id, { draft: values });
  }

  const needsDrawing = (d) => d.type === '도면 수정' || d.type === '설계 변경';

  function requirements(d) {
    const list = [['조치 유형', !!d.type], ['조치 내용', d.text.trim().length >= 10]];
    if (needsDrawing(d)) list.push(['수정 도면', d.files.length > 0]);
    list.push(['반영일', !!d.date]);
    const done = list.filter((r) => r[1]).length;
    return { done, total: list.length, ready: done === list.length, missing: list.filter((r) => !r[1]).map((r) => r[0]) };
  }

  async function submit(id) {
    const draft = getDraft(id);
    if (!requirements(draft).ready) return false;
    const report = { ...draftValues(draft), at: now() };
    const patch = await FC.db.transition(id, (data) => (canReport(data)
      ? { status: '완료보고', report, history: [...arr(data.history), event('reported', `${FC.CONFIG.userName}님이 완료보고를 제출했습니다.`)] }
      : null), draft.photos);
    if (!patch) return false;
    apply(id, { ...patch, draft: null });
    delete state.photos[id];
    delete state.drafts[id];
    return true;
  }

  return {
    state, setItems, find, today, addDays, mmdd, weekday, dday, isPending, isSoon, canReport, matches, visibleItems,
    getForm, formRequirements, createIssue, startWork, addComment, loadPhotos,
    getDraft, saveDraft, needsDrawing, requirements, submit,
  };
})();

/* 사진은 Firestore 문서에 넣을 수 있게 줄여서 JPEG data URL로 변환 */
FC.image = {
  async shrink(source, max = 1000) {
    const url = typeof source === 'string' ? source : URL.createObjectURL(source);
    try {
      const img = new Image();
      img.src = url;
      await img.decode();
      const scale = Math.min(1, max / Math.max(img.width, img.height));
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(img.width * scale));
      canvas.height = Math.max(1, Math.round(img.height * scale));
      canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
      return canvas.toDataURL('image/jpeg', 0.7);
    } finally {
      if (typeof source !== 'string') URL.revokeObjectURL(url);
    }
  },
};

FC.errorMessage = (error) => ({
  'permission-denied': 'Firestore 규칙에서 접근이 거부되었어요. 콘솔의 규칙을 확인해 주세요.',
  unavailable: '네트워크에 연결할 수 없어요. 연결을 확인하고 다시 시도해 주세요.',
  'not-found': 'Firestore 데이터베이스나 문서를 찾을 수 없어요.',
  'invalid-argument': '저장할 수 있는 크기를 넘었거나 잘못된 값이 있어요.',
  sdk: 'Firebase를 불러오지 못했어요. 인터넷 연결을 확인하고 새로고침해 주세요.',
}[error?.code] || '저장하거나 불러오지 못했어요. 잠시 후 다시 시도해 주세요.');
