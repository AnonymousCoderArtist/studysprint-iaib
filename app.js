var STORE_KEY = "studysprint.sessions";
var GOAL_KEY = "studysprint.goalHours";
var EXAM_KEY = "studysprint.exam";
var NAME_KEY = "studysprint.name";
var DEFAULT_GOAL = 10;

// date ke chhote helper functions
function pad2(n) {
  return (n < 10 ? "0" : "") + n;
}

function dateStr(d) {
  return d.getFullYear() + "-" + pad2(d.getMonth() + 1) + "-" + pad2(d.getDate());
}

function todayStr() {
  return dateStr(new Date());
}

function parseDay(s) {
  var parts = s.split("-");
  return new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
}

function addDays(s, n) {
  var d = parseDay(s);
  d.setDate(d.getDate() + n);
  return dateStr(d);
}

// "this week" matlab aaj + pichle 6 din (guide ka rule)
function last7Days() {
  var days = [];
  for (var i = 6; i >= 0; i--) {
    days.push(addDays(todayStr(), -i));
  }
  return days;
}

function prettyDate(s) {
  var d = parseDay(s);
  var names = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  var months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  return names[d.getDay()] + ", " + d.getDate() + " " + months[d.getMonth()];
}

function fmtMinutes(mins) {
  if (mins < 60) return mins + " min";
  var h = Math.floor(mins / 60);
  var m = mins % 60;
  if (m === 0) return h + " h";
  return h + " h " + m + " min";
}

function fmtHours(mins) {
  var h = mins / 60;
  return (Math.round(h * 10) / 10) + "";
}

function cleanText(s) {
  return (s || "").trim().replace(/\s+/g, " ");
}

// form ke saare checks yahin hain, galat input pe error milta hai
function validateEntry(entry, today) {
  var errors = {};
  var date = cleanText(entry.date);
  var subject = cleanText(entry.subject);
  var topic = cleanText(entry.topic);
  var minutes = Number(entry.minutes);
  var confidence = Number(entry.confidence);

  if (!date) {
    errors.date = "Please pick a date.";
  } else if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || isNaN(parseDay(date).getTime())) {
    errors.date = "That date does not look right.";
  } else if (date > today) {
    errors.date = "Date cannot be in the future.";
  } else if (date < "2000-01-01") {
    errors.date = "That date is too old to be real.";
  }

  if (!subject) {
    errors.subject = "Please write the subject.";
  } else if (subject.length > 40) {
    errors.subject = "Subject name is too long.";
  }

  if (topic.length > 60) {
    errors.topic = "Topic is too long.";
  }

  if (entry.minutes === "" || entry.minutes === null || entry.minutes === undefined) {
    errors.minutes = "Please enter the minutes.";
  } else if (isNaN(minutes) || !isFinite(minutes)) {
    errors.minutes = "Minutes must be a number.";
  } else if (minutes <= 0) {
    errors.minutes = "Minutes must be more than 0.";
  } else if (minutes > 1440) {
    errors.minutes = "A day only has 1440 minutes.";
  } else if (Math.floor(minutes) !== minutes) {
    errors.minutes = "Use whole minutes only.";
  }

  if (!confidence || isNaN(confidence) || confidence < 1 || confidence > 5) {
    errors.confidence = "Pick a confidence from 1 to 5.";
  }

  return { ok: Object.keys(errors).length === 0, errors: errors };
}

function weekSessions(sessions) {
  var days = last7Days();
  return sessions.filter(function (s) {
    return days.indexOf(s.date) !== -1;
  });
}

function weekMinutes(sessions) {
  return weekSessions(sessions).reduce(function (sum, s) {
    return sum + s.minutes;
  }, 0);
}

function todayMinutes(sessions) {
  var t = todayStr();
  return sessions.filter(function (s) {
    return s.date === t;
  }).reduce(function (sum, s) {
    return sum + s.minutes;
  }, 0);
}

function subjectMinutes(sessions) {
  var map = {};
  weekSessions(sessions).forEach(function (s) {
    map[s.subject] = (map[s.subject] || 0) + s.minutes;
  });
  return map;
}

// sabse kam average confidence wala subject = weakest
function weakestSubject(sessions) {
  var stats = {};
  sessions.forEach(function (s) {
    if (!stats[s.subject]) stats[s.subject] = { total: 0, count: 0, minutes: 0 };
    stats[s.subject].total += s.confidence;
    stats[s.subject].count += 1;
    stats[s.subject].minutes += s.minutes;
  });
  var weakest = null;
  Object.keys(stats).forEach(function (name) {
    var avg = stats[name].total / stats[name].count;
    if (!weakest || avg < weakest.avg || (avg === weakest.avg && stats[name].minutes < weakest.minutes)) {
      weakest = { subject: name, avg: avg, minutes: stats[name].minutes };
    }
  });
  return weakest;
}

function daysSinceSubject(sessions, subject) {
  var best = null;
  sessions.forEach(function (s) {
    if (s.subject.toLowerCase() === subject.toLowerCase()) {
      if (!best || s.date > best) best = s.date;
    }
  });
  if (!best) return null;
  var diff = parseDay(todayStr()) - parseDay(best);
  return Math.round(diff / 86400000);
}

function allSubjects(sessions) {
  var seen = {};
  var list = [];
  sessions.forEach(function (s) {
    var key = s.subject.toLowerCase();
    if (!seen[key]) {
      seen[key] = true;
      list.push(s.subject);
    }
  });
  return list.sort(function (a, b) {
    return a.toLowerCase() < b.toLowerCase() ? -1 : 1;
  });
}

