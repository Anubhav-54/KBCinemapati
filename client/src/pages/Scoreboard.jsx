import React, { useEffect, useMemo, useState } from "react";
import { getSocket } from "../lib/socket.js";

export default function Scoreboard() {
  const socket = useMemo(() => getSocket(), []);
  const [state, setState] = useState(null);

  useEffect(() => {
    const onState = (s) => setState(s);
    socket.on("state", onState);
    return () => socket.off("state", onState);
  }, [socket]);

  const teams = [...(state?.teams ?? [])]
    .filter((t) => (state?.qualifiers?.length ? state.qualifiers.includes(t.teamId) : true))
    .sort((a, b) => (b.score ?? 0) - (a.score ?? 0));

  const leaderId = teams[0]?.teamId;

  return (
    <div className="min-h-screen bg-black text-white">
      <div className="px-6 py-8">
        <div className="text-center">
          <div className="text-4xl md:text-6xl font-normal tracking-tight text-gold-400">Scoreboard</div>
          <div className="mt-2 text-white/60 font-normal">Auto-sorted by score</div>
        </div>

        <div className="mx-auto mt-8 max-w-4xl grid gap-3">
          {teams.length === 0 ? (
            <div className="text-center text-white/60">No teams yet.</div>
          ) : null}
          {teams.map((t, idx) => (
            <div
              key={t.teamId}
              className={
                "rounded-2xl border px-6 py-4 flex items-center justify-between " +
                (t.teamId === leaderId ? "border-gold-400/60 bg-gold-400/10" : "border-white/10 bg-white/5")
              }
            >
              <div className="flex items-center gap-4">
                <div className="text-2xl font-normal text-gold-400">{idx + 1}</div>
                <div className="text-2xl md:text-3xl font-normal">{t.teamName}</div>
              </div>
              <div className="text-3xl md:text-4xl font-normal">{t.score ?? 0}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

