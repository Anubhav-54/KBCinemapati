import React, { useEffect, useMemo, useState } from "react";
import BrandHeader from "../components/BrandHeader.jsx";
import NetflixCard from "../components/NetflixCard.jsx";
import { ErrorBox, PrimaryButton } from "../components/Ui.jsx";
import { getSocket } from "../lib/socket.js";

export default function Poll() {
  const socket = useMemo(() => getSocket(), []);
  const [poll, setPoll] = useState(null);
  const [error, setError] = useState(null);
  const [voted, setVoted] = useState(false);

  useEffect(() => {
    socket.on("poll:state", (p) => setPoll(p));
    socket.on("errorMessage", (m) => setError(m?.message ?? "Error"));
    socket.emit("poll:get");
    return () => {
      socket.off("poll:state");
      socket.off("errorMessage");
    };
  }, [socket]);

  function vote(letter) {
    setError(null);
    socket.emit("poll:vote", { option: letter });
    setVoted(true);
  }

  const open = Boolean(poll?.open);

  return (
    <div className="min-h-screen bg-cinematic px-4 py-10 flex flex-col items-center justify-center gap-8">
      <BrandHeader />

      <NetflixCard title="Audience Poll">
        <div className="space-y-4">
          <ErrorBox message={error} />
          <div className="rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-sm font-normal">
            Status:{" "}
            <span className={open ? "text-green-300" : "text-white/70"}>
              {open ? "OPEN" : "CLOSED"}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-3">
            {["A", "B", "C", "D"].map((l) => (
              <button
                key={l}
                onClick={() => vote(l)}
                disabled={!open || voted}
                className="rounded-2xl border border-white/10 bg-black/40 px-4 py-6 text-2xl font-normal hover:bg-white/10 transition disabled:opacity-60"
              >
                {l}
              </button>
            ))}
          </div>

          {voted ? (
            <div className="text-sm text-white/70">
              Thanks! Your vote is recorded.
            </div>
          ) : (
            <div className="text-xs text-white/60">
              Vote when organizer opens the poll.
            </div>
          )}

          <PrimaryButton onClick={() => window.location.reload()}>Refresh</PrimaryButton>
        </div>
      </NetflixCard>
    </div>
  );
}

