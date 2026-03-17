import React from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import Home from "./Home.jsx";
import OrganizerLogin from "./OrganizerLogin.jsx";
import OrganizerDashboard from "./OrganizerDashboard.jsx";
import AdminRound from "./AdminRound.jsx";
import Register from "./Register.jsx";
import Answer from "./Answer.jsx";
import Poll from "./Poll.jsx";
import Scoreboard from "./Scoreboard.jsx";
import GameScreen from "./GameScreen.jsx";

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/organizer-login" element={<OrganizerLogin />} />
      <Route path="/admin" element={<OrganizerDashboard />} />
      <Route path="/admin/round/:roundId" element={<AdminRound />} />
      <Route path="/register" element={<Register />} />
      <Route path="/answer" element={<Answer />} />
      <Route path="/poll" element={<Poll />} />
      <Route path="/scoreboard" element={<Scoreboard />} />
      <Route path="/game" element={<GameScreen />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

