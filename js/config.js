window.FC = window.FC || {};

/* 받는 사람(예전 '공종') = 가족 역할 */
FC.TRADES = ['왕', '여왕', '공주'];

/* 내부 상태값은 그대로 두고, 화면에는 가족용 이름으로 보여줍니다 */
FC.STATUS_LABEL = { '접수': '부탁함', '대응중': '하는 중', '완료보고': '다 했어요', '종결': '확인 완료', '반려': '다시 부탁' };
FC.statusLabel = (s) => FC.STATUS_LABEL[s] || s;

/*
 * 역할: 이 기기(브라우저)에 저장됩니다. 한 번 고르면 다음부터 자동으로 적용돼요.
 * 로그인이 없으므로 보안 장치가 아니라 '누구인지 표시'하는 용도입니다.
 */
FC.role = (() => {
  const KEY = 'fc.role';
  const ADMIN = 'fc.admin';
  const seenKey = (r) => `fc.seen.${r}`;
  const read = (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  const write = (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* 저장 불가 환경 */ } };
  const remove = (k) => { try { localStorage.removeItem(k); } catch (e) { /* 무시 */ } };

  const INFO = {
    '왕': { mascot: 'hachiware', crown: '#FFD84D', text: '가족의 왕' },
    '여왕': { mascot: 'chiikawa', crown: '#FF8FB5', text: '가족의 여왕' },
    '공주': { mascot: 'usagi', crown: '#8FD0FF', text: '가족의 공주' },
  };

  const get = () => { const v = read(KEY); return FC.TRADES.includes(v) ? v : null; };
  const isKing = () => get() === '왕';
  return {
    INFO, get, isKing,
    set(role) {
      if (!FC.TRADES.includes(role)) return;
      write(KEY, role);
      if (!read(seenKey(role))) write(seenKey(role), String(Date.now()));
      if (role !== '왕') remove(ADMIN);
    },
    /* 관리자 모드: 왕만 켤 수 있음 */
    isAdmin: () => isKing() && read(ADMIN) === '1',
    setAdmin(on) { if (on && isKing()) write(ADMIN, '1'); else remove(ADMIN); },
    seen: () => Number(read(seenKey(get()))) || 0,
    markSeen() { if (get()) write(seenKey(get()), String(Date.now())); },
  };
})();

FC.CONFIG = {
  /* 처리 이력에 남길 이름 = 지금 고른 역할 */
  get userName() { return FC.role.get() || '가족'; },

  /* Firebase 웹 설정값 (브라우저에 공개되는 값이며, 접근 제어는 Firestore 규칙이 담당) */
  firebase: {
    apiKey: 'AIzaSyDqlSJerO0fcp6T75RccXvIfcqN2RECmg8',
    authDomain: 'test-dashboard-a310f.firebaseapp.com',
    projectId: 'test-dashboard-a310f',
    storageBucket: 'test-dashboard-a310f.firebasestorage.app',
    messagingSenderId: '938956456803',
    appId: '1:938956456803:web:07d6aad724f197ec68c956',
  },
};
