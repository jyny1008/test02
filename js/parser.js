// 엑셀 워크북 파싱: data 시트(학생 명단) + main 시트(수업별 인원/장소 조회표)

function parseStudentId(raw) {
  if (raw === null || raw === undefined || raw === '') return null;
  const num = Number(raw);
  if (!Number.isFinite(num) || num <= 0) return null;
  const s = String(Math.trunc(num)).padStart(5, '0');
  if (s.length !== 5) return null;
  const classNum = parseInt(s.slice(1, 3), 10);
  const studentNum = parseInt(s.slice(3, 5), 10);
  return {
    grade: s[0],
    classNum,
    studentNum,
    classLabel: `${s[0]}학년 ${classNum}반`,
  };
}

function parseCourseLookup(workbook) {
  const wsMain = workbook.Sheets['main'];
  const lookup = new Map();
  if (!wsMain) return lookup;

  // sheet_to_json({header:1}) returns arrays relative to the sheet's populated
  // range (here B4:D1000), so column indices are offset from the sheet's first
  // used column ("B"), not from column A. Locate "수업명" wherever it lands
  // instead of assuming a fixed index.
  const grid = XLSX.utils.sheet_to_json(wsMain, { header: 1, defval: null, blankrows: false });
  let headerRowIdx = -1;
  let nameColIdx = -1;
  for (let i = 0; i < grid.length; i++) {
    const colIdx = grid[i].indexOf('수업명');
    if (colIdx !== -1) {
      headerRowIdx = i;
      nameColIdx = colIdx;
      break;
    }
  }
  if (headerRowIdx === -1) return lookup;

  for (const row of grid.slice(headerRowIdx + 1)) {
    const name = row[nameColIdx];
    if (!name) continue;
    lookup.set(String(name).trim(), {
      headcount: row[nameColIdx + 1] ?? null,
      location: row[nameColIdx + 2] ?? null,
    });
  }
  return lookup;
}

function parseStudents(workbook) {
  const wsData = workbook.Sheets['data'];
  if (!wsData) throw new Error('워크북에 "data" 시트가 없습니다.');
  return XLSX.utils.sheet_to_json(wsData, { defval: null });
}

function groupStudents(students, courseLookup) {
  const groups = new Map();
  const unclassified = [];

  for (const row of students) {
    const parsed = parseStudentId(row['학번']);
    const courseName = row['수업'] != null ? String(row['수업']).trim() : '';
    const course = courseLookup.get(courseName);
    const record = {
      studentNum: parsed ? parsed.studentNum : null,
      rawId: row['학번'],
      name: row['이름'] ?? '',
      course: courseName || '-',
      location: course ? (course.location ?? '-') : '-',
      headcount: course ? (course.headcount ?? '-') : '-',
    };

    if (!parsed) {
      unclassified.push(record);
      continue;
    }

    const key = parsed.classLabel;
    if (!groups.has(key)) {
      groups.set(key, { grade: parsed.grade, classNum: parsed.classNum, students: [] });
    }
    groups.get(key).students.push(record);
  }

  for (const group of groups.values()) {
    group.students.sort((a, b) => a.studentNum - b.studentNum);
  }

  const sortedKeys = [...groups.keys()].sort((a, b) => {
    const ga = groups.get(a);
    const gb = groups.get(b);
    if (ga.grade !== gb.grade) return Number(ga.grade) - Number(gb.grade);
    return ga.classNum - gb.classNum;
  });

  return { sortedKeys, groups, unclassified };
}

function parseWorkbook(arrayBuffer) {
  const workbook = XLSX.read(arrayBuffer, { type: 'array' });
  const courseLookup = parseCourseLookup(workbook);
  const students = parseStudents(workbook);
  return groupStudents(students, courseLookup);
}
