import React, { useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { fetchJoinQr } from "../lib/api.js";
import { getSocket } from "../lib/socket.js";

const letters = ["A", "B", "C", "D"];

function useAudio(url) {
  const ref = useRef(null);
  useEffect(() => {
    ref.current = new Audio(url);
    ref.current.preload = "auto";
  }, [url]);
  return ref;
}

export default function GameScreen() {
  const [params] = useSearchParams();
  const socket = useMemo(() => getSocket(), []);
  const [state, setState] = useState(null);
  const [question, setQuestion] = useState(null);
  const [reveal, setReveal] = useState(null);
  const [showReveal, setShowReveal] = useState(false);
  const [showResults, setShowResults] = useState(false);
  const [now, setNow] = useState(Date.now());
  const [connected, setConnected] = useState(false);
  const didAutostartRef = useRef(false);
  const [joinQr, setJoinQr] = useState(null);
  const [joinQrError, setJoinQrError] = useState(null);

  const correctAudio = useAudio("/sounds/correct.mp3");
  const wrongAudio = useAudio("/sounds/wrong.mp3");

  useEffect(() => {
    const onState = (s) => {
      setState(s);
      setQuestion(s.question ?? null);
    };
    socket.on("state", onState);
    socket.on("connect", () => setConnected(true));
    socket.on("disconnect", () => setConnected(false));
    socket.on("question", ({ question: q }) => {
      setQuestion(q);
      setReveal(null);
      setShowReveal(false);
      setShowResults(false);
    });
    socket.on("reveal", (r) => {
      setReveal(r);
      setShowReveal(false);
      setShowResults(false);
      window.setTimeout(() => {
        setShowReveal(true);
        // Stage rounds: play correct sound on reveal
        try {
          correctAudio.current?.currentTime && (correctAudio.current.currentTime = 0);
          correctAudio.current?.play?.();
        } catch {
          // ignore autoplay restrictions
        }
      }, 2000);
    });
    return () => {
      socket.off("state", onState);
      socket.off("connect");
      socket.off("disconnect");
      socket.off("question");
      socket.off("reveal");
    };
  }, [socket, correctAudio]);

  // Auto-start first question when arriving from Round "Start" button.
  useEffect(() => {
    const autostart = params.get("autostart") === "1";
    const isAdmin = sessionStorage.getItem("kbc_admin") === "1";
    if (!autostart || !isAdmin) return;
    if (!connected) return;
    if (!state) return;
    if (didAutostartRef.current) return;

    if (state.phase === "lobby" || !state.question) {
      didAutostartRef.current = true;
      socket.emit("host:startNextQuestion");
    }
  }, [params, connected, state, socket]);

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 100);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    let cancelled = false;
    async function run() {
      try {
        setJoinQrError(null);
        const baseUrl = typeof window !== "undefined" ? window.location.origin : undefined;
        const data = await fetchJoinQr(baseUrl, state?.currentQuestionId ?? undefined);
        if (cancelled) return;
        setJoinQr(data);
      } catch (e) {
        if (cancelled) return;
        setJoinQrError(e?.message ?? "Failed to load QR");
      }
    }
    run();
    return () => {
      cancelled = true;
    };
  }, [state?.roomCode, state?.currentQuestionId]);

  const phase = state?.phase ?? "lobby";
  const startedAt = state?.questionStartedAtMs ?? null;
  const timerSeconds = 30;
  const elapsed = startedAt ? Math.max(0, now - startedAt) : 0;
  const remaining = startedAt ? Math.max(0, timerSeconds * 1000 - elapsed) : timerSeconds * 1000;
  const remainingSec = Math.ceil(remaining / 1000);

  const removed = new Set(state?.lifelines?.fiftyFiftyRemoved ?? []);
  const correctLetter = reveal?.correctAnswer ?? null;
  const isAdmin = typeof window !== "undefined" && sessionStorage.getItem("kbc_admin") === "1";

  return (
    <div className="min-h-screen bg-black text-white">
      <div className="min-h-screen flex flex-col">
        <div className="px-8 py-6 flex items-center justify-between border-b border-white/10">
          <div className="flex items-center gap-4">
            <div className="text-3xl font-extrabold tracking-tight text-gold-400">Accolade 4.0</div>
            <div className="text-white/50 font-bold">•</div>
            <div className="text-2xl font-extrabold">Kaun Banega Cinemapati</div>
          </div>
          <div className="flex items-center gap-4">
            <div className="rounded-2xl border border-white/10 bg-white/5 px-5 py-3">
              <div className="text-xs uppercase tracking-[.25em] text-white/60">Timer</div>
              <div className="text-4xl font-extrabold">{phase === "question" ? remainingSec : "—"}</div>
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/5 px-5 py-3">
              <div className="text-xs uppercase tracking-[.25em] text-white/60">Room</div>
              <div className="text-2xl font-extrabold text-gold-400">{state?.roomCode ?? "—"}</div>
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-xs text-white/60">
              {connected ? "Connected" : "Connecting…"}
            </div>
          </div>
        </div>

        <div className="flex-1 px-10 py-10">
          {question ? (
            <div className="mx-auto max-w-6xl">
              <div className="rounded-[28px] border border-white/10 bg-white/5 p-8 shadow-glow">
                <div className="text-center text-white/70 font-extrabold tracking-[.35em] uppercase">
                  {state?.mode === "stage" ? "Stage Quiz" : "Fastest Finger First"}
                </div>
                <div className="mt-6 text-center text-4xl md:text-6xl leading-tight font-extrabold">
                  {question.question}
                </div>

                {joinQr?.qrDataUrl ? (
                  <div className="mt-8 flex flex-col items-center justify-center gap-3">
                    <img
                      src={joinQr.qrDataUrl}
                      alt="Scan to answer"
                      className="h-44 w-44 rounded-2xl border border-white/10 bg-white p-2"
                    />
                    <div className="text-sm text-white/70">
                      Scan to answer: <span className="text-gold-400 font-extrabold">{joinQr.joinUrl}</span>
                    </div>
                  </div>
                ) : joinQrError ? (
                  <div className="mt-8 text-center text-sm text-red-300">{joinQrError}</div>
                ) : null}

                <div className="mt-10 grid grid-cols-1 md:grid-cols-2 gap-6">
                  {question.options.map((opt, idx) => {
                    const letter = letters[idx];
                    const hidden = removed.has(letter);
                    const isCorrect = showReveal && correctLetter === letter;
                    const isWrong = showReveal && correctLetter && correctLetter !== letter;
                    return (
                      <div
                        key={letter}
                        className={
                          "relative rounded-[999px] border px-8 py-6 overflow-hidden transition " +
                          (hidden ? "opacity-25" : "") +
                          (isCorrect
                            ? " border-green-400/60 bg-green-400/15 shadow-[0_0_0_1px_rgba(74,222,128,.25),0_22px_70px_rgba(34,197,94,.12)]"
                            : " border-white/12 bg-black/30") +
                          (showReveal && isWrong ? " opacity-55" : "")
                        }
                      >
                        <div className="flex items-center gap-5">
                          <div className="h-14 w-14 rounded-full bg-gold-400 text-black grid place-items-center text-2xl font-extrabold">
                            {letter}
                          </div>
                          <div className="text-2xl md:text-3xl font-extrabold">{opt}</div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {isAdmin ? (
                  <div className="mt-8 flex items-center justify-center gap-4">
                    <button
                      className="rounded-xl border border-white/15 bg-white/5 px-5 py-3 text-lg hover:bg-white/10 transition disabled:opacity-40 disabled:hover:bg-white/5"
                      onClick={() => setShowResults((v) => !v)}
                      disabled={!reveal?.leaderboardTop10?.length}
                      title={!reveal?.leaderboardTop10?.length ? "Reveal answer first to generate results" : "Show top 10 fastest teams"}
                    >
                      {showResults ? "Hide Results" : "Show Results"}
                    </button>

                    <button
                      className="rounded-xl border border-white/15 bg-gold-400 text-black px-5 py-3 text-lg hover:bg-gold-300 transition disabled:opacity-40"
                      onClick={() => {
                        setShowResults(false);
                        setReveal(null);
                        setShowReveal(false);
                        socket.emit("host:startNextQuestion");
                      }}
                      disabled={!connected || phase === "finished"}
                      title={phase === "finished" ? "No more questions" : "Start next question"}
                    >
                      Next Question
                    </button>
                  </div>
                ) : null}

                {showResults && reveal?.leaderboardTop10?.length ? (
                  <div className="mt-10 rounded-2xl border border-white/10 bg-black/40 p-6">
                    <div className="text-center text-white/70 font-extrabold tracking-[.35em] uppercase">
                      Top 10 Fastest
                    </div>
                    <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-3">
                      {reveal.leaderboardTop10.map((t, i) => (
                        <div
                          key={t.teamId}
                          className="flex items-center justify-between rounded-xl border border-white/10 bg-white/5 px-5 py-4"
                        >
                          <div className="flex items-center gap-4">
                            <div className="h-10 w-10 rounded-full bg-gold-400 text-black grid place-items-center text-lg font-extrabold">
                              {i + 1}
                            </div>
                            <div className="text-xl font-extrabold">{t.teamName}</div>
                          </div>
                          <div className="text-lg font-extrabold text-white/80">
                            {typeof t.timeMs === "number" ? `${(t.timeMs / 1000).toFixed(2)}s` : "—"}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ) : null}

                {reveal && !showReveal ? (
                  <div className="mt-10 text-center">
                    <div className="inline-flex items-center gap-3 rounded-2xl border border-white/10 bg-black/40 px-6 py-4">
                      <div className="h-3 w-3 rounded-full bg-gold-400 animate-pulseSoft" />
                      <div className="text-xl md:text-2xl font-extrabold tracking-wide">Suspense…</div>
                    </div>
                  </div>
                ) : null}
              </div>
            </div>
          ) : (
            <div className="h-full flex items-center justify-center text-white/60 text-2xl font-bold">
              Waiting for organizer to start…
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

