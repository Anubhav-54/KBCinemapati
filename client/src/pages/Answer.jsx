import React, { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import BrandHeader from "../components/BrandHeader.jsx";
import NetflixCard from "../components/NetflixCard.jsx";
import { ErrorBox, PrimaryButton, SecondaryButton, TextInput } from "../components/Ui.jsx";
import { getSocket } from "../lib/socket.js";

export default function Answer() {
  const socket = useMemo(() => getSocket(), []);
  const [params] = useSearchParams();
  const roomFromQr = params.get("room") || "";
  const qidFromQr = params.get("qid") || "";

  const [roomCode, setRoomCode] = useState(roomFromQr);
  const saved = useMemo(() => {
    try {
      return JSON.parse(localStorage.getItem("kbc_team_auth") || "null");
    } catch {
      return null;
    }
  }, []);
  const [teamName, setTeamName] = useState(saved?.team?.teamName ?? "");
  const [state, setState] = useState(null);
  const [question, setQuestion] = useState(null);
  const [picked, setPicked] = useState(null);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    const onState = (s) => {
      setState(s);
      setQuestion(s.question ?? null);
    };
    socket.on("state", onState);
    socket.on("question", ({ question: q }) => {
      setQuestion(q);
      setPicked(null);
      setResult(null);
    });
    socket.on("team:answerResult", (r) => setResult(r));
    socket.on("errorMessage", (m) => setError(m?.message ?? "Error"));
    return () => {
      socket.off("state", onState);
      socket.off("question");
      socket.off("team:answerResult");
      socket.off("errorMessage");
    };
  }, [socket]);

  function submit(letter) {
    setError(null);
    setPicked(letter);
    socket.emit("team:joinAndAnswer", { roomCode, teamName, answer: letter, questionId: qidFromQr || undefined });
  }

  const canAnswer = Boolean(roomCode.trim()) && Boolean(teamName.trim()) && state?.phase === "question" && question && !result?.accepted;

  return (
    <div className="min-h-screen bg-cinematic px-4 py-10 flex flex-col items-center justify-center gap-8">
      <BrandHeader />

      <NetflixCard title="Fastest Finger Answer">
        <div className="space-y-4">
          <ErrorBox message={error} />
          <TextInput label="Room Code" value={roomCode} onChange={(e) => setRoomCode(e.target.value.toUpperCase())} />
          {saved?.team?.teamName ? (
            <div className="rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-sm font-semibold">
              Logged in as <span className="text-gold-400">{saved.team.teamName}</span>{" "}
              <button
                className="ml-3 text-xs font-bold text-white/70 hover:text-white underline"
                onClick={() => {
                  localStorage.removeItem("kbc_team_auth");
                  setTeamName("");
                }}
              >
                Not you?
              </button>
            </div>
          ) : (
            <TextInput label="Team Name" value={teamName} onChange={(e) => setTeamName(e.target.value)} />
          )}

          {question ? (
            <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
              <div className="text-sm text-white/60 font-normal">Question</div>
              <div className="mt-2 text-lg font-normal">{question.question}</div>
              <div className="mt-4 grid grid-cols-1 gap-3">
                {question.options.map((opt, i) => {
                  const letter = ["A", "B", "C", "D"][i];
                  return (
                    <button
                      key={letter}
                      onClick={() => submit(letter)}
                      disabled={!canAnswer}
                      className={
                        "w-full rounded-2xl border px-4 py-3 text-left font-normal transition " +
                        (picked === letter ? "border-gold-400/60 bg-gold-400/10" : "border-white/10 bg-black/30 hover:bg-white/10")
                      }
                    >
                      <span className="text-gold-400">{letter}.</span> <span className="ml-2">{opt}</span>
                    </button>
                  );
                })}
              </div>

              {result ? (
                <div className="mt-4 rounded-xl border border-white/10 bg-black/40 px-4 py-3 text-sm font-normal">
                  {result.accepted ? "Answer submitted!" : result.reason}
                </div>
              ) : (
                <div className="mt-4 text-xs text-white/60">Submit once. Fastest correct teams will be ranked on the projector.</div>
              )}
            </div>
          ) : (
            <div className="text-white/60 text-sm">
              Waiting for organizer to start a question…
            </div>
          )}

          <SecondaryButton onClick={() => setPicked(null)} disabled={!picked}>
            Change selection
          </SecondaryButton>
          <PrimaryButton onClick={() => window.location.reload()}>Refresh</PrimaryButton>
        </div>
      </NetflixCard>
    </div>
  );
}

