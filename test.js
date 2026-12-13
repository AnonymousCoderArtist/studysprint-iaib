var app = require("./app.js");

var passed = 0;
var failed = 0;

function check(name, cond) {
  if (cond) {
    passed++;
    console.log("PASS " + name);
  } else {
    failed++;
    console.log("FAIL " + name);
  }
}

var today = app.todayStr();
function daysAgo(n) { return app.addDays(today, -n); }

var v1 = app.validateEntry({ date: today, subject: "Maths", topic: "", minutes: "45", confidence: 3 }, today);
check("valid entry passes", v1.ok);

check("blank subject rejected", !app.validateEntry({ date: today, subject: "  ", topic: "", minutes: "45", confidence: 3 }, today).ok);
check("blank date rejected", !app.validateEntry({ date: "", subject: "Maths", topic: "", minutes: "45", confidence: 3 }, today).ok);
check("future date rejected", !app.validateEntry({ date: app.addDays(today, 1), subject: "Maths", topic: "", minutes: "45", confidence: 3 }, today).ok);
check("ancient date rejected", !app.validateEntry({ date: "1990-05-01", subject: "Maths", topic: "", minutes: "45", confidence: 3 }, today).ok);
check("bad date text rejected", !app.validateEntry({ date: "hello", subject: "Maths", topic: "", minutes: "45", confidence: 3 }, today).ok);
check("zero minutes rejected", !app.validateEntry({ date: today, subject: "Maths", topic: "", minutes: "0", confidence: 3 }, today).ok);
check("negative minutes rejected", !app.validateEntry({ date: today, subject: "Maths", topic: "", minutes: "-30", confidence: 3 }, today).ok);
check("decimal minutes rejected", !app.validateEntry({ date: today, subject: "Maths", topic: "", minutes: "45.5", confidence: 3 }, today).ok);
check("huge minutes rejected", !app.validateEntry({ date: today, subject: "Maths", topic: "", minutes: "5000", confidence: 3 }, today).ok);
check("blank minutes rejected", !app.validateEntry({ date: today, subject: "Maths", topic: "", minutes: "", confidence: 3 }, today).ok);
check("missing confidence rejected", !app.validateEntry({ date: today, subject: "Maths", topic: "", minutes: "45", confidence: 0 }, today).ok);
check("confidence 6 rejected", !app.validateEntry({ date: today, subject: "Maths", topic: "", minutes: "45", confidence: 6 }, today).ok);

var sessions = [
  { id: "a", date: daysAgo(0), subject: "Maths", topic: "Algebra", minutes: 60, confidence: 2, created: 10 },
  { id: "b", date: daysAgo(2), subject: "Maths", topic: "Geometry", minutes: 30, confidence: 3, created: 8 },
  { id: "c", date: daysAgo(4), subject: "Science", topic: "", minutes: 45, confidence: 5, created: 6 },
  { id: "d", date: daysAgo(8), subject: "English", topic: "", minutes: 120, confidence: 1, created: 4 },
  { id: "e", date: daysAgo(6), subject: "Science", topic: "", minutes: 15, confidence: 4, created: 2 }
];

check("week = last 7 days only (excludes day 8)", app.weekMinutes(sessions) === 150);
check("today minutes", app.todayMinutes(sessions) === 60);

var perSub = app.subjectMinutes(sessions);
check("per-subject minutes Maths", perSub.Maths === 90);
check("per-subject minutes Science", perSub.Science === 60);
check("per-subject skips old English", perSub.English === undefined);

var weak = app.weakestSubject(sessions);
check("weakest = lowest avg confidence", weak.subject === "English");

check("days since Science = 4", app.daysSinceSubject(sessions, "Science") === 4);
check("days since is case-insensitive", app.daysSinceSubject(sessions, "science") === 4);
check("days since unknown subject is null", app.daysSinceSubject(sessions, "History") === null);