// alerts data se bante hain, isliye session log karte hi gayab ho jaate hain
function buildAlerts(sessions, goalHours) {
  var alerts = [];
  var subjects = allSubjects(sessions);

  subjects.forEach(function (subject) {
    var gap = daysSinceSubject(sessions, subject);
    if (gap !== null && gap >= 3) {
      alerts.push({
        type: "warn",
        icon: "clock",
        text: "You haven't studied " + subject + " for " + gap + " day" + (gap === 1 ? "" : "s") + ". Time to revise it!"
      });
    }
  });

  // weakest subject alert: kam confidence wala subject, par sirf tab jab wo 3 din se purana na ho
  // (warna neglect alert already wahi baat bol raha hota hai)
  var weak = weakestSubject(sessions);
  if (weak && weak.avg < 3) {
    var weakGap = daysSinceSubject(sessions, weak.subject);
    if (weakGap !== null && weakGap < 3) {
      alerts.push({
        type: "warn",
        icon: "book",
        text: weak.subject + " is your weakest subject right now (average confidence " + (Math.round(weak.avg * 10) / 10) + "/5). Give it 30 minutes today."
      });
    }
  }

  var goalMins = goalHours * 60;
  var done = weekMinutes(sessions);
  if (done < goalMins) {
    var left = goalMins - done;
    alerts.push({
      type: "info",
      icon: "target",
      text: "You're " + fmtHours(left) + " hour" + (left === 60 ? "" : "s") + " short of this week's target."
    });
  } else if (goalMins > 0) {
    alerts.push({
      type: "good",
      icon: "star",
      text: "Weekly target reached! You studied " + fmtHours(done) + " hours in the last 7 days."
    });
  }

  if (sessions.length > 0 && todayMinutes(sessions) === 0) {
    alerts.push({
      type: "info",
      icon: "book",
      text: "No study logged today yet. Even 20 minutes keeps the streak alive."
    });
  }

  return alerts;
}

// pichle hafte (7 din se pehle ke 7 din) ke minutes, recap mein compare karne ke liye
function previousWeekMinutes(sessions) {
  var days = [];
  for (var i = 7; i <= 13; i++) {
    days.push(addDays(todayStr(), -i));
  }
  return sessions.reduce(function (sum, s) {
    return days.indexOf(s.date) !== -1 ? sum + s.minutes : sum;
  }, 0);
}

// weekly recap: is hafte ka summary aur pichle hafte se difference
function weeklyRecap(sessions) {
  var week = weekSessions(sessions);
  if (week.length === 0) return null;

  var perDay = {};
  week.forEach(function (s) {
    perDay[s.date] = (perDay[s.date] || 0) + s.minutes;
  });
  var bestDay = Object.keys(perDay).sort(function (a, b) {
    return perDay[b] - perDay[a] || (a < b ? 1 : -1);
  })[0];

  var perSubject = subjectMinutes(sessions);
  var topSubject = Object.keys(perSubject).sort(function (a, b) {
    return perSubject[b] - perSubject[a];
  })[0];

  var weak = weakestSubject(week);
  var total = weekMinutes(sessions);
  return {
    total: total,
    sessions: week.length,
    activeDays: Object.keys(perDay).length,
    bestDay: bestDay,
    bestDayMinutes: perDay[bestDay],
    topSubject: topSubject,
    weakSubject: weak ? weak.subject : null,
    change: total - previousWeekMinutes(sessions)
  };
}

// revise today list: jis topic ka latest confidence 1-2 hai aur 3+ din se chhua nahi
function reviseToday(sessions) {
  var latest = {};
  sessions.forEach(function (s) {
    var label = s.topic ? s.subject + " · " + s.topic : s.subject;
    var key = label.toLowerCase();
    if (!latest[key] || s.date > latest[key].date || (s.date === latest[key].date && s.created > latest[key].created)) {
      latest[key] = { label: label, date: s.date, confidence: s.confidence, created: s.created };
    }
  });
  var list = [];
  Object.keys(latest).forEach(function (key) {
    var item = latest[key];
    var gap = Math.round((parseDay(todayStr()) - parseDay(item.date)) / 86400000);
    if (item.confidence <= 2 && gap >= 3) {
      list.push({ label: item.label, confidence: item.confidence, days: gap });
    }
  });
  list.sort(function (a, b) {
    return a.confidence - b.confidence || b.days - a.days;
  });
  return list.slice(0, 5);
}

function streakDays(sessions) {
  var daysWithStudy = {};
  sessions.forEach(function (s) {
    daysWithStudy[s.date] = true;
  });
  var cursor = todayStr();
  if (!daysWithStudy[cursor]) cursor = addDays(cursor, -1);
  var streak = 0;
  while (daysWithStudy[cursor]) {
    streak += 1;
    cursor = addDays(cursor, -1);
  }
  return streak;
}

function coachTips(sessions, goalHours) {
  var tips = [];
  if (sessions.length === 0) {
    tips.push("Add your first study session and the coach will start giving tips from your own data.");
    return tips;
  }

  var weak = weakestSubject(sessions);
  if (weak && weak.avg <= 3) {
    tips.push(weak.subject + " has your lowest confidence (" + (Math.round(weak.avg * 10) / 10) + "/5). Revise its basics before new topics.");
  }

  var perSubject = subjectMinutes(sessions);
  var names = Object.keys(perSubject);
  if (names.length >= 2) {
    var top = names[0];
    names.forEach(function (n) {
      if (perSubject[n] > perSubject[top]) top = n;
    });
    var share = Math.round((perSubject[top] / weekMinutes(sessions)) * 100);
    if (share >= 60) {
      tips.push(share + "% of this week's time went to " + top + ". Spread some time to other subjects too.");
    }
  }

  var goalMins = goalHours * 60;
  var done = weekMinutes(sessions);
  if (done < goalMins) {
    var daysLeft = 0;
    var t = todayStr();
    last7Days().forEach(function (d) {
      if (d >= t) daysLeft += 1;
    });
    var perDay = Math.ceil((goalMins - done) / daysLeft);
    tips.push("To hit this week's target, study about " + fmtMinutes(perDay) + " per day for the rest of the week.");
  }

  var best = null;
  sessions.forEach(function (s) {
    if (!best || s.minutes > best.minutes) best = s;
  });
  if (best && best.minutes >= 90) {
    tips.push("Your longest session was " + fmtMinutes(best.minutes) + " of " + best.subject + ". Long blocks work for you, keep one daily.");
  }

  if (tips.length === 0) {
    tips.push("Good balance this week. Keep the streak going and raise your goal when it feels easy.");
  }
  return tips;
}

