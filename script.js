// ═══════════════════════════════════════════════
//  ECAT Pro — UET Peshawar Practice Portal
//  script.js
// ═══════════════════════════════════════════════

// ─── GLOBAL STATE ───────────────────────────────
let allQs       = [];       // Full question database from questions.js
let testQs      = [];       // Active question set for this session
let currentIdx  = 0;        // Current question index
let answered    = 0;        // Questions answered (not skipped)
let skipped     = 0;        // Questions skipped
let score       = 0;        // Correct answers count
let selectedOpt = null;     // Currently selected option value
let timerInterval = null;   // setInterval reference for the timer
let currentMode = '';       // 'Full' | 'Mathematics' | 'Physics' | 'Chemistry' | 'English'
let subjectScores = {};     // Per-subject correct/total counts
let customTime = 90;        // Custom test time in minutes
let customQuestions = 100;  // Custom number of questions


// ─── LOAD QUESTION DATABASE ─────────────────────
// Questions are loaded from questions.js in the front end.
// This avoids fetch restrictions when opening the page directly in a browser.


// ─── SCREEN 1: MODE SELECTION ────────────────────
function selectMode(mode) {
  currentMode = mode;

  // Clear all selected states
  document.querySelectorAll('.mock-card, .sub-card').forEach(c => c.classList.remove('selected'));

  if (mode === 'Full') {
    document.getElementById('card-full').classList.add('selected');
    document.getElementById('mode-label').textContent = 'FULL MOCK';
    document.getElementById('time-input').value = 90;
    document.getElementById('questions-input').value = 100;
  } else {
    document.getElementById('card-' + mode).classList.add('selected');
    document.getElementById('mode-label').textContent = mode.toUpperCase();
    document.getElementById('time-input').value = 30;
    document.getElementById('questions-input').value = 50;
  }

  // Enable the Start button after a mode is selected
  const startBtn = document.getElementById('btn-start');
  startBtn.classList.add('show');
}


// ─── SCREEN 2: TEST INITIATION ──────────────────
function initiateTest() {
  if (!currentMode) {
    alert('Please choose a test mode first.');
    return;
  }

  // Get custom settings
  customTime = parseInt(document.getElementById('time-input').value) || 90;
  customQuestions = parseInt(document.getElementById('questions-input').value) || 100;

  // Validate inputs
  if (customTime < 1 || customTime > 300) {
    alert('Time must be between 1 and 300 minutes.');
    return;
  }
  if (customQuestions < 1 || customQuestions > 1000) {
    alert('Number of questions must be between 1 and 1000.');
    return;
  }

  // Build the question set based on mode and custom settings
  const shuffle = arr => arr.sort(() => Math.random() - 0.5);
  const pick    = (subj, n) => shuffle(allQs.filter(q => q.subject === subj)).slice(0, n);

  if (currentMode === 'Full') {
    // Maintain UET ratio but scale to custom number
    const total = customQuestions;
    const mathCount = Math.round(total * 0.4);
    const physCount = Math.round(total * 0.35);
    const chemCount = Math.round(total * 0.15);
    const engCount  = total - mathCount - physCount - chemCount; // Ensure total matches

    testQs = shuffle([
      ...pick('Mathematics', mathCount),
      ...pick('Physics',     physCount),
      ...pick('Chemistry',   chemCount),
      ...pick('English',     engCount)
    ]);
  } else {
    // Subject practice: custom number of questions from chosen subject
    testQs = pick(currentMode, customQuestions);
  }

  if (testQs.length === 0) {
    alert('No questions found for this selection. Please check that questions.js uses the correct subject names.');
    return;
  }

  // Reset all counters
  currentIdx    = 0;
  answered      = 0;
  skipped       = 0;
  score         = 0;
  selectedOpt   = null;
  subjectScores = {
    Mathematics: { c: 0, t: 0 },
    Physics:     { c: 0, t: 0 },
    Chemistry:   { c: 0, t: 0 },
    English:     { c: 0, t: 0 }
  };

  showScreen('screen-test');
  document.getElementById('topbar-timer').style.display = 'flex';
  startTimer(customTime * 60);
  renderQuestion();
}


// ─── RENDER CURRENT QUESTION ────────────────────
function renderQuestion() {
  selectedOpt = null;
  const q       = testQs[currentIdx];
  const letters = ['A', 'B', 'C', 'D'];

  // Progress bar
  const pct = Math.round((currentIdx / testQs.length) * 100);
  document.getElementById('progress-fill').style.width = pct + '%';
  document.getElementById('q-num').textContent   = 'Question ' + (currentIdx + 1);
  document.getElementById('q-total').textContent = 'of ' + testQs.length;

  // Stats strip
  document.getElementById('stat-answered').textContent  = answered;
  document.getElementById('stat-skipped').textContent   = skipped;
  document.getElementById('stat-remaining').textContent = testQs.length - currentIdx;

  // Subject tag
  const tag = document.getElementById('q-subject-tag');
  tag.textContent = q.subject;
  tag.className   = 'q-subject-tag tag-' + q.subject;

  // Question text
  document.getElementById('q-text').textContent = q.question;

  // Option buttons
  const list = document.getElementById('opts-list');
  list.innerHTML = '';
  q.options.forEach((opt, i) => {
    const btn = document.createElement('button');
    btn.className = 'opt';
    btn.innerHTML = `<span class="opt-letter">${letters[i]}</span>${opt}`;
    btn.onclick   = () => selectOpt(btn, opt);
    list.appendChild(btn);
  });

  // Scroll to top of test screen
  window.scrollTo({ top: 0, behavior: 'smooth' });
}


