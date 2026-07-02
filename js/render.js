// DOM 렌더링: 학급 탭 + 학급별 학생 표
// 사용자가 업로드한 스프레드시트의 값(이름/수업명 등)은 신뢰할 수 없으므로
// innerHTML 대신 createElement/textContent만 사용한다.

function renderTabs(container, sortedKeys, unclassifiedCount, activeKey, onSelect) {
  container.textContent = '';

  for (const key of sortedKeys) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'tab' + (key === activeKey ? ' active' : '');
    btn.textContent = key;
    btn.addEventListener('click', () => onSelect(key));
    container.appendChild(btn);
  }

  if (unclassifiedCount > 0) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'tab tab-warning' + (activeKey === '미분류' ? ' active' : '');
    btn.textContent = `미분류 (${unclassifiedCount})`;
    btn.addEventListener('click', () => onSelect('미분류'));
    container.appendChild(btn);
  }
}

function buildClassTable(title, students) {
  const wrapper = document.createElement('div');

  const heading = document.createElement('h2');
  heading.textContent = `${title} (총 ${students.length}명)`;
  wrapper.appendChild(heading);

  const table = document.createElement('table');

  const thead = document.createElement('thead');
  const headRow = document.createElement('tr');
  ['번호', '이름', '선택 수업', '강의실/장소', '인원'].forEach((text) => {
    const th = document.createElement('th');
    th.textContent = text;
    headRow.appendChild(th);
  });
  thead.appendChild(headRow);
  table.appendChild(thead);

  const tbody = document.createElement('tbody');
  for (const s of students) {
    const tr = document.createElement('tr');

    const numTd = document.createElement('td');
    numTd.textContent = s.studentNum != null ? String(s.studentNum).padStart(2, '0') : (s.rawId ?? '-');
    tr.appendChild(numTd);

    const nameTd = document.createElement('td');
    nameTd.textContent = s.name;
    tr.appendChild(nameTd);

    const courseTd = document.createElement('td');
    courseTd.textContent = s.course;
    tr.appendChild(courseTd);

    const locTd = document.createElement('td');
    locTd.textContent = s.location;
    tr.appendChild(locTd);

    const countTd = document.createElement('td');
    countTd.textContent = s.headcount;
    tr.appendChild(countTd);

    tbody.appendChild(tr);
  }
  table.appendChild(tbody);
  wrapper.appendChild(table);

  return wrapper;
}

function renderClassTable(container, title, students) {
  container.textContent = '';
  container.appendChild(buildClassTable(title, students));
}
