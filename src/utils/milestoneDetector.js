/**
 * Milestone detector utility for React Native.
 * Each function returns { title, subtitle, emoji, color } or null.
 * Colors: 'gold' | 'red' | 'blue' | 'green'
 */

// ─── CRICKET ─────────────────────────────────────────────────────────────────

export function detectCricketMilestone(balls, data, prevData) {
  if (!balls || balls.length === 0) return null;
  const prevBalls = prevData?.cricketBalls || [];

  // Guard: only fire on genuinely new ball
  const isNewBall = balls.length > prevBalls.length;
  if (!isNewBall) return null;

  const latest = balls[balls.length - 1];

  const isSix   = (b) => b.isSix  === true || b.event === "6";
  const isFour  = (b) => b.isFour === true || b.event === "4";
  const isLegal = (b) => b.legalDelivery === true;

  const countStreakIn = (arr, predicate) => {
    let count = 0;
    for (let i = arr.length - 1; i >= 0; i--) {
      if (predicate(arr[i])) count++;
      else break;
    }
    return count;
  };

  // 1. Consecutive sixes
  if (isSix(latest)) {
    const s  = countStreakIn(balls, isSix);
    const ps = countStreakIn(prevBalls, isSix);
    if (s === 3 && ps === 2) return { title: "3 Consecutive Sixes! 🔥", subtitle: `${latest.batsmanName || "Batsman"} on fire!`, emoji: "💥", color: "gold" };
    if (s === 4 && ps === 3) return { title: "4 Sixes in a Row!", subtitle: `${latest.batsmanName || "Batsman"} — Unstoppable!`, emoji: "🚀", color: "gold" };
    if (s >= 5 && ps === s - 1) return { title: `${s} Sixes Streak!`, subtitle: `${latest.batsmanName || "Batsman"} — LEGEND`, emoji: "👑", color: "gold" };
  }

  // 2. Consecutive fours
  if (isFour(latest)) {
    const f  = countStreakIn(balls, isFour);
    const pf = countStreakIn(prevBalls, isFour);
    if (f === 3 && pf === 2) return { title: "3 Fours in a Row!", subtitle: `${latest.batsmanName || "Batsman"} — Boundary Machine`, emoji: "🏏", color: "blue" };
    if (f >= 4 && pf === f - 1) return { title: `${f} Fours in a Row!`, subtitle: `${latest.batsmanName || "Batsman"}`, emoji: "🏏", color: "blue" };
  }

  // 3. Hat-trick (match by bowlerName for reliability)
  if (latest.eventType === "wicket") {
    const last3 = balls.slice(-3);
    if (
      last3.length === 3 &&
      last3.every(b => b.eventType === "wicket") &&
      last3.every(b => b.bowlerName === latest.bowlerName)
    ) {
      return { title: "HAT-TRICK! 🎳", subtitle: `${latest.bowlerName || "Bowler"} — 3 wickets in a row!`, emoji: "🎳", color: "red" };
    }
  }

  // 4. Batsman milestone — match by playerId across stats slots
  const checkBatsmanMilestone = (currentStats) => {
    if (!currentStats?.playerId) return null;
    const prevStats = [prevData?.batsman1Stats, prevData?.batsman2Stats].find(
      s => s?.playerId === currentStats.playerId
    );
    const runs     = currentStats.runs ?? 0;
    const prevRuns = prevStats?.runs   ?? 0;
    if (prevRuns < 50  && runs >= 50  && runs < 100) return { title: "FIFTY! ✨", subtitle: `${currentStats.playerName} — 50 runs`, emoji: "🏅", color: "gold" };
    if (prevRuns < 100 && runs >= 100 && runs < 150) return { title: "CENTURY! 💯", subtitle: `${currentStats.playerName} — 100 runs!`, emoji: "🏆", color: "gold" };
    if (prevRuns < 150 && runs >= 150)               return { title: "150! MAGNIFICENT!", subtitle: `${currentStats.playerName}`, emoji: "👑", color: "gold" };
    return null;
  };

  const m1 = checkBatsmanMilestone(data.batsman1Stats);
  if (m1) return m1;
  const m2 = checkBatsmanMilestone(data.batsman2Stats);
  if (m2) return m2;

  // 5. Bowler 5-wicket haul
  const bowlerW     = data.bowlerStats?.wickets     ?? 0;
  const prevBowlerW = prevData?.bowlerStats?.wickets ?? 0;
  if (prevBowlerW < 5 && bowlerW >= 5) return {
    title: "FIVE-FOR! 🔥",
    subtitle: `${data.bowlerStats?.playerName} — 5 wickets!`,
    emoji: "🎳",
    color: "red",
  };

  // 6. Match-winning shot (target reached in 2nd innings)
  if (!data.firstInnings && data.target <= 0) {
    if (isSix(latest)) return { title: "WON WITH A SIX! 🎆", subtitle: `${latest.batsmanName || "Batsman"} — Match winner!`, emoji: "🎆", color: "green" };
    if (isFour(latest)) return { title: "WON WITH A FOUR! 🎇", subtitle: `${latest.batsmanName || "Batsman"} — Match winner!`, emoji: "🎇", color: "green" };
  }

  // 7. Maiden over (when balls resets to 0 and overs increases)
  if (
    data.balls === 0 &&
    data.overs > 0 &&
    prevData &&
    data.overs > (prevData.overs ?? 0)
  ) {
    const completedOverNo = data.overs - 1;
    const overBalls = prevBalls.filter(b => b.overNumber === completedOverNo && isLegal(b));
    const overRuns  = overBalls.reduce((sum, b) => sum + (b.runs ?? 0), 0);
    if (overBalls.length >= 6 && overRuns === 0) return {
      title:    "MAIDEN OVER! 🔒",
      subtitle: `${prevData.bowlerStats?.playerName || "Bowler"} — Over ${completedOverNo + 1}`,
      emoji:    "🔒",
      color:    "blue",
    };
  }

  return null;
}

