// Launches both Matra API (Bun + Elysia on :4000) and Web (Vite + React 19 on :5173)
const api = Bun.spawn(["bun", "--watch", "apps/api/src/index.ts"], {
  stdout: "inherit",
  stderr: "inherit",
});

const web = Bun.spawn(["bun", "run", "--cwd", "apps/web", "dev"], {
  stdout: "inherit",
  stderr: "inherit",
});

process.on("SIGINT", () => {
  api.kill();
  web.kill();
  process.exit(0);
});

await Promise.all([api.exited, web.exited]);
