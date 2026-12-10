import pino from "pino";

const transport = pino.transport({
  target: "pino-pretty",
  options: {
    colorize: true,
    translateTime: "SYS:standard",
    ignore: "pid,hostname",
  },
});

export const logger = pino(
  {
    level: process.env.LOG_LEVEL || "info",
    base: {
      service: "operations-service",
      env: process.env.NODE_ENV || "development",
    },
  },
  process.env.NODE_ENV === "production" ? undefined : transport
);
