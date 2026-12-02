import { getStore } from "@netlify/blobs";

const store = getStore({
  name: "davetier-admin",
  consistency: "strong",
});

export async function getAdminPasswordHash() {
  const savedHash = await store.get("password-hash");

  return savedHash || process.env.ADMIN_PASSWORD_HASH || null;
}

export async function saveAdminPasswordHash(hash) {
  await store.set("password-hash", hash);
}
