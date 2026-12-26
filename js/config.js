window.FC = window.FC || {};

FC.CONFIG = {
  /* 로그인이 없으므로 처리 이력에 남길 이름을 여기서 정합니다 */
  userName: '설계 담당자',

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

FC.TRADES = ['건축', '구조', '기계', '전기', '소방'];