// ─── FUTSAL / FOOTBALL ───────────────────────────────────────────────────────

export function detectFutsalMilestone(data, prevData) {
  if (!data || !prevData) return null;
  const events = data.futsalEvents || data.events || [];
  const prevEvents = prevData.futsalEvents || prevData.events || [];
  if (events.length <= prevEvents.length) return null;

  const latest = events[events.length - 1];
  const s1 = data.team1Score || 0;
  const s2 = data.team2Score || 0;
  const ps1 = prevData.team1Score || 0;
  const ps2 = prevData.team2Score || 0;

  if (latest.eventType === "GOAL") {
    const scorer = latest.playerName || "Player";
    const team = latest.teamId === data.team1Id ? (data.team1Name || "Team 1") : (data.team2Name || "Team 2");
    // Hat-trick
    const teamGoals = events.filter(e => e.eventType === "GOAL" && e.playerId === latest.playerId).length;
    if (teamGoals === 3) return { title: "HAT-TRICK! ⚽🎩", subtitle: `${scorer} — 3 goals!`, emoji: "🎩", color: "gold" };
    // Comeback
    if ((s1 > s2 && ps1 < ps2) || (s2 > s1 && ps2 < ps1))
      return { title: "COMEBACK! 🔄", subtitle: `${team} turns it around!`, emoji: "🔄", color: "red" };
    return { title: "GOAL! ⚽", subtitle: `${scorer} — ${team}`, emoji: "⚽", color: "green" };
  }

  return null;
}

// ─── VOLLEYBALL ──────────────────────────────────────────────────────────────

