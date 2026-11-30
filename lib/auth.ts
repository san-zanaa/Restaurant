import { betterAuth } from "better-auth";
import { mongodbAdapter } from "@better-auth/mongo-adapter";
import { mongoClient } from "@/lib/mongodb";

const db = mongoClient.db("restaurant");

export const auth = betterAuth({
  baseURL: process.env.BETTER_AUTH_URL,
  secret: process.env.BETTER_AUTH_SECRET,
  emailAndPassword: {
    enabled: true,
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
