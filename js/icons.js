window.FC = window.FC || {};

/* 24px 라인 아이콘 (round). 경로는 디자인 캔버스와 동일 */
FC.icon = (() => {
  const P = {
    search: 'M11 18a7 7 0 1 0 0-14a7 7 0 0 0 0 14z M20 20l-4-4',
    bell: 'M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15z M10 21h4',
    pending: 'M6 4h12v16H6z M9 9h6 M9 13h4',
    clock: 'M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18z M12 7v5l3 2',
    check: 'M5 12l5 5L20 7',
    chevronDown: 'M6 9l6 6 6-6',
    chevronLeft: 'M15 5l-7 7 7 7',
    sort: 'M8 4v16 M4 16l4 4 4-4 M16 20V4 M12 8l4-4 4 4',
    issues: 'M9 4h6a1 1 0 0 1 1 1v1H8V5a1 1 0 0 1 1-1z M8 6H6a1 1 0 0 0-1 1v13a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V7a1 1 0 0 0-1-1h-2 M9 12h6 M9 16h4',
    issuesDone: 'M9 4h6a1 1 0 0 1 1 1v1H8V5a1 1 0 0 1 1-1z M8 6H6a1 1 0 0 0-1 1v13a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V7a1 1 0 0 0-1-1h-2 M9 14l2 2 4-4',
    tasks: 'M5 4h14a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1z M8.5 12l2.5 2.5 4.5-5',
    user: 'M12 12a4 4 0 1 0 0-8a4 4 0 0 0 0 8z M4 21a8 8 0 0 1 16 0',
    received: 'M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18z M12 12h.01',
    report: 'M6 3h8l4 4v14H6z M9 14l2 2 4-4',
    closed: 'M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18z M8 12l3 3 5-6',
    rejected: 'M9 14L4 9l5-5 M4 9h10a6 6 0 0 1 0 12h-3',
    urgent: 'M12 4l9 16H3z M12 10v4 M12 17h.01',
    normal: 'M5 9h14 M5 15h14',
    low: 'M6 10l6 6 6-6',
    more: 'M12 5h.01 M12 12h.01 M12 19h.01',
    file: 'M6 3h8l4 4v14H6z M14 3v4h4',
    eye: 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7-10-7-10-7z M12 9a3 3 0 1 0 0 6a3 3 0 0 0 0-6z',
    chat: 'M4 5h16v11H9l-5 4z',
    phrase: 'M5 4h14v12H9l-4 4z M9 9h6 M9 12h4',
    send: 'M4 12l16-8-6 16-3-7z',
    play: 'M7 5l12 7-12 7z',
    close: 'M6 6l12 12 M18 6L6 18',
    plus: 'M12 5v14 M5 12h14',
    camera: 'M4 8h3l2-3h6l2 3h3v11H4z M12 17a3.5 3.5 0 1 0 0-7a3.5 3.5 0 0 0 0 7z',
    lock: 'M5 11h14v10H5z M8 11V7a4 4 0 0 1 8 0v4',
    reset: 'M4 12a8 8 0 1 0 3-6.2 M4 4v4h4',
    pin: 'M12 21s-6-5.5-6-11a6 6 0 0 1 12 0c0 5.5-6 11-6 11z M12 10h.01',
    trash: 'M4 7h16 M9 7V4h6v3 M6 7l1 13h10l1-13 M10 11v6 M14 11v6',
    shield: 'M12 3l8 3v6c0 5-3.5 8-8 9c-4.5-1-8-4-8-9V6z M9 12l2 2 4-4',
  };
  return (name, size = 24, stroke = 1.75) =>
    `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${stroke}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${P[name]}"/></svg>`;
})();