// ─── SELECT AN OPTION ───────────────────────────
function selectOpt(btn, val) {
  document.querySelectorAll('.opt').forEach(b => b.classList.remove('selected'));
  btn.classList.add('selected');
  selectedOpt = val;
}


// ─── SAVE & NEXT ────────────────────────────────
function nextQuestion() {
  const q = testQs[currentIdx];

  if (selectedOpt !== null) {
    answered++;
    if (selectedOpt === q.correct_answer) {
      score++;
      if (subjectScores[q.subject]) subjectScores[q.subject].c++;
    }
    if (subjectScores[q.subject]) subjectScores[q.subject].t++;
  }

  currentIdx++;

  // Auto-submit when all questions are done
  if (currentIdx >= testQs.length) {
    submitTest();
    return;
  }

  renderQuestion();
}


// ─── SKIP QUESTION ──────────────────────────────
function skipQuestion() {
  skipped++;
  currentIdx++;

  // Loop back to start if end is reached (for revision)
  if (currentIdx >= testQs.length) {
    currentIdx = 0;
  }

  renderQuestion();
}


// ─── TIMER ──────────────────────────────────────
function startTimer(totalSeconds) {
  let t = totalSeconds;

  timerInterval = setInterval(() => {
    t--;
    const m   = Math.floor(t / 60);
    const s   = t % 60;
    document.getElementById('timer-text').textContent = m + ':' + (s < 10 ? '0' : '') + s;

    // Red warning when under 5 minutes
    const el = document.getElementById('topbar-timer');
    if (t <= 300) el.classList.add('warning');
    else          el.classList.remove('warning');

    // Time's up — auto submit
    if (t <= 0) {
      clearInterval(timerInterval);
      submitTest();
    }
  }, 1000);
}


// ─── SUBMIT FLOW ────────────────────────────────
function confirmSubmit() {
  document.getElementById('modal-overlay').classList.add('show');
}

function closeModal() {
  document.getElementById('modal-overlay').classList.remove('show');
}

function submitTest() {
  closeModal();
  clearInterval(timerInterval);
  document.getElementById('topbar-timer').style.display = 'none';

  const total = testQs.length;
  const wrong = answered - score;
  const pct   = total > 0 ? ((score / total) * 100).toFixed(1) : 0;

  // Grade thresholds
  let grade, msg;
  if      (pct >= 85) { grade = '🏆 Outstanding'; msg = 'Excellent! You are well prepared for UET.'; }
  else if (pct >= 70) { grade = '🥈 Very Good';   msg = 'Great performance. Keep practicing harder topics.'; }
  else if (pct >= 55) { grade = '🥉 Good';         msg = 'Decent score. Focus on your weak subjects.'; }
  else if (pct >= 40) { grade = '📘 Average';      msg = 'Needs improvement. Review concepts daily.'; }
  else                { grade = '📖 Needs Work';   msg = "Don't give up! Practice more every day."; }

  // Populate result screen
  document.getElementById('result-pct').innerHTML    = pct + '<sup>%</sup>';
  document.getElementById('result-grade').textContent = grade;
  document.getElementById('result-msg').textContent   = msg;
  document.getElementById('r-correct').textContent    = score;
  document.getElementById('r-wrong').textContent      = wrong;
  document.getElementById('r-skipped').textContent    = skipped;
  document.getElementById('r-total').textContent      = total;

  // Subject breakdown — only shown for Full Mock
  const bd = document.getElementById('r-breakdown');
  if (currentMode === 'Full') {
    bd.style.display = 'block';
    const subjects = ['Mathematics', 'Physics', 'Chemistry', 'English'];
    const colors   = ['#7B61FF',     '#F5A623', '#12B76A',   '#F04438'];
    const list     = document.getElementById('breakdown-list');
    list.innerHTML  = '';

    subjects.forEach((s, i) => {
      const d = subjectScores[s];
      if (!d || d.t === 0) return;
      const p = Math.round((d.c / d.t) * 100);
      list.innerHTML += `
        <div class="breakdown-item">
          <span class="bk-dot" style="background:${colors[i]}"></span>
          <span class="bk-name">${s}</span>
          <div class="bk-bar-wrap">
            <div class="bk-bar" style="width:${p}%;background:${colors[i]}"></div>
          </div>
          <span class="bk-score">${d.c}/${d.t}</span>
        </div>`;
    });
  } else {
    bd.style.display = 'none';
  }

  showScreen('screen-result');
}


// ─── RESTART ────────────────────────────────────
function restart() {
  testQs      = [];
  currentMode = '';
  document.querySelectorAll('.mock-card, .sub-card').forEach(c => c.classList.remove('selected'));
  document.getElementById('btn-start').classList.remove('show');
  showScreen('screen-mode');
}


// ─── UTILITY: SHOW SCREEN ───────────────────────
function showScreen(id) {
  document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
  document.getElementById(id).classList.add('active');
  window.scrollTo({ top: 0, behavior: 'smooth' });
}
