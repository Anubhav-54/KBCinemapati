import React from "react";

export function PrimaryButton({ children, className = "", ...props }) {
  return (
    <button
      className={
        "w-full rounded-xl bg-accent-red px-4 py-3 font-normal tracking-wide text-white shadow-gold hover:brightness-110 active:brightness-95 transition " +
        className
      }
      {...props}
    >
      {children}
    </button>
  );
}

export function SecondaryButton({ children, className = "", ...props }) {
  return (
    <button
      className={
        "w-full rounded-xl border border-white/15 bg-white/5 px-4 py-3 font-normal tracking-wide text-white hover:bg-white/10 transition " +
        className
      }
      {...props}
    >
      {children}
    </button>
  );
}

export function TextInput({ label, className = "", ...props }) {
  return (
    <label className="block">
      <div className="text-sm font-normal text-white/70">{label}</div>
      <input
        className={
          "mt-2 w-full rounded-xl border border-white/15 bg-black/40 px-4 py-3 text-white outline-none focus:border-gold-400/60 focus:ring-2 focus:ring-gold-400/20 transition " +
          className
        }
        {...props}
      />
    </label>
  );
}

export function ErrorBox({ message }) {
  if (!message) return null;
  return <div className="rounded-xl border border-red-500/40 bg-red-500/10 px-4 py-3 text-sm font-normal">{message}</div>;
}

