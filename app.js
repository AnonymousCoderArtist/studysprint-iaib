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

