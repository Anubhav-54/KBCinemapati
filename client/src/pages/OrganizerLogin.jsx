import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import BrandHeader from "../components/BrandHeader.jsx";
import CenterTitle from "../components/CenterTitle.jsx";
import NetflixCard from "../components/NetflixCard.jsx";
import { ErrorBox, PrimaryButton, TextInput } from "../components/Ui.jsx";

export default function OrganizerLogin() {
  const nav = useNavigate();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState(null);

  function onSubmit(e) {
    e.preventDefault();
    setError(null);
    if (username.trim() !== "admin" || password !== "accolade123") {
      setError("Invalid organizer credentials.");
      return;
    }
    sessionStorage.setItem("kbc_admin", "1");
    nav("/admin");
  }

  return (
    <div className="min-h-screen bg-cinematic px-4 py-10 flex flex-col items-center justify-center gap-8">
      <BrandHeader />
      <CenterTitle subtitle="Organizer Panel" />
      <NetflixCard title="Organizer Login">
        <form className="space-y-4" onSubmit={onSubmit}>
          <ErrorBox message={error} />
          <TextInput label="Username" value={username} onChange={(e) => setUsername(e.target.value)} placeholder="admin" />
          <TextInput label="Password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="accolade123" />
          <PrimaryButton type="submit">Login</PrimaryButton>
        </form>
      </NetflixCard>
    </div>
  );
}

