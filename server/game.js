import { nanoid } from "nanoid";

export function createGame({ questions }) {
  const state = {
    phase: "lobby", // lobby | question | reveal | finished
    roomCode: randomRoomCode(),
    questionIndex: -1,
    questionStartedAtMs: null,
    currentQuestionId: null,
    lifelines: {
      fiftyFiftyRemoved: null // e.g. ["B","D"]
    },
    poll: {
      open: false,
      counts: { A: 0, B: 0, C: 0, D: 0 }
    },
    // socketId -> { teamId, teamName, joinedAtMs }
    playersBySocket: new Map(),
    // teamId -> { teamId, teamName, socketId, active }
    teamsById: new Map(),
    // questionId -> Map(teamId -> { teamId, answerIndex, isCorrect, answeredAtMs })
    answersByQuestionId: new Map(),
    // teamId -> total score (correct answers count in round)
    scoreByTeamId: new Map(),
    questions
  };

  function publicState() {
    return {
      phase: state.phase,
      roomCode: state.roomCode,
      questionIndex: state.questionIndex,
      questionStartedAtMs: state.questionStartedAtMs,
      currentQuestionId: state.currentQuestionId,
      lifelines: state.lifelines,
      poll: publicPoll(),
      qualifiers: computeAdvancersUpToQuestionIndex().map((q) => q.teamId),
      teams: [...state.teamsById.values()].map((t) => ({
        teamId: t.teamId,
        teamName: t.teamName,
        active: t.active,
        score: state.scoreByTeamId.get(t.teamId) ?? 0
      }))
    };
  }

  function currentQuestionSafe() {
    if (state.questionIndex < 0 || state.questionIndex >= state.questions.length) return null;
    const q = state.questions[state.questionIndex];
    return {
      id: `q${state.questionIndex + 1}`,
      question: q.question,
      options: q.options
    };
  }

  function computeLeaderboard(questionId) {
    const map = state.answersByQuestionId.get(questionId);
    if (!map) return [];
    const answers = [...map.values()];
    const correct = answers.filter((a) => a.isCorrect);
    correct.sort((a, b) => a.answeredAtMs - b.answeredAtMs);
    const top10 = correct.slice(0, 10).map((a) => {
      const team = state.teamsById.get(a.teamId);
      return {
        teamId: a.teamId,
        teamName: team?.teamName ?? "Unknown",
        answeredAtMs: a.answeredAtMs,
        timeMs: state.questionStartedAtMs ? a.answeredAtMs - state.questionStartedAtMs : null
      };
    });
    return top10;
  }

  function computeAdvancersUpToQuestionIndex() {
    // For "Fastest Finger First": pick 1 winner per question.
    // If the same team wins again, pick the next fastest *new* team for that question,
    // so after 5 questions you get 5 qualifying teams (when possible).
    const winners = [];
    const alreadyQualified = new Set();
    for (let i = 0; i <= state.questionIndex; i++) {
      const q = state.questions[i];
      const top10 = computeLeaderboard(q.id);
      const pick = top10.find((t) => !alreadyQualified.has(t.teamId));
      if (pick) {
        winners.push({ ...pick, questionId: q.id, questionNumber: i + 1 });
        alreadyQualified.add(pick.teamId);
      }
    }
    return winners;
  }

  function joinTeam({ socketId, teamName }) {
    const trimmed = (teamName ?? "").trim();
    if (!trimmed) throw new Error("Team name is required.");
    if (trimmed.length > 30) throw new Error("Team name must be <= 30 characters.");

    // If this socket already has a team, update name and keep teamId.
    const existing = state.playersBySocket.get(socketId);
    if (existing) {
      const team = state.teamsById.get(existing.teamId);
      if (team) team.teamName = trimmed;
      return { teamId: existing.teamId, teamName: trimmed };
    }

    const teamId = nanoid(8);
    state.playersBySocket.set(socketId, { teamId, teamName: trimmed, joinedAtMs: Date.now() });
    state.teamsById.set(teamId, { teamId, teamName: trimmed, socketId, active: true });
    state.scoreByTeamId.set(teamId, 0);
    return { teamId, teamName: trimmed };
  }

  function setDisconnected(socketId) {
    const player = state.playersBySocket.get(socketId);
    if (!player) return;
    const team = state.teamsById.get(player.teamId);
    if (team) team.active = false;
  }

  function setReconnected(socketId, teamId) {
    const team = state.teamsById.get(teamId);
    if (!team) throw new Error("Unknown team.");
    team.socketId = socketId;
    team.active = true;
    state.playersBySocket.set(socketId, { teamId, teamName: team.teamName, joinedAtMs: Date.now() });
    return { teamId: team.teamId, teamName: team.teamName };
  }

  function startNextQuestion() {
    if (state.phase === "finished") throw new Error("Game is finished.");
    const nextIndex = state.questionIndex + 1;
    if (nextIndex >= state.questions.length) {
      state.phase = "finished";
      state.questionIndex = state.questions.length - 1;
      state.currentQuestionId = null;
      state.questionStartedAtMs = null;
      return null;
    }
    state.questionIndex = nextIndex;
    const q = state.questions[state.questionIndex];
    state.phase = "question";
    state.currentQuestionId = `q${state.questionIndex + 1}`;
    state.questionStartedAtMs = Date.now();
    state.lifelines.fiftyFiftyRemoved = null;
    state.poll.open = false;
    state.poll.counts = { A: 0, B: 0, C: 0, D: 0 };
    if (!state.answersByQuestionId.has(state.currentQuestionId)) state.answersByQuestionId.set(state.currentQuestionId, new Map());
    return currentQuestionSafe();
  }

  function revealAnswer() {
    if (state.phase !== "question") throw new Error("No active question.");
    state.phase = "reveal";
    const q = state.questions[state.questionIndex];
    const leaderboard = computeLeaderboard(state.currentQuestionId);
    // Score: +1 for correct (optional). Here we give +1 to ALL correct answers.
    const answers = [...(state.answersByQuestionId.get(state.currentQuestionId)?.values() ?? [])];
    for (const a of answers) {
      if (!a.isCorrect) continue;
      const prev = state.scoreByTeamId.get(a.teamId) ?? 0;
      state.scoreByTeamId.set(a.teamId, prev + 1);
    }
    return {
      correctAnswer: q.correctAnswer,
      leaderboardTop10: leaderboard,
      advancers: computeAdvancersUpToQuestionIndex()
    };
  }

  function submitAnswer({ socketId, answer, questionId }) {
    if (state.phase !== "question") throw new Error("No active question.");
    if (questionId && questionId !== state.currentQuestionId) throw new Error("This QR is for a different question.");
    const player = state.playersBySocket.get(socketId);
    if (!player) throw new Error("Join first.");
    const q = state.questions[state.questionIndex];
    const map = state.answersByQuestionId.get(state.currentQuestionId);
    if (!map) throw new Error("Internal: missing answers map.");
    if (map.has(player.teamId)) return { accepted: false, reason: "Already answered." };
    const letter = (answer ?? "").toString().trim().toUpperCase();
    if (!["A", "B", "C", "D"].includes(letter)) throw new Error("Invalid answer.");
    const answeredAtMs = Date.now();
    map.set(player.teamId, {
      teamId: player.teamId,
      answer: letter,
      isCorrect: letter === q.correctAnswer,
      answeredAtMs
    });
    return { accepted: true, isCorrect: letter === q.correctAnswer };
  }

  function lifeline5050() {
    if (state.phase !== "question") throw new Error("No active question.");
    const q = state.questions[state.questionIndex];
    const correct = q.correctAnswer;
    const wrong = ["A", "B", "C", "D"].filter((x) => x !== correct);
    shuffleInPlace(wrong);
    state.lifelines.fiftyFiftyRemoved = wrong.slice(0, 2);
    return state.lifelines.fiftyFiftyRemoved;
  }

  function pollOpen() {
    state.poll.open = true;
    return publicPoll();
  }
  function pollClose() {
    state.poll.open = false;
    return publicPoll();
  }
  function pollReset() {
    state.poll.counts = { A: 0, B: 0, C: 0, D: 0 };
    return publicPoll();
  }
  function pollVote(option) {
    const k = (option ?? "").toString().trim().toUpperCase();
    if (!["A", "B", "C", "D"].includes(k)) throw new Error("Invalid option.");
    if (!state.poll.open) throw new Error("Poll is closed.");
    state.poll.counts[k] += 1;
    return publicPoll();
  }
  function publicPoll() {
    const counts = state.poll.counts;
    const total = counts.A + counts.B + counts.C + counts.D;
    const pct = {
      A: total ? Math.round((counts.A / total) * 100) : 0,
      B: total ? Math.round((counts.B / total) * 100) : 0,
      C: total ? Math.round((counts.C / total) * 100) : 0,
      D: total ? Math.round((counts.D / total) * 100) : 0
    };
    // fix rounding drift
    const sum = pct.A + pct.B + pct.C + pct.D;
    if (sum !== 100 && total) {
      const keys = ["A", "B", "C", "D"];
      keys.sort((x, y) => counts[y] - counts[x]);
      pct[keys[0]] += 100 - sum;
    }
    return { open: state.poll.open, counts: { ...counts }, percentages: pct, total };
  }

  function setScore(teamId, score) {
    if (!state.teamsById.has(teamId)) throw new Error("Unknown team.");
    if (!Number.isFinite(score)) throw new Error("Invalid score.");
    state.scoreByTeamId.set(teamId, Math.max(0, Math.floor(score)));
  }

  function resetLobby(newRoom = false) {
    state.phase = "lobby";
    state.questionIndex = -1;
    state.questionStartedAtMs = null;
    state.currentQuestionId = null;
    state.answersByQuestionId = new Map();
    state.scoreByTeamId = new Map([...state.teamsById.keys()].map((id) => [id, 0]));
    state.lifelines.fiftyFiftyRemoved = null;
    state.poll.open = false;
    state.poll.counts = { A: 0, B: 0, C: 0, D: 0 };
    if (newRoom) state.roomCode = randomRoomCode();
  }

  return {
    state,
    publicState,
    currentQuestionSafe,
    joinTeam,
    setDisconnected,
    setReconnected,
    startNextQuestion,
    revealAnswer,
    submitAnswer,
    lifeline5050,
    pollOpen,
    pollClose,
    pollReset,
    pollVote,
    publicPoll,
    setScore,
    computeLeaderboard,
    computeAdvancersUpToQuestionIndex,
    resetLobby
  };
}

function randomRoomCode() {
  const alphabet = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
  let s = "";
  for (let i = 0; i < 6; i++) s += alphabet[Math.floor(Math.random() * alphabet.length)];
  return s;
}

function shuffleInPlace(arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
}

