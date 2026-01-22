// 🔴 CRITICAL FIX FOR WINDOWS + MONGODB ATLAS
require("dns").setDefaultResultOrder("ipv4first");

const express = require("express");
const dotenv = require("dotenv");
const cors = require("cors");
const mongoose = require("mongoose");
const bodyParser = require("body-parser");
const http = require("http");
const { Server } = require("socket.io");
const yargs = require("yargs");
const { hideBin } = require("yargs/helpers");

const mainRouter = require("./routes/main.router");

const { initRepo } = require("./controllers/init");
const { addRepo } = require("./controllers/add");
const { commitRepo } = require("./controllers/commit");
const { pushRepo } = require("./controllers/push");
const { pullRepo } = require("./controllers/pull");
const { revertRepo } = require("./controllers/revert");

dotenv.config();

/* -------------------- YARGS COMMANDS -------------------- */

yargs(hideBin(process.argv))
  .command("start", "Start server", {}, startServer)
  .command("init", "Initialise repo", {}, initRepo)
  .command("add <file>", "Add file", {}, (argv) => addRepo(argv.file))
  .command("commit <message>", "Commit files", {}, (argv) =>
    commitRepo(argv.message)
  )
  .command("push", "Push commits", {}, pushRepo)
  .command("pull", "Pull commits", {}, pullRepo)
  .command("revert <commitID>", "Revert commit", {}, (argv) =>
    revertRepo(argv.commitID)
  )
  .demandCommand(1)
  .help().argv;

/* -------------------- SERVER -------------------- */

async function startServer() {
  const app = express();
  const PORT = process.env.PORT || 3000;
  const MONGO_URI = process.env.MONGODB_URI;

  if (!MONGO_URI) {
    console.error("❌ MONGODB_URI missing in .env");
    process.exit(1);
  }

  // 🔍 IMPORTANT: confirm what URI Node is actually using
  console.log("🧪 Mongo URI used:", MONGO_URI);

  /* -------- Middlewares -------- */
  app.use(cors({ origin: "*" }));
  app.use(bodyParser.json());
  app.use(express.json());

  /* -------- MongoDB Connection -------- */
  try {
    await mongoose.connect(MONGO_URI);
    console.log("✅ MongoDB connected successfully");
  } catch (err) {
    console.error("❌ MongoDB connection failed:", err);
    process.exit(1);
  }

  /* -------- Routes -------- */
  app.use("/", mainRouter);

  /* -------- HTTP + Socket.IO -------- */
  const server = http.createServer(app);

  const io = new Server(server, {
    cors: {
      origin: "*",
      methods: ["GET", "POST"],
    },
  });

  io.on("connection", (socket) => {
    console.log("🔌 Socket connected:", socket.id);

    socket.on("joinRoom", (userID) => {
      socket.join(userID);
      console.log(`👤 User joined room: ${userID}`);
    });
  });

  /* -------- Server Listen -------- */
  server.listen(PORT, () => {
    console.log(`🚀 Server running on PORT ${PORT}`);
  });
}
