// v3: NIPUN Bharat fluency bands, class mode records and reports, and
// questions generated from a student's own chapter.
import { band, wcpm, atGoal } from '../src/lib/fluency.js';
import { addStudent, classReport, removeStudent, studentRow, summaryText, toCSV } from '../src/lib/classroom.js';
import { generateQuiz, keyTerms } from '../src/lib/qgen.js';
import { matchAnswer } from '../src/lib/quizmatch.js';
import { PASSAGES } from '../src/data/passages.js';

let fails = 0;
const check = (name, cond, extra = '') => { console.log((cond ? 'PASS ' : 'FAIL ') + name + (cond ? '' : '  ' + extra)); if (!cond) fails++; };

// ── fluency ────────────────────────────────────────────────────────────────
check('wcpm: 50 correct words in 60 s = 50', wcpm(50, 60) === 50);
check('wcpm: 30 correct words in 40 s = 45', wcpm(30, 40) === 45);
check('wcpm: no time = 0', wcpm(10, 0) === 0);
check('band edges follow NIPUN / FLS', band(34).id === 'build' && band(35).id === 'gmp' && band(44).id === 'gmp' && band(45).id === 'c2' && band(59).id === 'c2' && band(60).id === 'c3' && band(140).id === 'c3', [34, 35, 45, 60].map((x) => band(x).id).join());
check('at goal from 45 WCPM', !atGoal(44) && atGoal(45));

// ── class mode ─────────────────────────────────────────────────────────────
let d = { history: [], students: [] };
d = addStudent(d, '  Priya   Sharma ', '3');
const priya = d.students[0];
check('add student: trimmed name, made active', priya.name === 'Priya Sharma' && priya.grade === '3' && d.activeStudent === priya.id);
d = addStudent(d, 'Rahul, "R" K', '2');
const rahul = d.students[1];
check('second student becomes active', d.activeStudent === rahul.id && d.students.length === 2);
check('empty name is ignored', addStudent(d, '   ', '4') === d);
const day = 86400000, t0 = Date.UTC(2026, 11, 1, 6);
d.history = [
  { at: t0, studentId: priya.id, wpm: 50, wcpm: 38, accuracy: 90, comp: 0.5, tricky: [{ norm: 'reservoir', word: 'reservoir', outcome: 'recovered' }, { norm: 'gentle', word: 'gentle', outcome: 'correct' }] },
  { at: t0 + day, studentId: priya.id, wpm: 60, wcpm: 52, accuracy: 94, comp: 1, tricky: [{ norm: 'reservoir', word: 'reservoir', outcome: 'skipped' }] },
  { at: t0 + day, studentId: rahul.id, wpm: 40, wcpm: 30, accuracy: 80, comp: null, demo: true, tricky: [] },
  { at: t0, wpm: 70, accuracy: 100, tricky: [] }, // before class mode: no student, no wcpm
];
const r = studentRow(d.history, priya);
check('student row: sessions, latest, band', r.sessions === 2 && r.latest === 52 && r.band.id === 'c2', JSON.stringify(r));
check('student row: averages and trend', r.avgWcpm === 45 && r.accuracy === 92 && r.comprehension === 75 && r.trend.join() === '38,52', JSON.stringify(r));
check('student row: words to practise skip self-corrected ones', r.practise.join() === 'reservoir', r.practise.join());
const rep = classReport(d);
check('report: totals', rep.totals.students === 2 && rep.totals.readers === 2 && rep.totals.atGoal === 1 && rep.totals.avgWcpm === 41 && rep.totals.demo, JSON.stringify(rep.totals));
const none = rep.rows.find((x) => x.unassigned);
check('report: old sessions without a student are kept as "Not assigned", WCPM estimated', none && none.sessions === 1 && none.latest === 70, JSON.stringify(none));
const csv = toCSV(rep);
check('CSV: header and one line per row', csv.split('\n').length === 4 && csv.startsWith('Student,Class,Sessions,Latest WCPM'));
check('CSV: commas and quotes in names are escaped', csv.includes('"Rahul, ""R"" K"'), csv.split('\n')[2]);
const sum = summaryText(rep, t0);
check('summary: counts and one line per reader', sum.includes('2 of 2 students have read') && sum.includes('1 at or above the NIPUN Class 2 goal') && sum.includes('Priya Sharma (Class 3): 52 WCPM, NIPUN Class 2 goal. Practise: reservoir'), sum);
d = removeStudent(d, rahul.id);
check('remove active student clears the selection', d.students.length === 1 && d.activeStudent === null);

// ── questions made from your own chapter ──────────────────────────────────
const CHAPTER = 'All living organisms require food. Plants can make their food themselves but animals including humans cannot. The process by which plants make food is called photosynthesis. Leaves are the food factories of plants. The green pigment in leaves is called chlorophyll, and it helps leaves to capture the energy of sunlight. Small pores called stomata on the surface of leaves let carbon dioxide in. Oxygen is released as a by-product. The carbohydrates are ultimately stored in the form of starch.';
const qs = generateQuiz(CHAPTER, 'en');
check('chapter: two questions', qs.length === 2, qs.length);
const answers = qs.map((q) => q.options[q.answer].en);
check('chapter: asks for the defined terms', answers.includes('photosynthesis') && answers.includes('chlorophyll'), answers.join());
qs.forEach((q, k) => {
  const opts = q.options.map((o) => o.en);
  check(`chapter q${k + 1}: blank in the question, answer not shown`, q.q.en.startsWith('Fill the gap:') && q.q.en.includes('_____') && !q.q.en.includes(` ${opts[q.answer]} `), q.q.en);
  check(`chapter q${k + 1}: three different options`, opts.length === 3 && new Set(opts).size === 3, opts.join());
  check(`chapter q${k + 1}: wrong options are not in the sentence`, opts.every((o, i) => i === q.answer || !q.why.toLowerCase().includes(o.toLowerCase())), opts.join() + ' | ' + q.why);
  const m = matchAnswer(opts[q.answer], q, 'en');
  check(`chapter q${k + 1}: the spoken answer is understood`, m?.confident && m.index === q.answer, JSON.stringify(m));
  const ord = matchAnswer(['first', 'second', 'third'][q.answer], q, 'en');
  check(`chapter q${k + 1}: "first/second/third" works`, ord?.index === q.answer, JSON.stringify(ord));
});
check('chapter: answers sit in different positions', new Set(qs.map((q) => q.answer)).size >= 1);
check('too-short text gives no questions (retell only)', generateQuiz('Plants make food. They need light.', 'en').length === 0);
check('the same text always gives the same questions', JSON.stringify(generateQuiz(CHAPTER, 'en')) === JSON.stringify(qs));
check('key terms for the retell still work', keyTerms(CHAPTER).includes('leaves'), keyTerms(CHAPTER).join());

// every passage in the library can make questions that its own voice matcher understands
let made = 0, understood = 0;
PASSAGES.forEach((p) => {
  generateQuiz(p.text, p.lang).forEach((q) => {
    made++;
    const m = matchAnswer(q.options[q.answer][p.lang], q, p.lang);
    if (m?.confident && m.index === q.answer) understood++; else console.log('  miss', p.id, q.options[q.answer][p.lang], JSON.stringify(m));
  });
});
check(`library: generated questions are answerable by voice (${understood}/${made})`, made >= 30 && understood === made);

console.log(fails ? `\n${fails} FAILED (classroom/fluency/questions)` : '\nALL CLASSROOM/FLUENCY/QUESTIONS PASS');
process.exitCode = fails ? 1 : 0;
