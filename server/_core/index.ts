import { registerPayhipRoutes, runPayhipJobs } from "../payhip";
import { sendDueSessionReminders } from "../sessionReminders";
import "dotenv/config";
import express from "express";
import { createServer } from "http";
import net from "net";
import { createExpressMiddleware } from "@trpc/server/adapters/express";
import { registerAuthRoutes } from "./authRoutes";
import path from "path";
import { appRouter } from "../routers";
import { registerRoutes } from "../routes";
import { registerEvergreenRoutes } from "../evergreen";
import { createContext } from "./context";
import { serveStatic, setupVite } from "./vite";
import { syncApprovedReplayOnce } from "../replaySync";

function isPortAvailable(port: number): Promise<boolean> {
  return new Promise(resolve => {
    const server = net.createServer();
    server.listen(port, () => {
      server.close(() => resolve(true));
    });
    server.on("error", () => resolve(false));
  });
}

async function findAvailablePort(startPort: number = 3000): Promise<number> {
  for (let port = startPort; port < startPort + 20; port++) {
    if (await isPortAvailable(port)) {
      return port;
    }
  }
  throw new Error(`No available port found starting from ${startPort}`);
}

async function startServer() {
  const app = express();
  const server = createServer(app);
  // Configure body parser with larger size limit for file uploads
  app.use(express.json({ limit: "50mb" }));
  app.use(express.urlencoded({ limit: "50mb", extended: true }));
  // Serve the sample chapter, checklist, logo and cover locally (replaces Manus
  // storage). Files live in <repo>/public/downloads and are referenced by
  // shared/event.ts as /downloads/<file>.
  // Resolve from the repo root (Render runs `npm start` from there). Robust
  // regardless of where esbuild places the bundle.
  const downloadsDir = path.resolve(process.cwd(), "public/downloads");
  app.use("/downloads", express.static(downloadsDir, { maxAge: "1h" }));

  registerAuthRoutes(app);
  // Counted downloads and the scheduled sequence dispatch. Must be mounted
  // before the Vite/static fallthrough, which would otherwise swallow them.
  registerRoutes(app);
  registerEvergreenRoutes(app);
  registerPayhipRoutes(app);
  // tRPC API
  app.use(
    "/api/trpc",
    createExpressMiddleware({
      router: appRouter,
      createContext,
    })
  );
  // development mode uses Vite, production mode uses static files
  if (process.env.NODE_ENV === "development") {
    await setupVite(app, server);
  } else {
    serveStatic(app);
  }

  const preferredPort = parseInt(process.env.PORT || "3000");
  const port = await findAvailablePort(preferredPort);

  if (port !== preferredPort) {
    console.log(`Port ${preferredPort} is busy, using port ${port} instead`);
  }

  server.listen(port, () => {
    console.log(`Server running on http://localhost:${port}/`);
    // One-time, nonblocking replay sync; never prevents service startup.
    void syncApprovedReplayOnce();
    if (process.env.NODE_ENV === "production") {
      const tick = () => sendDueSessionReminders().catch(error => console.error("[Session reminders]", error.message));
      void tick();
      setInterval(tick, 60_000).unref();
      const payhipTick = () => runPayhipJobs().catch(() => console.error("[Payhip] Worker failed"));
      void payhipTick();
      setInterval(payhipTick, 60_000).unref();
    }
  });
}

startServer().catch(console.error);
