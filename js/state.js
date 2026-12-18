/* StudySprint: state, storage aur validation.
   app.js se alag kiya gaya hissa; index.html ise order me load karta hai. */

'use strict';

  const refreshIcons = () => {
    if (window.lucide) window.lucide.createIcons();
  };

  // 1. Date helpers aur sample data
  const SESSIONS_KEY = 'studysprint_sessions_v1';
  const SETTINGS_KEY = 'studysprint_settings_v1';
  const INIT_FLAG_KEY = 'studysprint_initialized_v1';

  function getTodayStr() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  function addDaysStr(dateStr, delta) {
    const [y, m, d] = dateStr.split('-').map(Number);
    const dt = new Date(y, m - 1, d + delta);
    return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
  }

  function diffDays(a, b) {
    const [y1, m1, d1] = a.split('-').map(Number);
    const [y2, m2, d2] = b.split('-').map(Number);
    return Math.round((Date.UTC(y2, m2 - 1, d2) - Date.UTC(y1, m1 - 1, d1)) / 86400000);
  }

  function isRealDateString(str) {
    if (typeof str !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(str)) return false;
    const [y, m, d] = str.split('-').map(Number);
    const dt = new Date(y, m - 1, d);
    return dt.getFullYear() === y && dt.getMonth() === m - 1 && dt.getDate() === d;
  }

  function createSampleSessions() {
    const t = getTodayStr();
    return [
      { id: 'smp_1', date: t, subject: 'Maths', topic: 'Algebra & Quadratics', minutes: 45, confidence: 4, savedAt: new Date().toISOString() },
      { id: 'smp_2', date: addDaysStr(t, -1), subject: 'Physics', topic: 'Optics & Lenses', minutes: 75, confidence: 4, savedAt: new Date().toISOString() },
      { id: 'smp_3', date: addDaysStr(t, -1), subject: 'English', topic: 'Grammar & Comprehension', minutes: 35, confidence: 5, savedAt: new Date().toISOString() },
      { id: 'smp_4', date: addDaysStr(t, -2), subject: 'Maths', topic: 'Trigonometry Practice', minutes: 65, confidence: 3, savedAt: new Date().toISOString() },
      { id: 'smp_5', date: addDaysStr(t, -3), subject: 'Science', topic: 'Chemical Reactions', minutes: 50, confidence: 2, savedAt: new Date().toISOString() },
      { id: 'smp_6', date: addDaysStr(t, -4), subject: 'History', topic: 'Modern World Notes', minutes: 40, confidence: 4, savedAt: new Date().toISOString() },
      { id: 'smp_7', date: addDaysStr(t, -5), subject: 'Physics', topic: 'Electricity Numericals', minutes: 60, confidence: 3, savedAt: new Date().toISOString() },
      { id: 'smp_8', date: addDaysStr(t, -6), subject: 'Maths', topic: 'Coordinate Geometry', minutes: 55, confidence: 4, savedAt: new Date().toISOString() }
    ];
  }

  function createDefaultSettings() {
    return {
      studentName: 'Lokesh Lal Majhi',
      weeklyGoalHours: 10,
      examName: 'Board Exams',
      examDate: addDaysStr(getTodayStr(), 42)
    };
  }

  let sessions = loadInitialSessions();
  let settings = loadInitialSettings();
  let selectedDayIdx = 5;
  let activeTier = 'weak';
  let pendingDeleteId = null;

  // Notes & recall: device-local, same place the sessions live.
  const NOTES_KEY = 'studysprint.notes';
  const RECALL_KEY = 'studysprint.recall';
  let noteStore = readStore(NOTES_KEY);
  let recallStore = readStore(RECALL_KEY);
  const SHORT_KEY = 'ss-short-notes-v1';
  let shortStore = readStore(SHORT_KEY);
  let activeNoteTopic = null;

  function readStore(key) {
    try {
      const raw = localStorage.getItem(key);
      const parsed = raw ? JSON.parse(raw) : {};
      return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
    } catch {
      return {};
    }
  }

  function writeStores() {
    try {
      localStorage.setItem(NOTES_KEY, JSON.stringify(noteStore));
      localStorage.setItem(RECALL_KEY, JSON.stringify(recallStore));
      localStorage.setItem(SHORT_KEY, JSON.stringify(shortStore));
    } catch {
      /* storage full or blocked: the note stays in the box on screen */
    }
  }

  const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
  function loadInitialSessions() {
    try {
      const initialized = localStorage.getItem(INIT_FLAG_KEY);
      const raw = localStorage.getItem(SESSIONS_KEY);
      if (!initialized && !raw) {
        const sample = createSampleSessions();
        localStorage.setItem(SESSIONS_KEY, JSON.stringify(sample));
        localStorage.setItem(INIT_FLAG_KEY, '1');
        return sample;
      }
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed.filter((r) => validateSessionObject(r).valid) : [];
    } catch {
      return [];
    }
  }

  function loadInitialSettings() {
    try {
      const raw = localStorage.getItem(SETTINGS_KEY);
      if (!raw) {
        const def = createDefaultSettings();
        localStorage.setItem(SETTINGS_KEY, JSON.stringify(def));
        return def;
      }
      const p = JSON.parse(raw);
      return {
        studentName: typeof p.studentName === 'string' ? p.studentName.slice(0, 40) : '',
        weeklyGoalHours: Number.isFinite(Number(p.weeklyGoalHours)) && Number(p.weeklyGoalHours) > 0 ? Number(p.weeklyGoalHours) : 10,
        examName: typeof p.examName === 'string' ? p.examName.slice(0, 50) : '',
        examDate: typeof p.examDate === 'string' && isRealDateString(p.examDate) ? p.examDate : ''
      };
    } catch {
      return createDefaultSettings();
    }
  }

  function saveSessions() {
    localStorage.setItem(SESSIONS_KEY, JSON.stringify(sessions));
    localStorage.setItem(INIT_FLAG_KEY, '1');
  }

  function saveSettings() {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  }

  // 2. Validation
  function validateSessionObject(raw) {
    const errors = {};
    const today = getTodayStr();
    const date = typeof raw.date === 'string' ? raw.date.trim() : '';
    if (!date) errors.date = 'Date is required.';
    else if (!isRealDateString(date)) errors.date = 'Enter a real calendar date.';
    else if (date < '2000-01-01') errors.date = 'Date cannot be before 2000-01-01.';
    else if (date > today) errors.date = 'Date cannot be in the future.';

    const subject = typeof raw.subject === 'string' ? raw.subject.trim() : '';
    if (!subject) errors.subject = 'Subject is required.';
    else if (subject.length > 40) errors.subject = 'Max 40 characters.';

    const minRaw = raw.minutes !== undefined && raw.minutes !== null ? String(raw.minutes).trim() : '';
    if (!minRaw) errors.minutes = 'Minutes required.';
    else if (!/^\d+$/.test(minRaw) || Number(minRaw) < 1 || Number(minRaw) > 1440) {
      errors.minutes = 'Whole number 1 to 1440.';
    }

    const confRaw = raw.confidence !== undefined && raw.confidence !== null ? String(raw.confidence).trim() : '';
    if (!/^[1-5]$/.test(confRaw)) errors.confidence = 'Select confidence 1 to 5.';

    const topic = typeof raw.topic === 'string' ? raw.topic.trim().slice(0, 80) : '';
    return {
      valid: Object.keys(errors).length === 0,
      errors,
      clean: {
        id: typeof raw.id === 'string' && raw.id.trim() ? raw.id.trim() : `ss_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        date,
        subject,
        topic,
        minutes: Number(minRaw),
        confidence: Number(confRaw),
        savedAt: typeof raw.savedAt === 'string' && raw.savedAt ? raw.savedAt : new Date().toISOString()
      }
    };
  }

  function formatDuration(mins) {
    const m = Math.max(0, Math.round(mins));
    const h = Math.floor(m / 60);
    const rem = m % 60;
    return h === 0 ? `${rem}m` : `${h}h ${rem}m`;
  }

  function esc(str) {
    return String(str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

