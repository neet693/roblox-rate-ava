import { scryptSync, timingSafeEqual, randomBytes } from "node:crypto";

import { jsonResponse } from "./lib/auth.js";
import { saveAdminPasswordHash } from "./lib/password-store.js";

const ALLOWED_ORIGIN = "https://dg-avatarrank.netlify.app";

function verifyRecoveryKey(key) {
  const expected = process.env.ADMIN_RECOVERY_KEY;

  if (!expected || typeof key !== "string" || key.length > 256) {
    return false;
  }

  const a = Buffer.from(key);
  const b = Buffer.from(expected);

  return a.length === b.length && timingSafeEqual(a, b);
}

export default async (request) => {
  if (request.method !== "POST") {
    return jsonResponse({ error: "Method not allowed" }, 405, {
      Allow: "POST",
    });
  }

  // Batasi request dari origin website resmi
  if (request.headers.get("origin") !== ALLOWED_ORIGIN) {
    return jsonResponse({ error: "Origin tidak diizinkan" }, 403);
  }

  try {
    const contentType = request.headers.get("content-type") || "";

    if (!contentType.includes("application/json")) {
      return jsonResponse({ error: "Invalid content type" }, 415);
    }

    const rawBody = await request.text();

    if (rawBody.length > 4096) {
      return jsonResponse({ error: "Request too large" }, 413);
    }

    const body = JSON.parse(rawBody);

    const { recoveryKey, password, confirmPassword } = body;

    if (!verifyRecoveryKey(recoveryKey)) {
      return jsonResponse({ error: "Recovery Key salah" }, 401);
    }

    if (
      typeof password !== "string" ||
      password.length < 12 ||
      password.length > 128
    ) {
      return jsonResponse({ error: "Password harus 12–128 karakter" }, 400);
    }

    if (password !== confirmPassword) {
      return jsonResponse({ error: "Konfirmasi password tidak cocok" }, 400);
    }

    const salt = randomBytes(16).toString("hex");

    const hash = scryptSync(password, salt, 64).toString("hex");

    await saveAdminPasswordHash(`${salt}:${hash}`);

    return jsonResponse({
      success: true,
      message: "Password admin berhasil diubah",
    });
  } catch (error) {
    console.error("Admin reset error:", error);

    return jsonResponse({ error: "Terjadi kesalahan server" }, 500);
  }
};
