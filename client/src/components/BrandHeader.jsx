import React from "react";

export default function BrandHeader() {
  return (
    <div className="fixed left-4 top-4 z-50">
      <div className="flex items-center justify-start">
        <img
          src="/kbc-cinemapati-logo.png"
          alt="Kaun Banega Cinemapati"
          className="h-10 md:h-12 w-auto drop-shadow-[0_14px_22px_rgba(0,0,0,.65)]"
        />
      </div>
    </div>
  );
}