export function detectVolleyballMilestone(data, prevData) {
  if (!data || !prevData) return null;
  const events = data.volleyballEvents || data.events || [];
  const prevEvents = prevData.volleyballEvents || prevData.events || [];
  if (events.length <= prevEvents.length) return null;

  const latest = events[events.length - 1];
  const t1 = data.team1Score || 0;
  const t2 = data.team2Score || 0;
  const pt1 = prevData.team1Score || 0;
  const pt2 = prevData.team2Score || 0;
  const gameTarget = data.pointsToWin || 25;

  // Game point
  if (t1 === gameTarget - 1 && t1 > t2 && !(pt1 === gameTarget - 1 && pt1 > pt2))
    return { title: "Game Point! 🎯", subtitle: `${data.team1Name || "Team 1"} — one away!`, emoji: "🎯", color: "gold" };
  if (t2 === gameTarget - 1 && t2 > t1 && !(pt2 === gameTarget - 1 && pt2 > pt1))
    return { title: "Game Point! 🎯", subtitle: `${data.team2Name || "Team 2"} — one away!`, emoji: "🎯", color: "gold" };

  // 5-point streak
  const scoringEvts = events.filter(e => ["POINT", "SMASH", "SERVICE_ACE"].includes(e.eventType));
  if (scoringEvts.length >= 5) {
    const last5 = scoringEvts.slice(-5);
    const prevLast5 = scoringEvts.slice(-6, -1);
    const allSame = last5.every(e => e.teamId === latest.teamId);
    const prevAllSame = prevLast5.length >= 5 && prevLast5.slice(-5).every(e => e.teamId === latest.teamId);
    if (allSame && !prevAllSame)
      return { title: "5 in a Row! 🔥", subtitle: `${latest.teamName || "Team"} — momentum!`, emoji: "🔥", color: "red" };
  }

  return null;
}

// ─── BADMINTON ───────────────────────────────────────────────────────────────

export function detectBadmintonMilestone(data, prevData) {
  if (!data || !prevData) return null;
  const events = data.badmintonEvents || data.events || [];
  const prevEvents = prevData.badmintonEvents || prevData.events || [];
  if (events.length <= prevEvents.length) return null;

  const latest = events[events.length - 1];
  const t1 = data.team1Score || 0;
  const t2 = data.team2Score || 0;
  const pt1 = prevData.team1Score || 0;
  const pt2 = prevData.team2Score || 0;
  const gameTarget = data.pointsToWin || 21;

  if (t1 === gameTarget - 1 && t1 > t2 && !(pt1 === gameTarget - 1))
    return { title: "Game Point! 🏸", subtitle: `${data.team1Name || "Team 1"}`, emoji: "🏸", color: "gold" };
  if (t2 === gameTarget - 1 && t2 > t1 && !(pt2 === gameTarget - 1))
    return { title: "Game Point! 🏸", subtitle: `${data.team2Name || "Team 2"}`, emoji: "🏸", color: "gold" };

  // Smash streak
  const smashes = events.filter(e => e.eventType === "SMASH");
  const prevSmashes = prevEvents.filter(e => e.eventType === "SMASH");
  if (smashes.length > prevSmashes.length && smashes.length % 3 === 0)
    return { title: "Smash Streak! 💥", subtitle: `${latest.playerName || "Player"} dominating!`, emoji: "💥", color: "red" };

  return null;
}

// ─── TABLE TENNIS ────────────────────────────────────────────────────────────

export function detectTableTennisMilestone(data, prevData) {
  if (!data || !prevData) return null;
  const events = data.tableTennisEvents || data.events || [];
  const prevEvents = prevData.tableTennisEvents || prevData.events || [];
  if (events.length <= prevEvents.length) return null;

  const latest = events[events.length - 1];
  const t1 = data.team1Score || 0;
  const t2 = data.team2Score || 0;
  const pt1 = prevData.team1Score || 0;
  const pt2 = prevData.team2Score || 0;
  const gameTarget = data.pointsToWin || 11;

  if (t1 === gameTarget - 1 && t1 > t2 && !(pt1 === gameTarget - 1))
    return { title: "Match Point! 🏓", subtitle: `${data.team1Name || "Team 1"}`, emoji: "🏓", color: "gold" };
  if (t2 === gameTarget - 1 && t2 > t1 && !(pt2 === gameTarget - 1))
    return { title: "Match Point! 🏓", subtitle: `${data.team2Name || "Team 2"}`, emoji: "🏓", color: "gold" };

  return null;
}

// ─── TUG OF WAR ──────────────────────────────────────────────────────────────