function examDaysLeft(exam) {
  if (!exam || !exam.date) return null;
  var diff = parseDay(exam.date) - parseDay(todayStr());
  return Math.round(diff / 86400000);
}

function sortNewest(sessions) {
  return sessions.slice().sort(function (a, b) {
    if (a.date !== b.date) return a.date < b.date ? 1 : -1;
    return b.created - a.created;
  });
}

function filterSessions(sessions, filters) {
  var q = cleanText(filters.search).toLowerCase();
  return sortNewest(sessions).filter(function (s) {
    if (filters.subject && s.subject !== filters.subject) return false;
    if (filters.from && s.date < filters.from) return false;
    if (filters.to && s.date > filters.to) return false;
    if (q) {
      var hay = (s.subject + " " + (s.topic || "")).toLowerCase();
      if (hay.indexOf(q) === -1) return false;
    }
    return true;
  });
}

function loadSessions() {
  try {
    var raw = localStorage.getItem(STORE_KEY);
    if (!raw) return [];
    var data = JSON.parse(raw);
    return Array.isArray(data) ? data : [];
  } catch (e) {
    return [];
  }
}

function saveSessions(sessions) {
  localStorage.setItem(STORE_KEY, JSON.stringify(sessions));
}

function loadGoal() {
  var g = Number(localStorage.getItem(GOAL_KEY));
  return g > 0 ? g : DEFAULT_GOAL;
}

// goal user ne khud set kiya hai ya nahi (DEFAULT_GOAL sirf tab tak jab tak wo set na kare)
function goalIsSet() {
  var g = Number(localStorage.getItem(GOAL_KEY));
  return g > 0 && Math.floor(g) === g && g <= 100;
}

function loadExam() {
  try {
    return JSON.parse(localStorage.getItem(EXAM_KEY)) || null;
  } catch (e) {
    return null;
  }
}

function loadName() {
  try {
    return localStorage.getItem(NAME_KEY) || "";
  } catch (e) {
    return "";
  }
}

function sampleSessions() {
  var t = todayStr();
  return [
    { id: "s1", date: addDays(t, -6), subject: "Maths", topic: "Algebra", minutes: 45, confidence: 3, created: 1 },
    { id: "s2", date: addDays(t, -6), subject: "Science", topic: "Chemical reactions", minutes: 30, confidence: 4, created: 2 },
    { id: "s3", date: addDays(t, -5), subject: "Maths", topic: "Geometry", minutes: 60, confidence: 2, created: 3 },
    { id: "s4", date: addDays(t, -4), subject: "English", topic: "Essay writing", minutes: 40, confidence: 4, created: 4 },
    { id: "s5", date: addDays(t, -3), subject: "Maths", topic: "Trigonometry", minutes: 50, confidence: 3, created: 5 },
    { id: "s6", date: addDays(t, -2), subject: "Science", topic: "Light - reflection", minutes: 35, confidence: 2, created: 6 },
    { id: "s7", date: addDays(t, -2), subject: "Hindi", topic: "Vyakaran", minutes: 25, confidence: 5, created: 7 },
    { id: "s8", date: addDays(t, -1), subject: "Science", topic: "Acids and bases", minutes: 55, confidence: 3, created: 8 },
    { id: "s9", date: addDays(t, -1), subject: "Maths", topic: "Statistics", minutes: 40, confidence: 2, created: 9 },
    { id: "s10", date: t, subject: "English", topic: "Reading comprehension", minutes: 30, confidence: 4, created: 10 }
  ];
}

var state = {
  sessions: [],
  goalHours: DEFAULT_GOAL,
  exam: null,
  view: "dashboard",
  editId: null,
  pendingDelete: null,
  confidence: 0,
  name: "",
  filters: { subject: "", from: "", to: "", search: "" },
  timer: { total: 25 * 60, left: 25 * 60, running: false, tick: null, choice: 25 }
};

// har subject ko apna colour milta hai (naam se banta hai, to hamesha same rehta hai)
var SUBJECT_COLORS = ["#e5283a", "#ff8a3d", "#1fb58a", "#2a2a35", "#f2b300", "#7c5cff", "#e85d9a", "#2f8fe0"];

function subjectColor(name) {
  var hash = 0;
  for (var i = 0; i < name.length; i++) {
    hash = (hash * 31 + name.charCodeAt(i)) % 997;
  }
  return SUBJECT_COLORS[hash % SUBJECT_COLORS.length];
}

