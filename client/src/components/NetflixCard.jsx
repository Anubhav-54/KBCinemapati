import React from "react";

export default function NetflixCard({ title, children }) {
  return (
    <div className="w-full max-w-md rounded-2xl border border-white/10 bg-black/60 shadow-glow backdrop-blur-md p-6 md:p-7">
      {title ? <h2 className="text-2xl font-normal">{title}</h2> : null}
      <div className={title ? "mt-4" : ""}>{children}</div>
    </div>
  );
}

