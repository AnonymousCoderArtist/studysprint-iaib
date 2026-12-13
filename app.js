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
