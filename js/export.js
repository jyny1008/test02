// 정리된 결과를 앱/원본 엑셀 없이도 열어볼 수 있는 독립형(standalone) HTML로 내보낸다.
// 스타일은 style.css를 fetch하지 않고 여기에 그대로 복제해둔다 — index.html을
// file://로 직접 열어 쓰는 경우 fetch가 CORS로 막힐 수 있기 때문.
const SHARE_DOC_STYLE = `
* { box-sizing: border-box; }
body {
  font-family: "Apple SD Gothic Neo", "Malgun Gothic", -apple-system, sans-serif;
  margin: 0;
  padding: 0 24px 48px;
  background: #f7f8fa;
  color: #1f2328;
}
header { padding: 32px 0 16px; }
h1 { margin: 0 0 4px; font-size: 24px; }
.sub { margin: 0; color: #57606a; font-size: 14px; }
.tabs { display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 16px; }
.tab {
  border: 1px solid #d0d7de; background: #fff; border-radius: 999px;
  padding: 6px 14px; font-size: 13px; cursor: pointer; color: #24292f;
}
.tab:hover { background: #f3f4f6; }
.tab.active { background: #0969da; border-color: #0969da; color: #fff; }
.tab-warning { border-color: #d4a72c; color: #7d5b00; }
.tab-warning.active { background: #d4a72c; border-color: #d4a72c; color: #fff; }
.table-container { background: #fff; border: 1px solid #d0d7de; border-radius: 8px; padding: 20px; }
.table-container h2 { margin: 0 0 12px; font-size: 18px; }
table { width: 100%; border-collapse: collapse; font-size: 14px; }
th, td { text-align: left; padding: 8px 10px; border-bottom: 1px solid #eaeef2; }
th { background: #f6f8fa; font-weight: 600; white-space: nowrap; }
tbody tr:hover { background: #f6f8fa; }
.class-panel[hidden] { display: none; }
`;

const SHARE_DOC_SCRIPT = `
document.querySelectorAll('.tab').forEach((btn) => {
  btn.addEventListener('click', () => {
    const key = btn.dataset.class;
    document.querySelectorAll('.tab').forEach((b) => b.classList.toggle('active', b === btn));
    document.querySelectorAll('.class-panel').forEach((p) => { p.hidden = p.dataset.class !== key; });
  });
});
`;

function buildShareTabs(sortedKeys, unclassifiedCount) {
  const nav = document.createElement('nav');
  nav.className = 'tabs';

  sortedKeys.forEach((key, idx) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'tab' + (idx === 0 ? ' active' : '');
    btn.dataset.class = key;
    btn.textContent = key;
    nav.appendChild(btn);
  });

  if (unclassifiedCount > 0) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'tab tab-warning' + (sortedKeys.length === 0 ? ' active' : '');
    btn.dataset.class = '미분류';
    btn.textContent = `미분류 (${unclassifiedCount})`;
    nav.appendChild(btn);
  }

  return nav;
}

function buildSharePanels(sortedKeys, groups, unclassified) {
  const section = document.createElement('section');
  section.className = 'table-container';

  sortedKeys.forEach((key, idx) => {
    const panel = document.createElement('div');
    panel.className = 'class-panel';
    panel.dataset.class = key;
    if (idx !== 0) panel.hidden = true;
    panel.appendChild(buildClassTable(key, groups.get(key).students));
    section.appendChild(panel);
  });

  if (unclassified.length > 0) {
    const panel = document.createElement('div');
    panel.className = 'class-panel';
    panel.dataset.class = '미분류';
    if (sortedKeys.length > 0) panel.hidden = true;
    panel.appendChild(buildClassTable('미분류 (학번 확인 필요)', unclassified));
    section.appendChild(panel);
  }

  return section;
}

function formatTimestamp(date) {
  const pad = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function buildShareableDocument(state) {
  const { sortedKeys, groups, unclassified } = state;
  const generatedAt = formatTimestamp(new Date());

  const body = document.createElement('div');

  const header = document.createElement('header');
  const h1 = document.createElement('h1');
  h1.textContent = '학급별 학생 선택 현황';
  header.appendChild(h1);
  const sub = document.createElement('p');
  sub.className = 'sub';
  sub.textContent = `공유용 스냅샷 · 생성일시 ${generatedAt} (이후 원본 데이터가 바뀌어도 이 파일 내용은 갱신되지 않습니다)`;
  header.appendChild(sub);
  body.appendChild(header);

  const main = document.createElement('main');
  main.appendChild(buildShareTabs(sortedKeys, unclassified.length));
  main.appendChild(buildSharePanels(sortedKeys, groups, unclassified));
  body.appendChild(main);

  return `<!DOCTYPE html>
<html lang="ko">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>학급별 학생 선택 현황 (공유본)</title>
<style>${SHARE_DOC_STYLE}</style>
</head>
<body>
${body.innerHTML}
<script>${SHARE_DOC_SCRIPT}</script>
</body>
</html>
`;
}

function downloadShareableHtml(state) {
  const html = buildShareableDocument(state);
  const blob = new Blob([html], { type: 'text/html' });
  const url = URL.createObjectURL(blob);

  const pad = (n) => String(n).padStart(2, '0');
  const now = new Date();
  const stamp = `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}_${pad(now.getHours())}${pad(now.getMinutes())}`;

  const a = document.createElement('a');
  a.href = url;
  a.download = `학급별_학생_선택_현황_${stamp}.html`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
