import { createTRPCProxyClient, httpBatchLink, loggerLink } from "@trpc/client";
import superjson from "superjson";
import type { AppRouter } from "@quadritech/command-center";

const getBaseUrl = () => {
  if (typeof window !== "undefined") return "";
  if (process.env.VERCEL_URL) return `https://${process.env.VERCEL_URL}`;
  return `http://localhost:${process.env.PORT || 3000}`;
};

const getApiUrl = () => {
  const base = process.env.NEXT_PUBLIC_API_URL || getBaseUrl();
  return `${base}/trpc`;
};

export const trpcClient = createTRPCProxyClient<AppRouter>({
  transformer: superjson,
  links: [
    loggerLink({
      enabled: (opts) =>
        process.env.NODE_ENV === "development" ||
        (opts.direction === "down" && opts.result instanceof Error),
    }),
    httpBatchLink({
      url: getApiUrl(),
      headers: async () => {
        const token = typeof window !== "undefined"
          ? localStorage.getItem("auth_token")
          : null;
        return {
          authorization: token ? `Bearer ${token}` : "",
        };
      },
      transformer: superjson,
    }),
  ],
});