export function detectTugOfWarMilestone(data, prevData) {
  if (!data || !prevData) return null;
  const events = data.tugOfWarEvents || [];
  const prevEvents = prevData.tugOfWarEvents || [];
  if (events.length <= prevEvents.length) return null;

  const r1 = data.team1Rounds || 0;
  const r2 = data.team2Rounds || 0;
  const pr1 = prevData.team1Rounds || 0;
  const pr2 = prevData.team2Rounds || 0;
  const rNeeded = data.roundsToWin || 3;

  if (r1 > pr1) {
    if (pr1 < pr2) return { title: "COMEBACK! Round Won! 💪", subtitle: `${data.team1Name || "Team 1"} — back in it!`, emoji: "💪", color: "blue" };
    if (r1 === rNeeded - 1 && r2 === rNeeded - 1) return { title: "Deciding Round! ⚡", subtitle: "Winner takes the match!", emoji: "⚡", color: "red" };
    return { title: `Round ${r1 + r2} Won! 🏆`, subtitle: `${data.team1Name || "Team 1"} — ${r1}–${r2}`, emoji: "🏆", color: "green" };
  }
  if (r2 > pr2) {
    if (pr2 < pr1) return { title: "COMEBACK! Round Won! 💪", subtitle: `${data.team2Name || "Team 2"} — back in it!`, emoji: "💪", color: "blue" };
    if (r1 === rNeeded - 1 && r2 === rNeeded - 1) return { title: "Deciding Round! ⚡", subtitle: "Winner takes the match!", emoji: "⚡", color: "red" };
    return { title: `Round ${r1 + r2} Won! 🏆`, subtitle: `${data.team2Name || "Team 2"} — ${r2}–${r1}`, emoji: "🏆", color: "green" };
  }

  return null;
}

// ─── LUDO ────────────────────────────────────────────────────────────────────

export function detectLudoMilestone(data, prevData) {
  if (!data || !prevData) return null;
  const events = data.ludoEvents || [];
  const prevEvents = prevData.ludoEvents || [];
  if (events.length <= prevEvents.length) return null;

  const latest = events[events.length - 1];
  if (latest.eventType === "HOME_RUN") {
    const h1 = data.team1HomeRuns || 0;
    const h2 = data.team2HomeRuns || 0;
    const max = data.maxHomeRuns || 4;
    const teamRuns = latest.teamId === data.team1Id ? h1 : h2;
    const teamName = latest.teamId === data.team1Id ? (data.team1Name || "Team 1") : (data.team2Name || "Team 2");
    if (h1 >= max || h2 >= max) return { title: "ALL HOME! 👑", subtitle: `${teamName} WINS!`, emoji: "👑", color: "gold" };
    if (teamRuns === Math.ceil(max * 3 / 4)) return { title: "Almost There! 🏠", subtitle: `${teamName} — ${teamRuns}/${max} home`, emoji: "🏠", color: "green" };
    return { title: "Home Run! 🏠", subtitle: `${teamName} — ${teamRuns}/${max}`, emoji: "🏠", color: "green" };
  }
  if (latest.eventType === "WIN") return { title: "MATCH WON! 🎲", subtitle: `${latest.teamName || "Team"}`, emoji: "🎲", color: "gold" };

  return null;
}

// ─── CHESS ───────────────────────────────────────────────────────────────────

export function detectChessMilestone(data, prevData) {
  if (!data || !prevData) return null;
  const events = data.chessEvents || [];
  const prevEvents = prevData.chessEvents || [];
  if (events.length <= prevEvents.length) return null;

  const latest = events[events.length - 1];
  switch (latest.eventType) {
    case "CHECKMATE": return { title: "CHECKMATE! ♟️", subtitle: `${latest.teamName || "Player"} WINS!`, emoji: "♟️", color: "gold" };
    case "DRAW_AGREED": return { title: "Draw by Agreement 🤝", subtitle: `${data.team1Name || ""} vs ${data.team2Name || ""}`, emoji: "🤝", color: "blue" };
    case "STALEMATE": return { title: "Stalemate — Draw! 🤝", subtitle: "No legal moves — game drawn", emoji: "🤝", color: "blue" };
    case "RESIGN": return { title: "Resigned! 🏳️", subtitle: `${latest.teamName || "Player"} — surrenders`, emoji: "🏳️", color: "red" };
    case "TIMEOUT": return { title: "Time Out! ⏱️", subtitle: `${latest.teamName || "Player"} — ran out of time`, emoji: "⏱️", color: "red" };
    default: return null;
  }
}
