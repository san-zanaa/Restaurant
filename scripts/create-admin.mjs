#!/usr/bin/env node
/**
 * Provisions (or promotes) an admin account for RestaurantOS.
 *
 *   npm run create-admin -- <email> [password] [name]
 *
 * - Existing user  -> role is set to "admin" (sessions are left alone).
 * - New user       -> account is created through better-auth's own sign-up
 *                     endpoint, then promoted to "admin".
 *
 * The script is self-contained on purpose: it rebuilds the same minimal
 * better-auth instance as lib/auth.ts so it can run outside of Next.js.
 * Reads MONGODB_URL / BETTER_AUTH_SECRET / BETTER_AUTH_URL from .env or the
 * environment (see the --env-file flag in package.json).
 */
import { MongoClient } from "mongodb";
import { betterAuth } from "better-auth";
import { mongodbAdapter } from "@better-auth/mongo-adapter";

const [email, password, nameArg] = process.argv.slice(2);

if (!email || !email.includes("@")) {
  console.error("Usage: npm run create-admin -- <email> [password] [name]");
  process.exit(1);
}
if (password && password.length < 8) {
  console.error("Password must be at least 8 characters.");
  process.exit(1);
}

const uri = process.env.MONGODB_URL || "mongodb://localhost:27017";
const client = new MongoClient(uri);

try {
  await client.connect();
  const db = client.db("restaurant");

  const auth = betterAuth({
    baseURL: process.env.BETTER_AUTH_URL,
    secret: process.env.BETTER_AUTH_SECRET,
    emailAndPassword: { enabled: true },
    user: {
      additionalFields: {
        role: { type: "string", required: false, defaultValue: "customer", input: false },
      },
    },
    database: mongodbAdapter(db, { client }),
  });

  const normalizedEmail = email.trim().toLowerCase();
  const existing = await db.collection("user").findOne({ email: normalizedEmail });

  if (existing) {
    if (existing.role === "admin") {
      console.log(`Already an admin: ${normalizedEmail}`);
    } else {
      await db.collection("user").updateOne({ _id: existing._id }, { $set: { role: "admin", updatedAt: new Date().toISOString() } });
      console.log(`Promoted ${normalizedEmail} (was "${existing.role ?? "customer"}") to admin.`);
    }
    console.log("Sign in at /admin/signin");
  } else {
    const temporaryPassword = password || generatePassword();
    try {
      await auth.api.signUpEmail({
        body: {
          email: normalizedEmail,
          password: temporaryPassword,
          name: (nameArg || normalizedEmail.split("@")[0]).trim(),
        },
        headers: new Headers(),
      });
    } catch (error) {
      console.error(`Could not create the account: ${error instanceof Error ? error.message : String(error)}`);
      process.exit(1);
    }
    await db.collection("user").updateOne({ email: normalizedEmail }, { $set: { role: "admin" } });
    console.log(`Created admin account ${normalizedEmail}`);
    if (!password) console.log(`Generated password: ${temporaryPassword}  (change it after the first sign-in)`);
    console.log("Sign in at /admin/signin");
  }
} catch (error) {
  console.error(`create-admin failed: ${error instanceof Error ? error.message : String(error)}`);
  process.exit(1);
} finally {
  await client.close();
}

function generatePassword() {
  // Human-friendly alphabet (no look-alike characters), 14 characters.
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$";
  let output = "";
  const bytes = new Uint8Array(14);
  globalThis.crypto.getRandomValues(bytes);
  for (const byte of bytes) output += alphabet[byte % alphabet.length];
  return output;
}
