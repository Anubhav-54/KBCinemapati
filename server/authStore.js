import fs from "fs";
import path from "path";
import bcrypt from "bcryptjs";
import { nanoid } from "nanoid";

export function createAuthStore({ dataFilePath }) {
  const filePath = dataFilePath;
  const state = load();

  // token -> teamId (in-memory; resets on restart)
  const sessions = new Map();

  function load() {
    try {
      if (!fs.existsSync(filePath)) return { teams: [] };
      const raw = fs.readFileSync(filePath, "utf-8");
      const json = JSON.parse(raw);
      if (!json || typeof json !== "object") return { teams: [] };
      if (!Array.isArray(json.teams)) return { teams: [] };
      return { teams: json.teams };
    } catch {
      return { teams: [] };
    }
  }

  function persist() {
    fs.mkdirSync(path.dirname(filePath), { recursive: true });
    fs.writeFileSync(filePath, JSON.stringify({ teams: state.teams }, null, 2), "utf-8");
  }

  function normalizeTeamName(name) {
    return (name ?? "").toString().trim();
  }

  function findTeamByName(teamName) {
    const key = normalizeTeamName(teamName).toLowerCase();
    return state.teams.find((t) => t.teamNameLower === key) ?? null;
  }

  function registerTeam({ teamName, member1, member2, member3, member4, phone, password }) {
    const tn = normalizeTeamName(teamName);
    if (!tn) throw new Error("Team name is required.");
    if (tn.length > 40) throw new Error("Team name must be <= 40 characters.");
    if (findTeamByName(tn)) throw new Error("Team name already registered.");

    const m1 = (member1 ?? "").toString().trim();
    const m2 = (member2 ?? "").toString().trim();
    const m3 = (member3 ?? "").toString().trim();
    const m4 = (member4 ?? "").toString().trim();
    if (!m1) throw new Error("Member 1 (team lead) is required.");
    if (!m2) throw new Error("Member 2 is required.");
    if (m1.length > 40 || m2.length > 40 || m3.length > 40 || m4.length > 40) throw new Error("Member names must be <= 40 characters.");

    const ph = (phone ?? "").toString().trim();
    if (!ph) throw new Error("Phone number is required.");
    if (ph.length > 20) throw new Error("Phone number must be <= 20 characters.");

    const pw = (password ?? "").toString();
    if (pw.length < 4) throw new Error("Password must be at least 4 characters.");
    if (pw.length > 80) throw new Error("Password is too long.");

    const passwordHash = bcrypt.hashSync(pw, 10);
    const teamId = nanoid(10);
    const createdAt = new Date().toISOString();

    const team = {
      teamId,
      teamName: tn,
      teamNameLower: tn.toLowerCase(),
      members: [m1, m2, m3, m4].filter(Boolean),
      phone: ph,
      passwordHash,
      createdAt
    };
    state.teams.push(team);
    persist();
    return sanitizeTeam(team);
  }

  function login({ teamName, password }) {
    const tn = normalizeTeamName(teamName);
    const pw = (password ?? "").toString();
    const team = findTeamByName(tn);
    if (!team) throw new Error("Invalid team name or password.");
    const ok = bcrypt.compareSync(pw, team.passwordHash);
    if (!ok) throw new Error("Invalid team name or password.");
    const token = nanoid(24);
    sessions.set(token, team.teamId);
    return { token, team: sanitizeTeam(team) };
  }

  function getTeamByToken(token) {
    const t = (token ?? "").toString().trim();
    if (!t) return null;
    const teamId = sessions.get(t);
    if (!teamId) return null;
    const team = state.teams.find((x) => x.teamId === teamId) ?? null;
    return team ? sanitizeTeam(team) : null;
  }

  function sanitizeTeam(team) {
    return {
      teamId: team.teamId,
      teamName: team.teamName,
      members: team.members,
      phone: team.phone,
      createdAt: team.createdAt
    };
  }

  function registrationsCsv() {
    const header = ["teamId", "teamName", "members", "phone", "createdAt"].join(",");
    const rows = state.teams.map((t) => {
      return [t.teamId, t.teamName, t.members.join(" | "), t.phone, t.createdAt].map(csvEscape).join(",");
    });
    return [header, ...rows].join("\n");
  }

  return {
    registerTeam,
    login,
    getTeamByToken,
    registrationsCsv
  };
}

function csvEscape(v) {
  const s = String(v ?? "");
  if (/[",\n]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
}

