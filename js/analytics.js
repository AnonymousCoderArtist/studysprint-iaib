/* StudySprint: hisaab aur analytics.
   app.js se alag kiya gaya hissa; index.html ise order me load karta hai. */

'use strict';

  // 3. Hisaab, sab kuch saved sessions se
  function computeAnalytics() {
    const today = getTodayStr();
    const weekStart = addDaysStr(today, -6);

    const last7Days = [];
    for (let i = 6; i >= 0; i--) {
      const date = addDaysStr(today, -i);
      const [y, m, d] = date.split('-').map(Number);
      const label = new Date(y, m - 1, d).toLocaleDateString('en-US', { weekday: 'short' });
      last7Days.push({ date, label, minutes: 0 });
    }
    const dayMap = Object.fromEntries(last7Days.map((d) => [d.date, d]));

    const subjectStats = {};
    let todayMinutes = 0, todayCount = 0, weekMinutes = 0, weekCount = 0, weekConfSum = 0, totalMinutes = 0, totalConfSum = 0;
    const activeDates = new Set();
    const weekActiveDates = new Set();

    sessions.forEach((s) => {
      const conf = s.topic && recallStore[s.topic] && Number.isFinite(recallStore[s.topic].value)
        ? recallStore[s.topic].value
        : s.confidence;
      totalMinutes += s.minutes;
      totalConfSum += conf;
      activeDates.add(s.date);
      if (s.date === today) { todayMinutes += s.minutes; todayCount++; }
      if (s.date >= weekStart && s.date <= today) {
        weekMinutes += s.minutes;
        weekCount++;
        weekConfSum += conf;
        weekActiveDates.add(s.date);
        if (dayMap[s.date]) dayMap[s.date].minutes += s.minutes;
      }

      const key = s.subject.toLowerCase();
      if (!subjectStats[key]) {
        subjectStats[key] = { key, name: s.subject, totalMinutes: 0, weekMinutes: 0, count: 0, confSum: 0, lastDate: s.date, topics: [] };
      }
      const st = subjectStats[key];
      st.name = s.subject;
      st.totalMinutes += s.minutes;
      if (s.date >= weekStart && s.date <= today) st.weekMinutes += s.minutes;
      st.count++;
      st.confSum += conf;
      if (s.date > st.lastDate) st.lastDate = s.date;
      if (s.topic && !st.topics.includes(s.topic)) st.topics.push(s.topic);
    });

    const subjectList = Object.values(subjectStats).map((st) => ({
      ...st,
      avgConfidence: st.confSum / st.count,
      daysSince: diffDays(st.lastDate, today)
    }));

    const weakestSubject = subjectList.length > 0
      ? [...subjectList].sort((a, b) => a.avgConfidence - b.avgConfidence || b.daysSince - a.daysSince)[0]
      : null;

    const weekSubjects = subjectList.filter((s) => s.weekMinutes > 0).sort((a, b) => b.weekMinutes - a.weekMinutes);
    const topWeekSubject = weekSubjects[0] || null;

    let streak = 0;
    let cur = today;
    while (activeDates.has(cur)) { streak++; cur = addDaysStr(cur, -1); }

    const untouchedSubjects = subjectList.filter((s) => s.daysSince >= 3).sort((a, b) => b.daysSince - a.daysSince);

    const goalMinutes = Math.round(settings.weeklyGoalHours * 60);
    const goalPct = goalMinutes > 0 ? Math.min(100, Math.round((weekMinutes / goalMinutes) * 100)) : 0;
    const goalRemainingMinutes = Math.max(0, goalMinutes - weekMinutes);
    const goalHit = goalMinutes > 0 && weekMinutes >= goalMinutes;

    const examDaysLeft = settings.examDate && isRealDateString(settings.examDate) ? diffDays(today, settings.examDate) : null;

    // Smart Alerts (Exact Problem Statement Examples!)
    const alerts = [];
    if (untouchedSubjects.length > 0) {
      const first = untouchedSubjects[0];
      alerts.push({
        type: 'warn',
        text: `You haven't studied ${first.name} for ${first.daysSince} days. Time to revise it!`
      });
    }
    if (goalMinutes > 0) {
      if (goalHit) {
        alerts.push({
          type: 'celebrate',
          text: `Target hit! ${formatDuration(weekMinutes)} logged vs your ${settings.weeklyGoalHours}h goal.`
        });
      } else if (sessions.length > 0) {
        alerts.push({
          type: 'danger',
          text: `You're ${formatDuration(goalRemainingMinutes)} short of this week's target.`
        });
      }
    }
    if (sessions.length > 0 && todayCount === 0) {
      alerts.push({ type: 'warn', text: 'Nothing logged today. Start a quick sprint.' });
    }
    if (weakestSubject) {
      alerts.push({
        type: 'danger',
        text: `Weakest subject: ${weakestSubject.name} (${weakestSubject.avgConfidence.toFixed(1)}/5 confidence).`
      });
    }

    const reviseList = subjectList
      .filter((s) => s.avgConfidence <= 3.5 || s.daysSince >= 3 || (weakestSubject && s.key === weakestSubject.key))
      .sort((a, b) => a.avgConfidence - b.avgConfidence || b.daysSince - a.daysSince)
      .slice(0, 3);

    // Pace Status for Operations View
    const avgDailyMins = weekMinutes / 7;
    const dailyGoalMins = goalMinutes / 7;
    let paceLabel = 'Keep up the pace!';
    let paceClass = 'ahead';
    if (sessions.length === 0) {
      paceLabel = 'Log sessions to track pace';
      paceClass = '';
    } else if (goalHit) {
      paceLabel = 'Weekly target crushed! Keep up the pace!';
      paceClass = 'ahead';
    } else if (avgDailyMins < dailyGoalMins * 0.85) {
      const neededToday = Math.max(15, Math.round(dailyGoalMins - todayMinutes));
      paceLabel = `You're slowing down. Aim for ${formatDuration(neededToday)} more today`;
      paceClass = 'behind';
    }

    return {
      today, last7Days, todayMinutes, todayCount, weekMinutes, weekCount,
      weekAvgConf: weekCount > 0 ? weekConfSum / weekCount : null,
      weekActiveDaysCount: weekActiveDates.size,
      totalMinutes, totalAvgConf: sessions.length > 0 ? totalConfSum / sessions.length : null,
      subjectList, weekSubjects, weakestSubject, topWeekSubject, streak, untouchedSubjects,
      goalMinutes, goalPct, goalRemainingMinutes, goalHit, examDaysLeft, examName: settings.examName || '', alerts, reviseList,
      paceLabel, paceClass, dailyGoalMins
    };
  }

