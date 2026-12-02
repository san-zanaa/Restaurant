import { betterAuth } from "better-auth";
import { mongodbAdapter } from "@better-auth/mongo-adapter";
import { mongoClient } from "@/lib/mongodb";

const db = mongoClient.db("restaurant");

/**
 * Every credential a social provider needs, as the environment variable that
 * carries it. Only the *names* live here; the values are read once, on the
 * server, by `readCredentials` and are never returned to the browser.
 */
const SOCIAL_PROVIDER_ENV = {
  google: ["GOOGLE_CLIENT_ID", "GOOGLE_CLIENT_SECRET"],
  apple: ["APPLE_CLIENT_ID", "APPLE_CLIENT_SECRET"],
} as const;

export type SocialProviderId = keyof typeof SOCIAL_PROVIDER_ENV;

/** Reads a provider's credentials, or `null` when any of them is missing. */
function readCredentials(provider: SocialProviderId): { clientId: string; clientSecret: string } | null {
  const [clientId, clientSecret] = SOCIAL_PROVIDER_ENV[provider].map(
    (name) => process.env[name]?.trim() || "",
  );
  return clientId && clientSecret ? { clientId, clientSecret } : null;
}

const GOOGLE_CREDENTIALS = readCredentials("google");
const APPLE_CREDENTIALS = readCredentials("apple");

/**
 * Which social buttons the app can offer right now. Booleans only, so this is
 * safe to hand to a client component — it cannot leak a credential.
 */
export const enabledSocialProviders: Record<SocialProviderId, boolean> = {
  google: GOOGLE_CREDENTIALS !== null,
  apple: APPLE_CREDENTIALS !== null,
};

export const auth = betterAuth({
  baseURL: process.env.BETTER_AUTH_URL,
  secret: process.env.BETTER_AUTH_SECRET,
  session: {
    cookieCache: {
      enabled: true,
      strategy: "jwt",
      maxAge: 60,
    },
  },
  emailAndPassword: {
    enabled: true,
  },
  // A provider is registered only when every credential it needs is present,
  // so a missing variable disables it instead of breaking the sign-in page or
  // letting a flow start and fail at the callback. Users are sent back to
  // /signin, where the existing role verification picks their dashboard.
  socialProviders: {
    ...(GOOGLE_CREDENTIALS ? { google: GOOGLE_CREDENTIALS } : {}),
    ...(APPLE_CREDENTIALS ? { apple: APPLE_CREDENTIALS } : {}),
  },
  user: {
    additionalFields: {
      role: {
        type: "string",
        required: false,
        defaultValue: "customer",
        input: false,
      },
    },
  },
  databaseHooks: {
    session: {
      create: {
        after: async (session) => {
          const lastLoginAt = new Date().toISOString();
          await db.collection("staff").updateOne(
            { userId: session.userId, status: "active" },
            { $set: { lastLoginAt } },
          );
        },
      },
    },
  },
  database: mongodbAdapter(db, {
    client: mongoClient,
  }),
});
