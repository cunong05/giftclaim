import { json, isValidCode, loadList, publicWish, ensureBlobsContext } from "./_lib.mjs";

export const handler = async (event) => {
  ensureBlobsContext(event);
  if (event.httpMethod === "OPTIONS") {
    return { statusCode: 204, headers: { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "Content-Type", "Access-Control-Allow-Methods": "GET, POST, OPTIONS" }, body: "" };
  }
  if (event.httpMethod !== "GET") {
    return json(405, { error: "method not allowed" });
  }

  const id = event.queryStringParameters?.id;
  if (!isValidCode(id)) {
    return json(400, { error: "a valid 6 character list code is required" });
  }

  const list = await loadList(id);
  if (!list) {
    return json(404, { error: "list not found" });
  }

  const open = list.wishes.filter((w) => !w.claimedBy);
  if (open.length === 0) {
    return json(404, { error: "no unclaimed wishes" });
  }

  const picked = open[Math.floor(Math.random() * open.length)];
  return json(200, publicWish(picked));
};