function greeting() {
  var hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

function $(id) {
  return document.getElementById(id);
}

// user ka text innerHTML mein jaane se pehle safe banate hain
function esc(s) {
  var div = document.createElement("div");
  div.textContent = s == null ? "" : String(s);
  return div.innerHTML;
}

function toast(msg) {
  var el = $("toast");
  el.textContent = msg;
  el.classList.remove("hidden");
  clearTimeout(toast.timer);
  toast.timer = setTimeout(function () {
    el.classList.add("hidden");
  }, 2600);
}

// Lottie celebration + in-house SVG mascot, sab local bundled, offline chalega.
var anims = {};

function initAnims() {
  if (typeof lottie === "undefined" || typeof SS_ANIMS === "undefined") return;
  anims.win = lottie.loadAnimation({
    container: $("winAnim"),
    renderer: "svg",
    loop: false,
    autoplay: false,
    animationData: SS_ANIMS.success
  });
  anims.win.addEventListener("complete", function () {
    $("winOverlay").classList.add("hidden");
  });
}

// celebration burst jab koi session add ho ya timer khatam ho
function playWin() {
  if (!anims.win) return;
  $("winOverlay").classList.remove("hidden");
  anims.win.goToAndPlay(0);
}

function renderDashboard() {
  var weekMins = weekMinutes(state.sessions);
  var hasGoal = goalIsSet();
  var goalMins = state.goalHours * 60;
  var pct = hasGoal && goalMins > 0 ? Math.min(100, Math.round((weekMins / goalMins) * 100)) : 0;

  $("weekHours").textContent = fmtHours(weekMins);
  $("goalHoursLabel").textContent = hasGoal ? state.goalHours : "?";
  $("goalProgress").style.width = pct + "%";
  $("goalProgress").classList.toggle("done", hasGoal && pct >= 100);
  $("goalSubText").textContent = hasGoal ? pct + "% of weekly target" : "set your weekly target below";
  $("goalRow").classList.toggle("needs-set", !hasGoal);

  var weak = weakestSubject(state.sessions);
  if (weak) {
    $("weakestSubject").textContent = weak.subject;
    $("weakestSubText").textContent = "avg confidence " + (Math.round(weak.avg * 10) / 10) + "/5";
  } else {
    $("weakestSubject").textContent = "-";
    $("weakestSubText").textContent = "log a session to see";
  }

  var todayM = todayMinutes(state.sessions);
  $("todayMinutes").innerHTML = todayM + "<small> min</small>";
  $("todaySubText").textContent = todayM > 0 ? "logged today, nice" : "nothing logged yet";

  var left = examDaysLeft(state.exam);
  if (left === null) {
    $("examDays").textContent = "-";
    $("examSubText").textContent = "set an exam below";
  } else if (left < 0) {
    $("examDays").textContent = "done";
    $("examSubText").textContent = state.exam.name + " was " + Math.abs(left) + " days ago";
  } else if (left === 0) {
    $("examDays").textContent = "today!";
    $("examSubText").textContent = state.exam.name + " - all the best";
  } else {
    $("examDays").textContent = left + " day" + (left === 1 ? "" : "s");
    $("examSubText").textContent = "left for " + state.exam.name;
  }

  $("streakCount").textContent = streakDays(state.sessions);

  renderHero(todayM, pct);

  renderDayChart();
  renderChart();
  renderAlerts();
  renderRecap();
  renderRevise();
  renderCoach();
  renderSettings();
  renderSubjects();
  $("sampleCard").classList.toggle("hidden", state.sessions.length > 0);
}

// hero card ka text, haal ke hisaab se badalta hai (drawing ab img/hero.webp hai)
function renderHero(todayM, pct) {
  var title = "Ready to <mark>study</mark> today?";
  var sub = "Log a session and watch your week fill up.";
  if (pct >= 100) {
    title = "Goal <mark>smashed</mark>!";
    sub = "You hit this week's target. Take a bow.";
  } else if (todayM > 0) {
    title = "Nice, keep <mark>going</mark>!";
    sub = "You studied " + fmtMinutes(todayM) + " today.";
  }
  $("helloText").textContent = greeting() + (state.name ? ", " + state.name : "");
  $("heroTitle").innerHTML = title;
  $("helloSub").textContent = sub;
}

// last 7 din ke minutes, ek din = ek capsule
function dayMinutes(sessions) {
  var names = ["S", "M", "T", "W", "T", "F", "S"];
  return last7Days().map(function (day) {
    var mins = sessions.reduce(function (sum, s) {
      return s.date === day ? sum + s.minutes : sum;
    }, 0);
    return { date: day, label: names[parseDay(day).getDay()], minutes: mins };
  });
}

function renderDayChart() {
  var days = dayMinutes(state.sessions);
  var max = Math.max.apply(null, days.map(function (d) { return d.minutes; }).concat([60]));
  var box = $("dayChart");
  box.innerHTML = "";
  days.forEach(function (d, i) {
    var col = document.createElement("div");
    col.className = "day-col" + (i === days.length - 1 ? " today" : "") + (d.minutes === 0 ? " empty" : "");
    var height = d.minutes === 0 ? 8 : Math.max(14, Math.round((d.minutes / max) * 100));
    col.innerHTML =
      '<span class="day-val">' + (d.minutes ? fmtMinutes(d.minutes) : "") + "</span>" +
      '<span class="day-track"><span class="day-bar" style="height:' + height + '%"></span></span>' +
      '<span class="day-label">' + d.label + "</span>";
    box.appendChild(col);
  });
  $("weekTotalPill").textContent = fmtHours(weekMinutes(state.sessions)) + " h total";
}

function renderChart() {
  var perSubject = subjectMinutes(state.sessions);
  var names = Object.keys(perSubject).sort(function (a, b) {
    return perSubject[b] - perSubject[a];
  });
  var box = $("subjectChart");
  box.innerHTML = "";
  $("chartEmpty").classList.toggle("hidden", names.length > 0);
  if (names.length === 0) return;

  var max = perSubject[names[0]];
  names.forEach(function (name) {
    var row = document.createElement("div");
    row.className = "bar-row";
    var width = Math.max(4, Math.round((perSubject[name] / max) * 100));
    row.innerHTML =
      '<span class="bar-name" title="' + esc(name) + '">' + esc(name) + "</span>" +
      '<span class="bar-track"><span class="bar-fill" data-w="' + width + '" style="background:' + subjectColor(name) + '"></span></span>' +
      '<span class="bar-value">' + fmtMinutes(perSubject[name]) + "</span>";
    box.appendChild(row);
  });
  requestAnimationFrame(function () {
    box.querySelectorAll(".bar-fill").forEach(function (bar) {
      bar.style.width = bar.getAttribute("data-w") + "%";
    });
  });
}

// alert ke naam se sticker image ka naam
function alertImg(name) {
  var map = { clock: "clock", target: "target", star: "trophy", book: "books" };
  return map[name] || "bulb";
}

function renderAlerts() {
  var alerts = buildAlerts(state.sessions, goalIsSet() ? state.goalHours : 0);
  var box = $("alerts");
  box.innerHTML = "";
  alerts.forEach(function (a) {
    var el = document.createElement("div");
    el.className = "alert " + a.type;
    el.innerHTML = '<img class="alert-ico" src="img/' + alertImg(a.icon) + '.webp" alt=""><span>' + esc(a.text) + "</span>";
    box.appendChild(el);
  });
}

function renderRecap() {
  var recap = weeklyRecap(state.sessions);
  var box = $("recapBody");
  $("recapCard").classList.toggle("hidden", !recap);
  if (!recap) return;
  var diff = recap.change;
  var diffText = diff === 0 ? "same as last week" : fmtMinutes(Math.abs(diff)) + (diff > 0 ? " more than last week" : " less than last week");
  box.innerHTML =
    '<div class="recap-grid">' +
      '<div><p class="recap-num">' + fmtHours(recap.total) + ' h</p><p class="stat-sub">' + recap.sessions + " sessions, " + recap.activeDays + " active days</p></div>" +
      '<div><p class="recap-num">' + esc(recap.topSubject) + '</p><p class="stat-sub">most studied</p></div>' +
      '<div><p class="recap-num">' + prettyDate(recap.bestDay) + '</p><p class="stat-sub">best day, ' + fmtMinutes(recap.bestDayMinutes) + "</p></div>" +
      '<div><p class="recap-num">' + esc(recap.weakSubject || "-") + '</p><p class="stat-sub">needs attention</p></div>' +
    "</div>" +
    '<p class="recap-change ' + (diff >= 0 ? "up" : "down") + '">' + (diff >= 0 ? "▲ " : "▼ ") + diffText + "</p>";
}

function renderRevise() {
  var list = reviseToday(state.sessions);
  var box = $("reviseList");
  box.innerHTML = "";
  $("reviseEmpty").classList.toggle("hidden", list.length > 0);
  list.forEach(function (item) {
    var li = document.createElement("li");
    li.innerHTML =
      '<span class="revise-name">' + esc(item.label) + "</span>" +
      '<span class="revise-meta">' + "★".repeat(item.confidence) + "☆".repeat(5 - item.confidence) + " · " + item.days + " days ago</span>";
    box.appendChild(li);
  });
}

function renderCoach() {
  var tips = coachTips(state.sessions, state.goalHours);
  var list = $("coachTips");
  list.innerHTML = "";
  tips.forEach(function (tip) {
    var li = document.createElement("li");
    li.textContent = tip;
    list.appendChild(li);
  });
}

function renderSettings() {
  $("nameInput").value = state.name;
  $("goalInput").value = goalIsSet() ? state.goalHours : "";
  if (state.exam) {
    $("examNameInput").value = state.exam.name;
    $("examDateInput").value = state.exam.date;
    $("clearExamBtn").classList.remove("hidden");
  } else {
    $("examNameInput").value = "";
    $("examDateInput").value = "";
    $("clearExamBtn").classList.add("hidden");
  }
}

function renderSubjects() {
  var subjects = allSubjects(state.sessions);
  var dl = $("subjectList");
  dl.innerHTML = "";
  subjects.forEach(function (s) {
    var opt = document.createElement("option");
    opt.value = s;
    dl.appendChild(opt);
  });
  var sel = $("filterSubject");
  var current = sel.value;
  sel.innerHTML = '<option value="">All subjects</option>';
  subjects.forEach(function (s) {
    var opt = document.createElement("option");
    opt.value = s;
    opt.textContent = s;
    sel.appendChild(opt);
  });
  sel.value = current;
}

function renderHistory() {
  var list = filterSessions(state.sessions, state.filters);
  var box = $("historyList");
  box.innerHTML = "";
  $("historyEmpty").classList.toggle("hidden", list.length > 0);

  var total = list.reduce(function (sum, s) {
    return sum + s.minutes;
  }, 0);
  var badRange = state.filters.from && state.filters.to && state.filters.from > state.filters.to;
  $("historySummary").textContent = badRange
    ? "The From date is after the To date, so nothing can match."
    : list.length + " session" + (list.length === 1 ? "" : "s") + " · " + fmtMinutes(total) + " total";
  $("histTotalBig").textContent = fmtHours(total) + " h studied";

  list.forEach(function (s) {
    var item = document.createElement("div");
    item.className = "history-item";
    var title = s.subject + (s.topic ? " · " + s.topic : "");
    item.innerHTML =
      '<div class="history-main">' +
        '<p class="history-title"><i class="dot" style="background:' + subjectColor(s.subject) + '"></i>' + esc(title) + "</p>" +
        '<p class="history-meta">' + prettyDate(s.date) + "</p>" +
      "</div>" +
      '<div class="history-side">' +
        '<p class="history-mins">' + fmtMinutes(s.minutes) + "</p>" +
        '<p class="history-stars">' + "★".repeat(s.confidence) + "☆".repeat(5 - s.confidence) + "</p>" +
        '<div class="history-actions">' +
          '<button class="icon-btn" data-edit="' + s.id + '">Edit</button>' +
          '<button class="icon-btn danger" data-del="' + s.id + '">Delete</button>' +
        "</div>" +
      "</div>";
    box.appendChild(item);
  });
}

function renderAll() {
  renderDashboard();
  renderHistory();
}

function showView(name) {
  state.view = name;
  document.querySelectorAll(".view").forEach(function (v) {
    v.classList.toggle("active", v.id === "view-" + name);
  });
  document.querySelectorAll(".nav-btn").forEach(function (b) {
    b.classList.toggle("active", b.getAttribute("data-view") === name);
  });
  window.scrollTo(0, 0);
}

function drawStars() {
  var box = $("confidenceStars");
  box.innerHTML = "";
  for (var i = 1; i <= 5; i++) {
    var b = document.createElement("button");
    b.type = "button";
    b.className = "star" + (i <= state.confidence ? " on" : "");
    b.textContent = "★";
    b.setAttribute("data-val", i);
    box.appendChild(b);
  }
}

function showErrors(errors) {
  ["date", "subject", "topic", "minutes", "confidence"].forEach(function (k) {
    $("err-" + k).textContent = errors[k] || "";
  });
}

function resetForm() {
  state.editId = null;
  state.confidence = 0;
  $("formTitle").textContent = "Add study session";
  $("submitBtn").textContent = "Add session";
  $("cancelEditBtn").classList.add("hidden");
  $("dateInput").value = todayStr();
  $("subjectInput").value = "";
  $("topicInput").value = "";
  $("minutesInput").value = "";
  drawStars();
  showErrors({});
}

function startEdit(id) {
  var s = state.sessions.find(function (x) {
    return x.id === id;
  });
  if (!s) return;
  state.editId = id;
  $("formTitle").textContent = "Edit study session";
  $("submitBtn").textContent = "Save changes";
  $("cancelEditBtn").classList.remove("hidden");
  $("dateInput").value = s.date;
  $("subjectInput").value = s.subject;
  $("topicInput").value = s.topic || "";
  $("minutesInput").value = s.minutes;
  state.confidence = s.confidence;
  drawStars();
  showErrors({});
  showView("add");
}

function submitForm() {
  var entry = {
    date: $("dateInput").value,
    subject: cleanText($("subjectInput").value),
    topic: cleanText($("topicInput").value),
    minutes: $("minutesInput").value,
    confidence: state.confidence
  };
  var result = validateEntry(entry, todayStr());
  if (!result.ok) {
    showErrors(result.errors);
    return;
  }
  entry.minutes = Number(entry.minutes);

  if (state.editId) {
    var old = state.sessions.find(function (x) {
      return x.id === state.editId;
    });
    if (old) {
      old.date = entry.date;
      old.subject = entry.subject;
      old.topic = entry.topic;
      old.minutes = entry.minutes;
      old.confidence = entry.confidence;
    }
    toast("Session updated");
  } else {
    state.sessions.push({
      id: "s" + Date.now() + Math.floor(Math.random() * 1000),
      date: entry.date,
      subject: entry.subject,
      topic: entry.topic,
      minutes: entry.minutes,
      confidence: entry.confidence,
      created: Date.now()
    });
    toast("Session added, keep going!");
    playWin();
  }
  saveSessions(state.sessions);
  renderAll();
  resetForm();
  showView("history");
}

function deleteSession(id) {
  var s = state.sessions.find(function (x) {
    return x.id === id;
  });
  if (!s) return;
  state.pendingDelete = id;
  $("modalText").textContent = s.subject + " · " + fmtMinutes(s.minutes) + " on " + prettyDate(s.date);
  $("modal").classList.remove("hidden");
  $("modalNo").focus();
}

function closeModal() {
  state.pendingDelete = null;
  $("modal").classList.add("hidden");
}

function confirmDelete() {
  var id = state.pendingDelete;
  closeModal();
  if (!id) return;
  state.sessions = state.sessions.filter(function (x) {
    return x.id !== id;
  });
  saveSessions(state.sessions);
  renderAll();
  toast("Session deleted");
}

// ---- backup: export / import (saara data browser mein hai, isliye file se safekeep) ----
function buildBackup() {
  return {
    app: "StudySprint",
    version: 1,
    exported: new Date().toISOString(),
    name: state.name || "",
    goalHours: goalIsSet() ? state.goalHours : null,
    exam: state.exam || null,
    sessions: state.sessions
  };
}

// imported file pehle check hoti hai; galat row skip hoti hai aur error bataya jaata hai
function validateBackup(data) {
  if (!data || typeof data !== "object" || Array.isArray(data)) {
    return { ok: false, errors: ["That file is not a StudySprint backup."], rows: [] };
  }
  if (!Array.isArray(data.sessions)) {
    return { ok: false, errors: ["The backup has no sessions list."], rows: [] };
  }
  var errors = [];
  var rows = [];
  var today = todayStr();
  data.sessions.forEach(function (r, i) {
    var checked = validateEntry({
      date: r ? r.date : "",
      subject: r ? r.subject : "",
      topic: r ? r.topic : "",
      minutes: r ? r.minutes : "",
      confidence: r ? r.confidence : ""
    }, today);
    if (!checked.ok) {
      var keys = Object.keys(checked.errors);
      errors.push("Row " + (i + 1) + ": " + checked.errors[keys[0]]);
      return;
    }
    rows.push({
      id: "b" + (i + 1) + "-" + Date.now() + Math.floor(Math.random() * 1000),
      date: cleanText(r.date),
      subject: cleanText(r.subject),
      topic: cleanText(r.topic || ""),
      minutes: Number(r.minutes),
      confidence: Number(r.confidence),
      created: Number(r.created) || Date.now() + i
    });
  });
  if (rows.length === 0) {
    return { ok: false, errors: errors.length ? errors : ["That backup has no sessions in it."], rows: [] };
  }
  var goal = null;
  var g = Number(data.goalHours);
  if (g >= 1 && g <= 100 && Math.floor(g) === g) goal = g;
  var name = cleanText(data.name || "").slice(0, 20);
  var exam = null;
  if (data.exam && typeof data.exam === "object" && cleanText(data.exam.name) && /^\d{4}-\d{2}-\d{2}$/.test(data.exam.date || "")) {
    exam = { name: cleanText(data.exam.name).slice(0, 40), date: data.exam.date };
  }
  return { ok: true, errors: errors, rows: rows, goalHours: goal, name: name, exam: exam };
}

function applyBackup(result) {
  state.sessions = result.rows;
  saveSessions(state.sessions);
  if (result.goalHours) {
    state.goalHours = result.goalHours;
    localStorage.setItem(GOAL_KEY, String(result.goalHours));
  }
  if (result.name) {
    state.name = result.name;
    localStorage.setItem(NAME_KEY, result.name);
  }
  if (result.exam) {
    state.exam = result.exam;
    localStorage.setItem(EXAM_KEY, JSON.stringify(result.exam));
  }
  renderAll();
  renderSettings();
  $("dataNote").textContent = "Loaded " + result.rows.length + " session" + (result.rows.length === 1 ? "" : "s") + " from a backup on " + prettyDate(todayStr()) + ".";
}

function exportBackup() {
  var blob = new Blob([JSON.stringify(buildBackup(), null, 2)], { type: "application/json" });
  var url = URL.createObjectURL(blob);
  var a = document.createElement("a");
  a.href = url;
  a.download = "studysprint-backup-" + todayStr() + ".json";
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
  $("dataNote").textContent = "Backup downloaded with " + state.sessions.length + " session" + (state.sessions.length === 1 ? "" : "s") + ".";
  toast("Backup downloaded");
}

function handleImportFile(file) {
  if (!file) return;
  var reader = new FileReader();
  reader.onload = function () {
    var data;
    try {
      data = JSON.parse(String(reader.result));
    } catch (e) {
      $("dataNote").textContent = "That file is not valid JSON.";
      $("importFile").value = "";
      return;
    }
    var result = validateBackup(data);
    if (!result.ok) {
      $("dataNote").textContent = result.errors[0] || "That backup could not be read.";
      $("importFile").value = "";
      return;
    }
    var ask = "Replace everything here with " + result.rows.length + " session" + (result.rows.length === 1 ? "" : "s") + " from this backup?";
    if (!window.confirm(ask)) {
      $("importFile").value = "";
      return;
    }
    applyBackup(result);
    toast("Backup imported");
    $("importFile").value = "";
  };
  reader.readAsText(file);
}

function fmtClock(secs) {
  var m = Math.floor(secs / 60);
  var s = secs % 60;
  return pad2(m) + ":" + pad2(s);
}

function drawTimer() {
  $("timerDisplay").textContent = fmtClock(state.timer.left);
  $("timerDisplay").classList.toggle("running", state.timer.running);
  $("timerStartBtn").textContent = state.timer.running ? "Pause" : "Start";
  var tm = $("timerMascot");
  if (tm) {
    tm.classList.toggle("is-jogging", state.timer.running);
    tm.classList.toggle("is-napping", !state.timer.running && state.timer.left > 0 && state.timer.left < state.timer.total);
  }
}

// custom minutes sirf 1 se 240 ke poore number chalte hain, warna error
function readCustomMinutes() {
  var raw = cleanText($("customMinutes").value);
  var n = Number(raw);
  if (raw === "" || isNaN(n) || !isFinite(n)) return null;
  if (Math.floor(n) !== n || n < 1 || n > 240) return null;
  return n;
}

function pickTimerMinutes() {
  if (state.timer.choice === "custom") {
    return readCustomMinutes();
  }
  return state.timer.choice;
}

function resetTimer() {
  var mins = pickTimerMinutes();
  if (mins === null) {
    $("err-customMinutes").textContent = "Use a whole number from 1 to 240 minutes.";
    return;
  }
  $("err-customMinutes").textContent = "";
  clearInterval(state.timer.tick);
  state.timer.running = false;
  state.timer.total = mins * 60;
  state.timer.left = state.timer.total;
  drawTimer();
}

function timerDone() {
  clearInterval(state.timer.tick);
  state.timer.running = false;
  state.timer.left = 0;
  drawTimer();
  var subject = cleanText($("timerSubject").value);
  resetForm();
  $("dateInput").value = todayStr();
  if (subject) $("subjectInput").value = subject;
  $("minutesInput").value = Math.round(state.timer.total / 60);
  toast("Time up! Save your session.");
  playWin();
  showView("add");
}

function toggleTimer() {
  if (state.timer.choice === "custom" && pickTimerMinutes() === null) {
    $("err-customMinutes").textContent = "Use a whole number from 1 to 240 minutes.";
    $("customMinutes").focus();
    return;
  }
  if (state.timer.running) {
    clearInterval(state.timer.tick);
    state.timer.running = false;
    drawTimer();
    return;
  }
  if (state.timer.left <= 0) resetTimer();
  state.timer.running = true;
  drawTimer();
  state.timer.tick = setInterval(function () {
    state.timer.left -= 1;
    if (state.timer.left <= 0) {
      timerDone();
    } else {
      drawTimer();
    }
  }, 1000);
}

function init() {
  state.sessions = loadSessions();
  state.goalHours = loadGoal();
  state.exam = loadExam();
  state.name = loadName();

  $("dateInput").max = todayStr();
  $("dateInput").value = todayStr();
  drawStars();

  document.querySelectorAll(".nav-btn").forEach(function (b) {
    b.addEventListener("click", function () {
      showView(b.getAttribute("data-view"));
    });
  });

  $("sessionForm").addEventListener("submit", function (e) {
    e.preventDefault();
    submitForm();
  });

  $("confidenceStars").addEventListener("click", function (e) {
    var val = e.target.getAttribute("data-val");
    if (!val) return;
    state.confidence = Number(val);
    drawStars();
    $("err-confidence").textContent = "";
  });

  $("quickAddBtn").addEventListener("click", function () {
    showView("add");
  });

  $("modalNo").addEventListener("click", closeModal);
  $("modalYes").addEventListener("click", confirmDelete);
  $("modal").addEventListener("click", function (e) {
    if (e.target === $("modal")) closeModal();
  });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") closeModal();
  });

  $("cancelEditBtn").addEventListener("click", function () {
    resetForm();
    showView("history");
  });

  $("historyList").addEventListener("click", function (e) {
    var editId = e.target.getAttribute("data-edit");
    var delId = e.target.getAttribute("data-del");
    if (editId) startEdit(editId);
    if (delId) deleteSession(delId);
  });

  ["filterSubject", "filterFrom", "filterTo", "filterSearch"].forEach(function (id) {
    $(id).addEventListener("input", function () {
      state.filters.subject = $("filterSubject").value;
      state.filters.from = $("filterFrom").value;
      state.filters.to = $("filterTo").value;
      state.filters.search = $("filterSearch").value;
      renderHistory();
    });
  });

  $("clearFiltersBtn").addEventListener("click", function () {
    state.filters = { subject: "", from: "", to: "", search: "" };
    $("filterSubject").value = "";
    $("filterFrom").value = "";
    $("filterTo").value = "";
    $("filterSearch").value = "";
    renderHistory();
  });

  $("saveNameBtn").addEventListener("click", function () {
    var name = cleanText($("nameInput").value);
    if (!name) {
      toast("Write your name first.");
      return;
    }
    state.name = name;
    localStorage.setItem(NAME_KEY, name);
    renderDashboard();
    toast("Name saved. Hi, " + name + "!");
  });

  $("saveGoalBtn").addEventListener("click", function () {
    var g = Number($("goalInput").value);
    if (!g || g < 1 || g > 100 || Math.floor(g) !== g) {
      $("err-goal").textContent = "Goal must be a whole number from 1 to 100 hours.";
      return;
    }
    $("err-goal").textContent = "";
    state.goalHours = g;
    localStorage.setItem(GOAL_KEY, String(g));
    renderDashboard();
    toast("Weekly goal saved");
  });

  $("saveExamBtn").addEventListener("click", function () {
    var name = cleanText($("examNameInput").value);
    var date = $("examDateInput").value;
    if (!name || !date) {
      toast("Write the exam name and pick its date.");
      return;
    }
    if (date < "2000-01-01" || date > "2100-12-31") {
      toast("That exam date does not look right.");
      return;
    }
    state.exam = { name: name, date: date };
    localStorage.setItem(EXAM_KEY, JSON.stringify(state.exam));
    renderDashboard();
    toast("Exam countdown saved");
  });

  $("clearExamBtn").addEventListener("click", function () {
    state.exam = null;
    localStorage.removeItem(EXAM_KEY);
    renderDashboard();
    toast("Exam removed");
  });

  $("sampleBtn").addEventListener("click", function () {
    state.sessions = sampleSessions();
    saveSessions(state.sessions);
    renderAll();
    toast("Sample data loaded. Delete it anytime from History.");
  });

  $("exportBtn").addEventListener("click", exportBackup);
  $("importBtn").addEventListener("click", function () {
    $("importFile").click();
  });
  $("importFile").addEventListener("change", function (e) {
    handleImportFile(e.target.files && e.target.files[0]);
  });

  $("timerChips").addEventListener("click", function (e) {
    var min = e.target.getAttribute("data-min");
    if (!min) return;
    document.querySelectorAll("#timerChips .chip").forEach(function (c) {
      c.classList.toggle("active", c === e.target);
    });
    if (min === "custom") {
      state.timer.choice = "custom";
      $("customMinutesField").classList.remove("hidden");
    } else {
      state.timer.choice = Number(min);
      $("customMinutesField").classList.add("hidden");
    }
    resetTimer();
  });

  $("customMinutes").addEventListener("input", function () {
    if (state.timer.choice === "custom") resetTimer();
  });

  $("timerStartBtn").addEventListener("click", toggleTimer);
  $("timerResetBtn").addEventListener("click", resetTimer);

  initAnims();
  resetTimer();
  renderAll();
}

if (typeof document !== "undefined") {
  init();
}

if (typeof module !== "undefined" && module.exports) {
  module.exports = {
    validateEntry: validateEntry,
    weekMinutes: weekMinutes,
    todayMinutes: todayMinutes,
    subjectMinutes: subjectMinutes,
    weakestSubject: weakestSubject,
    daysSinceSubject: daysSinceSubject,
    buildAlerts: buildAlerts,
    validateBackup: validateBackup,
    streakDays: streakDays,
    coachTips: coachTips,
    filterSessions: filterSessions,
    sortNewest: sortNewest,
    examDaysLeft: examDaysLeft,
    fmtMinutes: fmtMinutes,
    fmtHours: fmtHours,
    addDays: addDays,
    todayStr: todayStr,
    sampleSessions: sampleSessions,
    dayMinutes: dayMinutes,
    weeklyRecap: weeklyRecap,
    reviseToday: reviseToday
  };
}
