import { json, parseBody, cleanString, isValidCode, loadList, saveList, publicWish, ensureBlobsContext } from "./_lib.mjs";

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

  const name = cleanString(body.name, 30);
  if (name === null) {
    return json(400, { error: "name must be 1 to 30 characters" });
  }

  if (typeof body.wishId !== "string" || body.wishId.length === 0) {
    return json(400, { error: "wishId is required" });
  }

  const list = await loadList(body.listId);
  if (!list) {
    return json(404, { error: "list not found" });
  }

  const wish = list.wishes.find((w) => w.id === body.wishId);
  if (!wish) {
    return json(404, { error: "wish not found" });
  }

  if (!wish.claimedBy) {
    return json(400, { error: "wish is not claimed" });
  }

  if (wish.claimedBy !== name) {
    return json(400, { error: "only the person who claimed this wish can unclaim it" });
  }

  wish.claimedBy = null;
  await saveList(list);

  return json(200, publicWish(wish));
};
