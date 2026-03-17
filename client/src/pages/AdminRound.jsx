import React, { useEffect, useMemo, useState } from "react";
import { Link, Navigate, useNavigate, useParams } from "react-router-dom";
import BrandHeader from "../components/BrandHeader.jsx";
import CenterTitle from "../components/CenterTitle.jsx";
import NetflixCard from "../components/NetflixCard.jsx";
import { ErrorBox, PrimaryButton, SecondaryButton } from "../components/Ui.jsx";
import { getSocket } from "../lib/socket.js";

export default function AdminRound() {
  const isAdmin = sessionStorage.getItem("kbc_admin") === "1";
  const { roundId } = useParams();
  const round = Number(roundId);
  const nav = useNavigate();

  const socket = useMemo(() => getSocket(), []);
  const [state, setState] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!isAdmin) return;
    const onState = (s) => setState(s);
    socket.on("state", onState);
    socket.on("errorMessage", (m) => setError(m?.message ?? "Error"));
    return () => {
      socket.off("state", onState);
      socket.off("errorMessage");
    };
  }, [socket, isAdmin]);

  if (!isAdmin) return <Navigate to="/organizer-login" replace />;
  if (!Number.isInteger(round) || round < 1 || round > 5) return <Navigate to="/admin" replace />;

  const q = state?.question ?? null;

  return (
    <div className="min-h-screen bg-cinematic px-4 py-10 flex flex-col items-center gap-8">
      <BrandHeader />
      <CenterTitle subtitle={`Round ${round}`} />

      <div className="w-full max-w-5xl">
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div className="text-white/80"> </div>
          <Link className="text-white/70 hover:text-white underline" to="/admin">
            Back to Rounds
          </Link>
        </div>

        <div className="mt-4 grid gap-4 md:grid-cols-[.9fr_1.1fr]">
          <NetflixCard>
            <div className="space-y-3">
              <ErrorBox message={error} />
              <PrimaryButton
                onClick={() => {
                  // Navigate to projector view and auto-start the question there
                  nav("/game?autostart=1");
                }}
              >
                Start
              </PrimaryButton>
              <SecondaryButton onClick={() => socket.emit("host:reveal")}>Reveal</SecondaryButton>
            </div>
          </NetflixCard>

          <div className="rounded-2xl border border-white/10 bg-black/55 shadow-glow backdrop-blur-md p-6">
            {!q ? (
              <div className="text-white/60">Click Start to show Question 1.</div>
            ) : (
              <>
                <div className="text-white/70 text-sm">Now showing</div>
                <div className="mt-2 text-2xl md:text-3xl">{q.question}</div>
                <div className="mt-4 grid gap-3">
                  {q.options?.map((opt, i) => (
                    <div key={i} className="rounded-xl border border-white/10 bg-white/5 px-4 py-3">
                      <span className="text-gold-400">{String.fromCharCode(65 + i)}.</span> <span className="ml-2">{opt}</span>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

