import express, { type Express, type ErrorRequestHandler } from "express";
import cors from "cors";
import pinoHttp from "pino-http";
import router from "./routes";
import { logger } from "./lib/logger";

const app: Express = express();

app.use(
  pinoHttp({
    logger,
    serializers: {
      req(req) {
        return {
          id: req.id,
          method: req.method,
          url: req.url?.split("?")[0],
        };
      },
      res(res) {
        return { statusCode: res.statusCode };
      },
    },
  }),
);
app.use(cors());
app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true }));

app.use("/api", router);

const errorHandler: ErrorRequestHandler = (err, req, res, _next) => {
  // Zod validation errors
  if (err && typeof err === "object" && "issues" in err) {
    res.status(400).json({
      message: "Validation failed",
      issues: (err as { issues: unknown }).issues,
    });
    return;
  }
  req.log?.error({ err }, "Unhandled error");
  res.status(500).json({ message: err?.message ?? "Internal server error" });
};
app.use(errorHandler);

export default app;