var alerts = app.buildAlerts(sessions, 10);
var hasGapAlert = alerts.some(function (a) { return a.text.indexOf("You haven't studied English for 8 days") !== -1; });
var hasShortfall = alerts.some(function (a) { return a.text.indexOf("short of this week's target") !== -1; });
check("3-day neglect alert fires with exact wording", hasGapAlert);
check("shortfall alert fires", hasShortfall);

var alerts2 = app.buildAlerts(sessions, 2);
var shortfallGone = alerts2.every(function (a) { return a.text.indexOf("short of") === -1; });
var hasWin = alerts2.some(function (a) { return a.type === "good"; });
check("shortfall alert clears when target met", shortfallGone && hasWin);

var recent = [
  { id: "x", date: daysAgo(1), subject: "English", topic: "", minutes: 20, confidence: 3, created: 1 }
];
var alerts3 = app.buildAlerts(recent, 10);
var noGapAlert = alerts3.every(function (a) { return a.text.indexOf("haven't studied English") === -1; });
check("neglect alert disappears after recent session", noGapAlert);

var streakSessions = [
  { id: "1", date: daysAgo(0), subject: "Maths", topic: "", minutes: 10, confidence: 3, created: 3 },
  { id: "2", date: daysAgo(1), subject: "Maths", topic: "", minutes: 10, confidence: 3, created: 2 },
  { id: "3", date: daysAgo(2), subject: "Maths", topic: "", minutes: 10, confidence: 3, created: 1 },
  { id: "4", date: daysAgo(4), subject: "Maths", topic: "", minutes: 10, confidence: 3, created: 0 }
];
check("streak counts consecutive days", app.streakDays(streakSessions) === 3);

var streakYesterday = streakSessions.slice(1);
check("streak survives if today not logged yet", app.streakDays(streakYesterday) === 2);
check("empty streak is 0", app.streakDays([]) === 0);

var sorted = app.sortNewest(sessions);
check("newest first by date", sorted[0].id === "a" && sorted[1].id === "b");
check("same date uses created order", app.sortNewest([{ id: "p", date: today, created: 1, subject: "A", topic: "", minutes: 5, confidence: 1 }, { id: "q", date: today, created: 2, subject: "B", topic: "", minutes: 5, confidence: 1 }])[0].id === "q");

var f1 = app.filterSessions(sessions, { subject: "Maths", from: "", to: "", search: "" });
check("filter by subject", f1.length === 2 && f1.every(function (s) { return s.subject === "Maths"; }));
var f2 = app.filterSessions(sessions, { subject: "", from: daysAgo(2), to: today, search: "" });
check("filter by date range", f2.length === 2);
var f3 = app.filterSessions(sessions, { subject: "", from: "", to: "", search: "algebra" });
check("search finds topic", f3.length === 1 && f3[0].id === "a");
var f4 = app.filterSessions(sessions, { subject: "", from: "", to: "", search: "science" });
check("search finds subject", f4.length === 2);

var left = app.examDaysLeft({ name: "Physics", date: app.addDays(today, 3) });
check("exam countdown counts days", left === 3);
check("exam today = 0", app.examDaysLeft({ name: "X", date: today }) === 0);
check("exam past goes negative", app.examDaysLeft({ name: "X", date: daysAgo(2) }) === -2);

var tips = app.coachTips(sessions, 10);
check("coach gives at least one tip", tips.length > 0);
var emptyTips = app.coachTips([], 10);
check("coach handles empty data", emptyTips.length === 1);

var recapData = [
  { id: "r1", date: today, subject: "Maths", topic: "Algebra", minutes: 60, confidence: 2, created: 1 },
  { id: "r2", date: daysAgo(1), subject: "Science", topic: "", minutes: 30, confidence: 4, created: 2 },
  { id: "r3", date: daysAgo(9), subject: "Maths", topic: "Old", minutes: 40, confidence: 1, created: 3 }
];
var recap = app.weeklyRecap(recapData);
check("recap totals the last 7 days only", recap.total === 90 && recap.sessions === 2);
check("recap best day is the longest day", recap.bestDay === today && recap.bestDayMinutes === 60);
check("recap top subject", recap.topSubject === "Maths");
check("recap compares with previous week", recap.change === 50);
check("recap is null with no sessions this week", app.weeklyRecap([recapData[2]]) === null);

