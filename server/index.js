import express from "express";
import http from "http";
import cors from "cors";
import { Server } from "socket.io";
import QRCode from "qrcode";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { createGame } from "./game.js";
import { createAuthStore } from "./authStore.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT ?? 5174);
const CLIENT_DEV_ORIGIN = process.env.CLIENT_ORIGIN ?? "http://localhost:5173";

const app = express();
// For an in-person event on shared Wi‑Fi, allowing any origin keeps setup simple.
// If you want to lock it down later, set CLIENT_ORIGIN and switch back to an allowlist.
app.use(cors({ origin: true, credentials: true }));
app.use(express.json());

const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: true, credentials: true }
});

const questionsPath = path.join(__dirname, "questions.json");
const questions = JSON.parse(fs.readFileSync(questionsPath, "utf-8"));
const game = createGame({ questions });
const auth = createAuthStore({ dataFilePath: path.join(__dirname, "data", "teams.json") });

app.get("/api/health", (_req, res) => res.json({ ok: true }));

app.get("/api/join-qr", async (req, res) => {
  const baseUrl =
    req.query.baseUrl?.toString() ||
    guessPublicBaseUrl(req) ||
    CLIENT_DEV_ORIGIN;
  const url = new URL("/answer", baseUrl);
  url.searchParams.set("room", game.state.roomCode);
  if (req.query.questionId?.toString()) {
    url.searchParams.set("qid", req.query.questionId.toString());
  }
  const pngDataUrl = await QRCode.toDataURL(url.toString(), { margin: 1, scale: 8 });
  res.json({ roomCode: game.state.roomCode, joinUrl: url.toString(), qrDataUrl: pngDataUrl });
});

// Organizer-only auth is client-side (admin/accolade123). Teams registration is separate.

app.post("/api/team/register", (req, res) => {
  try {
    const team = auth.registerTeam({
      teamName: req.body?.teamName,
      member1: req.body?.member1,
      member2: req.body?.member2,
      member3: req.body?.member3,
      member4: req.body?.member4,
      phone: req.body?.phone,
      password: req.body?.password
    });
    res.json({ ok: true, teamName: team.teamName, createdAt: team.createdAt });
  } catch (e) {
    res.status(400).json({ message: e?.message ?? "Registration failed." });
  }
});

app.post("/api/team/login", (req, res) => {
  try {
    const login = auth.login({ teamName: req.body?.teamName, password: req.body?.password });
    res.json({ ok: true, token: login.token, team: login.team });
  } catch (e) {
    res.status(400).json({ message: e?.message ?? "Login failed." });
  }
});

app.get("/api/registrations.csv", (_req, res) => {
  res.setHeader("content-type", "text/csv; charset=utf-8");
  res.setHeader("content-disposition", "attachment; filename=\"kbc_registrations.csv\"");
  res.send(auth.registrationsCsv());
});

// Serve the built client (single public website deployment).
// Build output lives at ../client/build (configured in Vite).
const clientBuildDir = path.join(__dirname, "..", "client", "build");
if (fs.existsSync(clientBuildDir)) {
  app.use(express.static(clientBuildDir));
  // SPA fallback (avoid breaking refresh on /host, /join, /play)
  app.get("*", (req, res, next) => {
    if (req.path.startsWith("/api/")) return next();
    res.sendFile(path.join(clientBuildDir, "index.html"));
  });
} else {
  // Dev / fallback static
  app.use(express.static(path.join(__dirname, "public")));
}

io.on("connection", (socket) => {
  socket.emit("state", { ...game.publicState(), question: game.currentQuestionSafe() });

  socket.on("host:resetLobby", ({ newRoom } = {}) => {
    game.resetLobby(Boolean(newRoom));
    broadcastState();
    io.emit("poll:state", game.publicPoll());
  });

  socket.on("host:startNextQuestion", () => {
    const q = game.startNextQuestion();
    broadcastState();
    io.emit("question", { question: q, startedAtMs: game.state.questionStartedAtMs });
    io.emit("poll:state", game.publicPoll());
  });

  socket.on("host:reveal", () => {
    const reveal = game.revealAnswer();
    broadcastState();
    io.emit("reveal", { questionId: game.state.currentQuestionId, ...reveal });
  });

  // Teams do NOT login; they answer via QR by entering team name.
  socket.on("team:joinAndAnswer", ({ roomCode, teamName, answer, questionId }) => {
    if (roomCode && roomCode !== game.state.roomCode) {
      socket.emit("errorMessage", { message: "Wrong room code." });
      return;
    }
    try {
      game.joinTeam({ socketId: socket.id, teamName });
      const result = game.submitAnswer({ socketId: socket.id, answer, questionId });
      socket.emit("team:answerResult", result);
      io.emit("answers:count", {
        questionId: game.state.currentQuestionId,
        totalAnswered: game.state.answersByQuestionId.get(game.state.currentQuestionId)?.size ?? 0
      });
      broadcastState();
    } catch (e) {
      socket.emit("errorMessage", { message: e?.message ?? "Could not submit." });
    }
  });

  socket.on("team:reconnect", ({ teamId, roomCode }) => {
    if (roomCode && roomCode !== game.state.roomCode) {
      socket.emit("errorMessage", { message: "Wrong room code." });
      return;
    }
    try {
      const joined = game.setReconnected(socket.id, teamId);
      socket.emit("team:joined", { ...joined, roomCode: game.state.roomCode });
      broadcastState();
    } catch (e) {
      socket.emit("errorMessage", { message: e?.message ?? "Could not reconnect." });
    }
  });

  socket.on("lifeline:5050", () => {
    try {
      game.lifeline5050();
      broadcastState();
    } catch (e) {
      socket.emit("errorMessage", { message: e?.message ?? "Could not apply 50-50." });
    }
  });

  socket.on("poll:get", () => io.emit("poll:state", game.publicPoll()));
  socket.on("poll:open", () => io.emit("poll:state", game.pollOpen()));
  socket.on("poll:close", () => io.emit("poll:state", game.pollClose()));
  socket.on("poll:reset", () => io.emit("poll:state", game.pollReset()));
  socket.on("poll:vote", ({ option }) => {
    try {
      io.emit("poll:state", game.pollVote(option));
    } catch (e) {
      socket.emit("errorMessage", { message: e?.message ?? "Could not vote." });
    }
  });

  socket.on("score:set", ({ teamId, score }) => {
    try {
      game.setScore(teamId, score);
      broadcastState();
    } catch (e) {
      socket.emit("errorMessage", { message: e?.message ?? "Could not set score." });
    }
  });

  socket.on("disconnect", () => {
    game.setDisconnected(socket.id);
    broadcastState();
  });
});

function broadcastState() {
  io.emit("state", { ...game.publicState(), question: game.currentQuestionSafe() });
}

server.listen(PORT, () => {
  // eslint-disable-next-line no-console
  console.log(`Server running on http://localhost:${PORT}`);
});

function guessPublicBaseUrl(req) {
  const host = req.headers["x-forwarded-host"] || req.headers.host;
  if (!host) return null;
  const proto = req.headers["x-forwarded-proto"] || "http";
  return `${proto}://${host}`;
}

