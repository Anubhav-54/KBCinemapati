import React from "react";

export default function CenterTitle({ subtitle }) {
  return (
    <div className="w-full flex flex-col items-center text-center">
      <div className="font-poppins text-[48px] md:text-[56px] leading-none tracking-[-0.5px] drop-shadow-[0_16px_34px_rgba(0,0,0,.55)]">
        <span className="text-accoladeGray font-[600]">Accolade</span>{" "}
        <span className="text-accoladePurple font-[600]">4.0</span>
      </div>
      {subtitle ? (
        <div className="mt-3 text-sm md:text-base text-white/65 tracking-[.22em] uppercase">
          {subtitle}
        </div>
      ) : null}
    </div>
  );
}

