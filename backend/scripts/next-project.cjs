const path = require("node:path");
const { spawn } = require("node:child_process");
const { loadEnvConfig } = require("@next/env");

const projectRoot = path.resolve(__dirname, "../..");
const frontendRoot = path.join(projectRoot, "frontend");
const command = process.argv[2];
const allowedCommands = new Set(["dev", "build", "start"]);

if (!allowedCommands.has(command)) {
  console.error("Usage: node backend/scripts/next-project.cjs <dev|build|start>");
  process.exit(2);
}

// The environment files stay at the repository root while Next.js runs from frontend/.
loadEnvConfig(projectRoot);

const nextCli = require.resolve("next/dist/bin/next");
const child = spawn(process.execPath, [nextCli, command, frontendRoot], {
  cwd: frontendRoot,
  env: process.env,
  stdio: "inherit",
});

child.on("error", (error) => {
  console.error("Next.js gagal dijalankan:", error.message);
  process.exitCode = 1;
});

child.on("exit", (code, signal) => {
  if (signal) {
    process.kill(process.pid, signal);
    return;
  }
  process.exitCode = code ?? 1;
});
