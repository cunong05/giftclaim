import { json, parseBody, cleanString, isValidCode, loadList, saveList, newWishId, publicWish, ensureBlobsContext } from "./_lib.mjs";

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

  if (!isValidCode(body.listId)) {
    return json(400, { error: "a valid 6 character list code is required" });
  }

  const title = cleanString(body.title, 100);
  if (title === null) {
    return json(400, { error: "title must be 1 to 100 characters" });
  }

  let url = null;
  if (body.url !== undefined && body.url !== null && body.url !== "") {
    if (typeof body.url !== "string") {
      return json(400, { error: "url must be a string" });
    }
    const trimmed = body.url.trim();
    if (!trimmed.startsWith("http://") && !trimmed.startsWith("https://")) {
      return json(400, { error: "url must start with http:// or https://" });
    }
    if (trimmed.length > 500) {
      return json(400, { error: "url is too long" });
    }
    url = trimmed;
  }

  let price = null;
  if (body.price !== undefined && body.price !== null && body.price !== "") {
    const parsed = Number(body.price);
    if (!Number.isFinite(parsed) || parsed < 0 || parsed > 100000) {
      return json(400, { error: "price must be a number from 0 to 100000" });
    }
    price = parsed;
  }

  let forWhom = null;
  if (body.forWhom !== undefined && body.forWhom !== null && body.forWhom !== "") {
    forWhom = cleanString(body.forWhom, 40);
    if (forWhom === null) {
      return json(400, { error: "forWhom must be 1 to 40 characters" });
    }
  }

  const list = await loadList(body.listId);
  if (!list) {
    return json(404, { error: "list not found" });
  }

  const wish = {
    id: newWishId(),
    title,
    url,
    price,
    forWhom,
    claimedBy: null,
    createdAt: new Date().toISOString(),
  };
  list.wishes.push(wish);
  await saveList(list);

  return json(201, publicWish(wish));
};
