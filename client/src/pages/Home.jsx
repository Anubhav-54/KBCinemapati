import React from "react";
import { Link, useNavigate } from "react-router-dom";
import BrandHeader from "../components/BrandHeader.jsx";
import CenterTitle from "../components/CenterTitle.jsx";
import NetflixCard from "../components/NetflixCard.jsx";
import { ErrorBox, PrimaryButton, SecondaryButton, TextInput } from "../components/Ui.jsx";
import { SERVER_URL } from "../lib/api.js";

export default function Home() {
  const nav = useNavigate();
  const [teamOrUser, setTeamOrUser] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [error, setError] = React.useState(null);
  const [loading, setLoading] = React.useState(false);

  async function onLogin(e) {
    e.preventDefault();
    setError(null);

    if (teamOrUser.trim() === "orgkbc" && password === "Anubhav@2005") {
      sessionStorage.setItem("kbc_admin", "1");
      nav("/admin");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch(new URL("/api/team/login", SERVER_URL).toString(), {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ teamName: teamOrUser, password })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.message || "Invalid team name or password.");
      localStorage.setItem("kbc_team_auth", JSON.stringify({ token: data.token, team: data.team }));
      nav("/answer");
    } catch (err) {
      setError(err?.message || "Login failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-cinematic px-4 py-10 flex flex-col items-center justify-center gap-8">
      <BrandHeader />
      <CenterTitle subtitle="Kaun Banega Cinemapati" />

      <NetflixCard title="Login">
        <form className="space-y-4" onSubmit={onLogin}>
          <ErrorBox message={error} />
          <TextInput label="Username / Team Name" value={teamOrUser} onChange={(e) => setTeamOrUser(e.target.value)} />
          <TextInput label="Password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} />
          <PrimaryButton type="submit" disabled={loading || !teamOrUser.trim() || !password}>
            {loading ? "Logging in…" : "Login"}
          </PrimaryButton>
          <Link to="/register">
            <SecondaryButton type="button">Team Registration</SecondaryButton>
          </Link>
        </form>
      </NetflixCard>
    </div>
  );
}
