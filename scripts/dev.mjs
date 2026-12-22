import { spawn } from "node:child_process";
const children = ["dev:api", "dev:web"].map((script) =>
  spawn("npm", ["run", script], { stdio: "inherit", shell: false }),
);
for (const signal of ["SIGINT", "SIGTERM"])
  process.on(signal, () => {
    children.forEach((c) => c.kill(signal));
    process.exit();
  });
children.forEach((c) =>
  c.on("exit", (code) => {
    if (code) {
      children.forEach((p) => p.kill());
      process.exit(code);
    }
  }),
);
