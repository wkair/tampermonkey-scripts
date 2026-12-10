export function configureMenu(menu) {
  const nav = menu.querySelector('nav');
  const paths = {
    '이전화': 'M12 6l-6 6 6 6 M19 6l-6 6 6 6',
    '이전 쪽': 'M15 5l-7 7 7 7',
    '다음 쪽': 'M9 5l7 7-7 7',
    '다음화': 'M5 6l6 6-6 6 M12 6l6 6-6 6',
    '책갈피': 'M6 4h12v17l-6-4-6 4z',
    '설정': 'M4 7h7m4 0h5 M4 17h3m4 0h9 M11 4v6 M9 14v6',
    '뷰어 나가기': 'M10 4H4v16h6 M9 12h12 M16 7l5 5-5 5',
    '메뉴 닫기': 'M6 6l12 12 M18 6L6 18'
  };
  for (const button of nav.querySelectorAll('button')) {
    const label = button.textContent;
    button.title = label;
    if (!button.hasAttribute('aria-label')) button.setAttribute('aria-label', label);
    button.innerHTML = '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="' + paths[label] + '"/></svg>';
  }
  const chapterTitle = document.createElement('span');
  chapterTitle.className = 'nv-chapter-title';
  const chapterHeading = document.createElement('div');
  chapterHeading.className = 'nv-chapter-heading';
  const chapterNumber = document.createElement('strong');
  chapterNumber.className = 'nv-chapter-number';
  chapterHeading.append(chapterNumber, chapterTitle);
  menu.prepend(chapterHeading);
  const pageNumber = document.createElement('span');
  pageNumber.className = 'nv-page-number';
  function updateHeader(position) {
    pageNumber.textContent = position;
    const title = document.querySelector('.theme-novel-title')?.textContent.trim() || '';
    const raw = document.querySelector('[data-theme-episode-bookmark]')?.dataset.bookmarkEpisodeNumber;
    const first = title.match(/^(?:제\s*)?(\d+)\s*화(?:\s*[·:]\s*|\s+|$)/);
    const last = title.match(/(?:^|\s*[·:]\s*|\s+)(?:제\s*)?(\d+)\s*화$/);
    const number = /^\d+$/.test(raw) ? raw : (last || first)?.[1];
    chapterNumber.hidden = !number;
    chapterNumber.textContent = number ? number + '화' : '';
    const match = [last, first].find(m => m && m[1] === number);
    chapterTitle.textContent = match ? title.replace(match[0], '').trim() : title;
    chapterTitle.title = title;
  }
  nav.children[1].after(pageNumber);

  const topActions = document.createElement('nav');
  topActions.setAttribute('aria-label','설정 및 메뉴 닫기');
  topActions.className = 'nv-top-actions';
  topActions.append(nav.querySelector('[title="설정"]'), nav.querySelector('[title="메뉴 닫기"]'));
  nav.className = 'nv-page-actions';
  menu.append(topActions);

  const panel = menu.querySelector('#nv-settings');
  const [decrease, value, increase] = panel.children;
  const fontRow = document.createElement('div');
  fontRow.className = 'nv-setting-row';
  const caption = document.createElement('span');
  caption.id = 'nv-font-caption';
  caption.textContent = '폰트 크기';
  const stepper = document.createElement('div');
  stepper.className = 'nv-stepper';
  stepper.setAttribute('role','group');
  stepper.setAttribute('aria-labelledby',caption.id);
  for (const [button, sign, name] of [[decrease,'−','폰트 크기 줄이기'],[increase,'+','폰트 크기 키우기']]) {
    button.textContent = sign;
    button.setAttribute('aria-label',name);
    button.title = name;
  }
  value.setAttribute('aria-live','polite');
  stepper.append(decrease,value,increase);
  fontRow.append(caption,stepper);
  panel.prepend(fontRow);
  return updateHeader;
}
