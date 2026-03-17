import React, { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import BrandHeader from "../components/BrandHeader.jsx";
import CenterTitle from "../components/CenterTitle.jsx";
import NetflixCard from "../components/NetflixCard.jsx";
import { ErrorBox, PrimaryButton, TextInput } from "../components/Ui.jsx";
import { SERVER_URL } from "../lib/api.js";

async function postRegistration(payload) {
  const res = await fetch(new URL("/api/team/register", SERVER_URL).toString(), {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(payload)
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data?.message || `Registration failed (${res.status})`);
  return data;
}

export default function Register() {
  const [teamName, setTeamName] = useState("");
  const [member1, setMember1] = useState("");
  const [member2, setMember2] = useState("");
  const [member3, setMember3] = useState("");
  const [member4, setMember4] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(null);
  const [error, setError] = useState(null);

  const canSubmit = useMemo(() => {
    return teamName.trim() && member1.trim() && member2.trim() && phone.trim().length >= 8 && password.length >= 4;
  }, [teamName, member1, member2, phone, password]);

  async function onSubmit(e) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const data = await postRegistration({ teamName, member1, member2, member3, member4, phone, password });
      setDone(data);
    } catch (err) {
      setError(err?.message || "Registration failed");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-cinematic px-4 py-10 flex flex-col items-center justify-center gap-8">
      <BrandHeader />
      <CenterTitle subtitle="Kaun Banega Cinemapati" />

      <NetflixCard title="Team Registration">
        {done ? (
          <div className="space-y-3 animate-fadeInUp">
            <div className="text-lg font-normal">Welcome to Kaun Banega Cinemapati</div>
            <div className="text-white/70 text-sm">
              Registration successful for <span className="text-gold-400">{done.teamName}</span>.
            </div>
            <Link to="/">
              <PrimaryButton>Back to Home</PrimaryButton>
            </Link>
          </div>
        ) : (
          <form className="space-y-4" onSubmit={onSubmit}>
            <ErrorBox message={error} />
            <TextInput label="Team Name" value={teamName} onChange={(e) => setTeamName(e.target.value)} />
            <TextInput label="Member 1 (Team Lead)" value={member1} onChange={(e) => setMember1(e.target.value)} />
            <TextInput label="Member 2" value={member2} onChange={(e) => setMember2(e.target.value)} />
            <TextInput label="Member 3 (Optional)" value={member3} onChange={(e) => setMember3(e.target.value)} />
            <TextInput label="Member 4 (Optional)" value={member4} onChange={(e) => setMember4(e.target.value)} />
            <TextInput label="Phone Number" value={phone} onChange={(e) => setPhone(e.target.value)} />
            <TextInput label="Password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} />

            <PrimaryButton type="submit" disabled={!canSubmit || submitting}>
              {submitting ? "Submitting…" : "Submit"}
            </PrimaryButton>

            <Link className="block text-center text-sm font-bold text-white/70 hover:text-white" to="/">
              Back
            </Link>
          </form>
        )}
      </NetflixCard>
    </div>
  );
}