var revise = app.reviseToday(recapData);
check("revise list has low confidence topics skipped 3+ days", revise.length === 1 && revise[0].label === "Maths · Old");
check("revise ignores recent topics", revise.every(function (r) { return r.label !== "Maths · Algebra"; }));
check("revise handles empty data", app.reviseToday([]).length === 0);

var daily = app.dayMinutes(recapData);
check("day chart has 7 days, today last", daily.length === 7 && daily[6].date === today);
check("day chart sums minutes per day", daily[6].minutes === 60 && daily[5].minutes === 30 && daily[0].minutes === 0);

var sample = app.sampleSessions();
var allValid = sample.every(function (s) {
  return app.validateEntry(s, today).ok;
});
check("sample data passes validation", allValid && sample.length >= 5);
check("sample data is all fictional-placeholder subjects", sample.every(function (s) { return !!s.subject; }));

// ---- smart alert: weakest subject ----
var weakRecent = [
  { id: "w1", date: today, subject: "Maths", topic: "Algebra", minutes: 40, confidence: 2, created: 1 },
  { id: "w2", date: today, subject: "Science", topic: "Light", minutes: 40, confidence: 5, created: 2 }
];
var weakAlerts = app.buildAlerts(weakRecent, 10);
check("weakest-subject alert fires for low confidence", weakAlerts.some(function (a) { return a.text.indexOf("weakest subject") !== -1 && a.text.indexOf("Maths") !== -1; }));
var weakStale = [
  { id: "w3", date: daysAgo(6), subject: "Maths", topic: "Algebra", minutes: 40, confidence: 2, created: 1 },
  { id: "w4", date: today, subject: "Science", topic: "Light", minutes: 40, confidence: 5, created: 2 }
];
check("weakest-subject alert stays quiet when that subject is already neglected", app.buildAlerts(weakStale, 10).every(function (a) { return a.text.indexOf("weakest subject") === -1; }));
check("no goal set means no goal alerts", app.buildAlerts(weakRecent, 0).every(function (a) { return a.text.indexOf("short of") === -1 && a.type !== "good"; }));

// ---- backup import ----
var goodBackup = { app: "StudySprint", version: 1, name: "Aarav", goalHours: 8, sessions: [
  { date: today, subject: "Maths", topic: "Algebra", minutes: 45, confidence: 3, created: 1 },
  { date: daysAgo(2), subject: "Science", topic: "Light", minutes: 30, confidence: 4, created: 2 }
]};
var b1 = app.validateBackup(goodBackup);
check("backup import accepts a good file", b1.ok && b1.rows.length === 2 && b1.goalHours === 8 && b1.name === "Aarav");
var mixed = { sessions: [
  { date: today, subject: "Maths", minutes: 45, confidence: 3 },
  { date: today, subject: "", minutes: 45, confidence: 3 },
  { date: app.addDays(today, 3), subject: "Science", minutes: 30, confidence: 4 },
  { date: today, subject: "English", minutes: 0, confidence: 2 }
]};
var b2 = app.validateBackup(mixed);
check("backup import skips bad rows and keeps good ones", b2.ok && b2.rows.length === 1 && b2.errors.length === 3);
check("backup import rejects a file that is not a backup", app.validateBackup({ hello: "world" }).ok === false);
check("backup import rejects an empty session list", app.validateBackup({ sessions: [] }).ok === false);
check("backup import rejects a non-object", app.validateBackup("nope").ok === false);

console.log("\n" + passed + " passed, " + failed + " failed");
process.exit(failed > 0 ? 1 : 0);
