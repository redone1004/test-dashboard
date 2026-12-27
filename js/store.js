window.FC = window.FC || {};

/* 화면 상태 + 날짜 계산 + 지적 상태 변경 (저장은 FC.db) */
FC.store = (() => {
  const WEEK = ['일', '월', '화', '수', '목', '금', '토'];
  const STATUSES = ['접수', '대응중', '완료보고', '종결', '반려'];
  const PRIORITIES = ['긴급', '보통', '낮음'];
  const PENDING = ['접수', '대응중', '반려'];
  const REPORT_TYPES = ['했어요', '일정 바꿔줘요', '안 해도 돼요'];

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
  const event = (type, text) => ({ type, time: now(), text, at: Date.now(), by: FC.role.get() || '' });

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
    history: arr(doc.history).map((h) => ({ type: str(h.type), time: str(h.time), text: str(h.text), at: Number(h.at) || 0, by: str(h.by) })),
    draft: doc.draft || null,
    report: doc.report ? normalizeReport(doc.report) : null,
  });

  const normalizeReport = (r) => ({
    type: str(r.type), text: str(r.text), date: str(r.date), at: str(r.at),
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

  /* ---------- 내 할 일 · 알림 (역할 기준) ---------- */
  const byDue = (a, b) => dday(a) - dday(b);
  const mine = () => (state.items || []).filter((x) => x.trade === FC.role.get() && isPending(x)).sort(byDue);
  const requested = () => (state.items || []).filter((x) => x.who === FC.role.get() && x.status !== '종결').sort(byDue);

  /* 내가 받는 사람이거나 요청자인 글의 움직임 중, 내가 한 게 아닌 것 */
  const alerts = () => {
    const name = FC.role.get();
    const out = [];
    (state.items || []).forEach((x) => {
      const involved = x.trade === name || x.who === name || (x.report?.notify && x.report.targets.includes(name));
      if (involved) x.history.forEach((h) => { if (h.by !== name) out.push({ item: x, h }); });
    });
    return out.sort((a, b) => b.h.at - a.h.at).slice(0, 40);
  };
  const unreadCount = () => { const seen = FC.role.seen(); return alerts().filter((a) => a.h.at > seen).length; };

  /* 관리자 모드(왕)에서만 삭제 */
  async function deleteIssue(id) {
    if (!FC.role.isAdmin()) throw new Error('관리자 모드가 꺼져 있어요.');
    await FC.db.deleteIssue(id);
    if (state.items) state.items = state.items.filter((x) => x.id !== id);
    delete state.photos[id];
    delete state.drafts[id];
  }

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
    state.form ||= { title: '', trade: FC.TRADES[0], priority: '보통', due: today(), who: FC.role.get() || '', desc: '', photos: [] };
    return state.form;
  }

  function formRequirements(f) {
    const list = [['제목', f.title], ['요청자', f.who], ['처리 기한', f.due], ['부탁 내용', f.desc]];
    const missing = list.filter(([, v]) => !v.trim()).map(([k]) => k);
    return { done: list.length - missing.length, total: list.length, ready: !missing.length, missing };
  }

  async function createIssue() {
    const f = getForm();
    const data = {
      title: f.title.trim(), site: '', trade: f.trade, loc: '', priority: f.priority,
      due: f.due, who: f.who.trim(), desc: f.desc.trim(), status: '접수', assignee: FC.CONFIG.userName,
      regDate: today(), regTime: clock(),
      drawings: [],
      history: [event('received', `${f.who.trim()}의 부탁이 등록되었어요.`)],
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
      ? { status: '대응중', history: [...arr(data.history), event('started', `${FC.CONFIG.userName}님이 부탁을 시작했어요.`)] }
      : null));
    if (patch) apply(id, patch);
    return !!patch;
  }

  /* 요청자(또는 왕)가 '다 했어요'를 확인: 완료보고 → 종결 / 반려 */
  const canConfirm = (x) => x.status === '완료보고' && (x.who === FC.role.get() || FC.role.isKing());

  async function review(id, accept, reason = '') {
    const name = FC.CONFIG.userName;
    const patch = await FC.db.transition(id, (data) => {
      if (data.status !== '완료보고') return null;
      return accept
        ? { status: '종결', doneDate: today(), history: [...arr(data.history), event('closed', `${name}님이 확인했어요. 고마워요!`)] }
        : { status: '반려', history: [...arr(data.history), event('rejected', `${name}님이 다시 부탁했어요.${reason ? ` (${reason})` : ''}`)] };
    });
    if (patch) apply(id, patch);
    return !!patch;
  }

  const addComment =(id, text) => FC.db.addHistory(id, event('comment', `${FC.CONFIG.userName}: ${text}`));

  async function loadPhotos(id) {
    const photos = await FC.db.getPhotos(id);
    state.photos[id] = Object.fromEntries(Object.entries(photos).map(([k, v]) => [k, image(v)]));
  }

  /* ---------- 완료보고 ---------- */
  function getDraft(id) {
    if (state.drafts[id]) return state.drafts[id];
    const item = find(id);
    const saved = item.draft || {};
    const draft = {
      type: REPORT_TYPES.includes(saved.type) ? saved.type : '했어요',
      text: str(saved.text),
      photos: { action: null },
      notify: saved.notify ?? true,
      targets: saved.targets ? arr(saved.targets).map(str) : [FC.TRADES[0]],
      date: str(saved.date) || today(),
      summaryOpen: false,
      phraseOpen: false,
      saved: false,
      touched: {},
    };
    state.drafts[id] = draft;
    return draft;
  }

  const draftValues = ({ type, text, notify, targets, date }) => ({ type, text, notify, targets, date });

  async function saveDraft(id) {
    const values = draftValues(getDraft(id));
    await FC.db.saveDraft(id, values);
    apply(id, { draft: values });
  }

  function requirements(d) {
    const list = [['처리 방법', !!d.type], ['날짜', !!d.date]]; // 처리 내용은 선택
    const done = list.filter((r) => r[1]).length;
    return { done, total: list.length, ready: done === list.length, missing: list.filter((r) => !r[1]).map((r) => r[0]) };
  }

  async function submit(id) {
    const draft = getDraft(id);
    if (!requirements(draft).ready) return false;
    const report = { ...draftValues(draft), at: now() };
    const patch = await FC.db.transition(id, (data) => (canReport(data)
      ? { status: '완료보고', report, history: [...arr(data.history), event('reported', `${FC.CONFIG.userName}님이 다 했다고 알렸어요.`)] }
      : null), draft.photos);
    if (!patch) return false;
    apply(id, { ...patch, draft: null });
    delete state.photos[id];
    delete state.drafts[id];
    return true;
  }

  return {
    state, setItems, find, today, addDays, mmdd, weekday, dday, isPending, isSoon, canReport, matches, visibleItems,
    mine, requested, alerts, unreadCount, deleteIssue, canConfirm, review,
    getForm, formRequirements, createIssue, startWork, addComment, loadPhotos,
    getDraft, saveDraft, requirements, submit,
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
