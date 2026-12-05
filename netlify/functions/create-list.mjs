import { json, parseBody, cleanString, newListId, saveList, ensureBlobsContext } from "./_lib.mjs";

export const handler = async (event) => {
  ensureBlobsContext(event);
  if (event.httpMethod === "OPTIONS") {
    return { statusCode: 204, headers: { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "Content-Type", "Access-Control-Allow-Methods": "GET, POST, OPTIONS" }, body: "" };
  }
  if (event.httpMethod !== "POST") {
    return json(405, { error: "method not allowed" });
  }

  const body = parseBody(event);
  if (body === null) {
    return json(400, { error: "invalid JSON body" });
  }

  const name = cleanString(body.name, 60);
  if (name === null) {
    return json(400, { error: "name must be 1 to 60 characters" });
  }

  const id = newListId();
  const list = { id, name, wishes: [], createdAt: new Date().toISOString() };
  await saveList(list);

  const proto = event.headers?.["x-forwarded-proto"] || "https";
  const host = event.headers?.host || "";
  const shareUrl = host ? `${proto}://${host}/?list=${id}` : `/?list=${id}`;

  return json(201, { id, name, shareUrl });
};
