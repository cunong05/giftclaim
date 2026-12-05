import { connectLambda, getStore } from "@netlify/blobs";

export const STORE_NAME = "giftclaim";

// In local `netlify dev` the Functions runtime does not inject the Blobs
// context for Lambda-style handlers, so connect it from the event when the
// dev server provides one. In production the runtime already sets the
// context, and calling connectLambda again with the same event is harmless.
export function ensureBlobsContext(event) {
  if (event && event.blobs) {
    try {
      connectLambda(event);
    } catch {
      // Context may already be set by the runtime; ignore.
    }
  }
}

export const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "Content-Type",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Content-Type": "application/json",
};

export function json(statusCode, body) {
  return {
    statusCode,
    headers: corsHeaders,
    body: JSON.stringify(body),
  };
}

export function parseBody(event) {
  if (!event.body) return {};
  try {
    return JSON.parse(event.body);
  } catch {
    return null;
  }
}

export function store() {
  return getStore({ name: STORE_NAME, consistency: "strong" });
}

export async function loadList(listId) {
  const data = await store().get(`list:${listId}`, { type: "json" });
  return data || null;
}

export async function saveList(list) {
  await store().setJSON(`list:${list.id}`, list);
}

export function newListId() {
  const chars = "abcdefghijklmnopqrstuvwxyz0123456789";
  let id = "";
  for (let i = 0; i < 6; i++) {
    id += chars[Math.floor(Math.random() * chars.length)];
  }
  return id;
}

export function newWishId() {
  const chars = "abcdefghijklmnopqrstuvwxyz0123456789";
  let id = "";
  for (let i = 0; i < 8; i++) {
    id += chars[Math.floor(Math.random() * chars.length)];
  }
  return id;
}

export function isValidCode(value) {
  return typeof value === "string" && /^[a-z0-9]{6}$/.test(value);
}

export function cleanString(value, max) {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  if (trimmed.length === 0 || trimmed.length > max) return null;
  return trimmed;
}

export function publicWish(wish) {
  return {
    id: wish.id,
    title: wish.title,
    url: wish.url || null,
    price: wish.price ?? null,
    forWhom: wish.forWhom || null,
    claimedBy: wish.claimedBy || null,
    createdAt: wish.createdAt,
  };
}

export function publicList(list) {
  return {
    id: list.id,
    name: list.name,
    wishes: list.wishes.map(publicWish),
  };
}
