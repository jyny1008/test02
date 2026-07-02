(function () {
  const fileInput = document.getElementById('file-input');
  const errorBox = document.getElementById('error-box');
  const tabsEl = document.getElementById('tabs');
  const tableEl = document.getElementById('table-container');
  const exportBtn = document.getElementById('export-btn');

  let state = null; // { sortedKeys, groups, unclassified }
  let activeKey = null;

  function showError(message) {
    errorBox.textContent = message;
    errorBox.hidden = !message;
  }

  function showClass(key) {
    activeKey = key;
    renderTabs(tabsEl, state.sortedKeys, state.unclassified.length, activeKey, showClass);

    if (key === '미분류') {
      renderClassTable(tableEl, '미분류 (학번 확인 필요)', state.unclassified);
      return;
    }
    const group = state.groups.get(key);
    renderClassTable(tableEl, key, group.students);
  }

  fileInput.addEventListener('change', () => {
    const file = fileInput.files[0];
    if (!file) return;

    showError('');
    tabsEl.textContent = '';
    tableEl.textContent = '';
    exportBtn.disabled = true;

    const reader = new FileReader();
    reader.onerror = () => showError('파일을 읽는 중 오류가 발생했습니다.');
    reader.onload = () => {
      try {
        state = parseWorkbook(reader.result);
        if (state.sortedKeys.length === 0 && state.unclassified.length === 0) {
          showError('업로드한 파일에서 학생 데이터를 찾을 수 없습니다. "data" 시트 구성을 확인해주세요.');
          return;
        }
        const firstKey = state.sortedKeys[0] || '미분류';
        showClass(firstKey);
        exportBtn.disabled = false;
      } catch (err) {
        console.error(err);
        showError('파일을 분석할 수 없습니다. 샘플과 동일한 구조(data/main 시트)인지 확인해주세요.');
      }
    };
    reader.readAsArrayBuffer(file);
  });

  exportBtn.addEventListener('click', () => {
    if (!state) return;
    downloadShareableHtml(state);
  });
})();
