/*
 * Firestore 접근은 이 파일에만 둡니다.
 *   issues/{FC-연도-번호}         지적, 처리 이력, 임시저장(draft), 완료보고(report)
 *   issues/{id}/photos/{이름}     사진(압축한 data URL). 문서 1MB 제한 때문에 분리
 *   counters/issues-{연도}        지적 번호 발급
 */
FC.db = (() => {
  const SDK = 'https://www.gstatic.com/firebasejs/13.5.0/';
  const ISSUES = 'issues';
  const COUNTERS = 'counters';
  let fs;
  let db;

  const issueRef = (id) => fs.doc(db, ISSUES, id);
  const photoRef = (id, name) => fs.doc(db, ISSUES, id, 'photos', name);

  /* 지적 목록을 실시간 구독 */
  async function connect(onItems, onError) {
    try {
      const [core, firestore] = await Promise.all([import(SDK + 'firebase-app.js'), import(SDK + 'firebase-firestore.js')]);
      fs = firestore;
      db = fs.getFirestore(core.initializeApp(FC.CONFIG.firebase));
    } catch (error) {
      onError({ code: 'sdk' });
      return;
    }
    fs.onSnapshot(fs.collection(db, ISSUES), (snap) => {
      /* 오프라인일 때의 빈 캐시는 '0건'이 아니므로 무시 */
      if (snap.empty && snap.metadata.fromCache) return;
      onItems(snap.docs.map((doc) => ({ ...doc.data(), id: doc.id })));
    }, onError);
  }

  /* 번호 발급과 저장을 한 트랜잭션으로 처리해 번호가 겹치지 않게 함 */
  function createIssue(year, data, photos) {
    const counter = fs.doc(db, COUNTERS, `issues-${year}`);
    return fs.runTransaction(db, async (tx) => {
      const last = (await tx.get(counter)).data()?.last || 0;
      const id = `FC-${year}-${String(last + 1).padStart(4, '0')}`;
      tx.set(counter, { last: last + 1 });
      tx.set(issueRef(id), { ...data, createdAt: fs.serverTimestamp() });
      photos.forEach((src, i) => tx.set(photoRef(id, `site-${i}`), { src }));
      return id;
    });
  }

  /*
   * 최신 문서를 읽어 build(data)가 돌려준 값만 갱신. null이면 아무것도 쓰지 않음.
   * photos: { 이름: dataURL 또는 null(삭제) }
   */
  function transition(id, build, photos = {}) {
    return fs.runTransaction(db, async (tx) => {
      const snap = await tx.get(issueRef(id));
      const patch = snap.exists() ? build(snap.data()) : null;
      if (!patch) return null;
      tx.update(issueRef(id), { ...patch, draft: patch.report ? fs.deleteField() : snap.data().draft || null });
      Object.entries(photos).forEach(([name, src]) => {
        if (src) tx.set(photoRef(id, name), { src });
        else tx.delete(photoRef(id, name));
      });
      return patch;
    });
  }

  const addHistory = (id, entry) => fs.updateDoc(issueRef(id), { history: fs.arrayUnion(entry) });
  const saveDraft = (id, draft) => fs.updateDoc(issueRef(id), { draft });

  async function getPhotos(id) {
    const snap = await fs.getDocs(fs.collection(db, ISSUES, id, 'photos'));
    return Object.fromEntries(snap.docs.map((doc) => [doc.id, doc.data().src]));
  }

  /* 글과 딸린 사진을 함께 삭제 (관리자 모드 전용) */
  async function deleteIssue(id) {
    const photos = await fs.getDocs(fs.collection(db, ISSUES, id, 'photos'));
    await Promise.all(photos.docs.map((p) => fs.deleteDoc(p.ref)));
    await fs.deleteDoc(issueRef(id));
  }

  return { connect, createIssue, transition, addHistory, saveDraft, getPhotos, deleteIssue };
})();
