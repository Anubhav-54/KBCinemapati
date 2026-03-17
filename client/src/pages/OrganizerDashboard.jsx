import React from "react";
import { Link, Navigate } from "react-router-dom";
import BrandHeader from "../components/BrandHeader.jsx";
import CenterTitle from "../components/CenterTitle.jsx";
import NetflixCard from "../components/NetflixCard.jsx";
import { SecondaryButton } from "../components/Ui.jsx";

export default function OrganizerDashboard() {
  const isAdmin = sessionStorage.getItem("kbc_admin") === "1";
  if (!isAdmin) return <Navigate to="/organizer-login" replace />;

  return (
    <div className="min-h-screen bg-cinematic px-4 py-10 flex flex-col items-center gap-8">
      <BrandHeader />
      <CenterTitle subtitle="Organizer Dashboard" />
      <NetflixCard title="Rounds">
        <div className="grid grid-cols-1 gap-3">
          {[1, 2, 3, 4, 5].map((r) => (
            <Link key={r} to={`/admin/round/${r}`}>
              <SecondaryButton type="button">Round {r}</SecondaryButton>
            </Link>
          ))}
        </div>
        <div className="mt-4 text-center">
          <Link className="text-xs text-white/60 underline hover:text-white" to="/">
            Back to Login
          </Link>
        </div>
      </NetflixCard>
    </div>
  );
}

