const statusEl = document.getElementById("status");
const createPanel = document.getElementById("create-panel");
const listPanel = document.getElementById("list-panel");
const listTitleEl = document.getElementById("list-title");
const shareUrlEl = document.getElementById("share-url");
const wishListEl = document.getElementById("wish-list");
const emptyNoteEl = document.getElementById("empty-note");
const meterFillEl = document.getElementById("meter-fill");
const budgetTextEl = document.getElementById("budget-text");
const surpriseBoxEl = document.getElementById("surprise-box");

let currentListId = null;
let currentList = null;

function showStatus(message, isError) {
  statusEl.textContent = message || "";
  statusEl.classList.toggle("error", Boolean(isError));
}

function api(path, options) {
  return fetch(path, options).then(async (res) => {
    let data = null;
    try {
      data = await res.json();
    } catch {
      data = null;
    }
    if (!res.ok) {
      throw new Error((data && data.error) || ("Request failed: " + res.status));
    }
    return data;
  });
}

function money(value) {
  return "$" + Number(value).toFixed(2);
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function renderBudget() {
  const wishes = currentList.wishes;
  const priced = wishes.filter((w) => w.price !== null && w.price !== undefined);
  const total = priced.reduce((sum, w) => sum + Number(w.price), 0);
  const claimed = priced
    .filter((w) => w.claimedBy)
    .reduce((sum, w) => sum + Number(w.price), 0);
  const pct = total > 0 ? Math.round((claimed / total) * 100) : 0;
  meterFillEl.style.width = pct + "%";
  const claimedCount = wishes.filter((w) => w.claimedBy).length;
  budgetTextEl.textContent =
    "Total of priced wishes: " + money(total) +
    " | Claimed: " + money(claimed) + " (" + pct + "%)" +
    " | " + claimedCount + " of " + wishes.length + " wishes claimed.";
}

function wishCard(wish) {
  const li = document.createElement("li");
  li.className = "wish-card" + (wish.claimedBy ? " claimed" : "");

  const title = document.createElement("h4");
  title.textContent = wish.title;
  li.appendChild(title);

  const meta = [];
  if (wish.forWhom) meta.push("For: " + wish.forWhom);
  if (wish.price !== null && wish.price !== undefined) meta.push("Price: " + money(wish.price));
  if (meta.length) {
    const metaEl = document.createElement("p");
    metaEl.className = "muted";
    metaEl.textContent = meta.join(" | ");
    li.appendChild(metaEl);
  }

  if (wish.url) {
    const link = document.createElement("a");
    link.href = wish.url;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.textContent = "View product";
    li.appendChild(link);
  }

  const claimRow = document.createElement("div");
  claimRow.className = "claim-row";

  if (wish.claimedBy) {
    const badge = document.createElement("span");
    badge.className = "badge";
    badge.textContent = "Claimed by " + wish.claimedBy;
    claimRow.appendChild(badge);

    const unclaimBtn = document.createElement("button");
    unclaimBtn.type = "button";
    unclaimBtn.className = "btn small";
    unclaimBtn.textContent = "Unclaim (as " + wish.claimedBy + ")";
    unclaimBtn.addEventListener("click", () => {
      const name = window.prompt("Enter your name to unclaim this wish:", wish.claimedBy);
      if (name === null) return;
      unclaimWish(wish.id, name);
    });
    claimRow.appendChild(unclaimBtn);
  } else {
    const nameInput = document.createElement("input");
    nameInput.type = "text";
    nameInput.maxLength = 30;
    nameInput.placeholder = "Your name";
    nameInput.setAttribute("aria-label", "Your name");
    claimRow.appendChild(nameInput);

    const claimBtn = document.createElement("button");
    claimBtn.type = "button";
    claimBtn.className = "btn primary small";
    claimBtn.textContent = "Claim this gift";
    claimBtn.addEventListener("click", () => {
      const name = nameInput.value.trim();
      if (!name) {
        showStatus("Please enter your name before claiming.", true);
        nameInput.focus();
        return;
      }
      claimWish(wish.id, name);
    });
    claimRow.appendChild(claimBtn);
  }

  li.appendChild(claimRow);
  return li;
}

function renderList() {
  listTitleEl.textContent = currentList.name;
  shareUrlEl.textContent = window.location.origin + window.location.pathname + "?list=" + currentList.id;
  wishListEl.innerHTML = "";
  emptyNoteEl.classList.toggle("hidden", currentList.wishes.length > 0);
  currentList.wishes.forEach((wish) => {
    wishListEl.appendChild(wishCard(wish));
  });
  renderBudget();
}

function showList(data) {
  currentListId = data.id;
  currentList = data;
  createPanel.classList.add("hidden");
  listPanel.classList.remove("hidden");
  surpriseBoxEl.classList.add("hidden");
  renderList();
  showStatus("");
  const url = new URL(window.location.href);
  url.searchParams.set("list", data.id);
  window.history.replaceState(null, "", url);
}

async function loadList(id) {
  showStatus("Loading wishlist...");
  try {
    const data = await api("/api/get-list?id=" + encodeURIComponent(id));
    showList(data);
  } catch (err) {
    showStatus("Could not load that wishlist: " + err.message, true);
  }
}

async function claimWish(wishId, name) {
  showStatus("Claiming...");
  try {
    const updated = await api("/api/claim", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ listId: currentListId, wishId, name }),
    });
    const index = currentList.wishes.findIndex((w) => w.id === wishId);
    if (index !== -1) currentList.wishes[index] = updated;
    renderList();
    showStatus("Claimed. Thanks, " + name + "!");
  } catch (err) {
    showStatus(err.message, true);
  }
}

async function unclaimWish(wishId, name) {
  showStatus("Unclaiming...");
  try {
    const updated = await api("/api/unclaim", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ listId: currentListId, wishId, name }),
    });
    const index = currentList.wishes.findIndex((w) => w.id === wishId);
    if (index !== -1) currentList.wishes[index] = updated;
    renderList();
    showStatus("Wish is available again.");
  } catch (err) {
    showStatus(err.message, true);
  }
}

document.getElementById("create-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  const name = document.getElementById("list-name").value.trim();
  if (!name) return;
  showStatus("Creating wishlist...");
  try {
    const data = await api("/api/create-list", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name }),
    });
    showList({ id: data.id, name: data.name, wishes: [] });
    showStatus("Wishlist created. Share the link with your family!");
  } catch (err) {
    showStatus(err.message, true);
  }
});

document.getElementById("wish-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  const title = document.getElementById("wish-title").value.trim();
  const url = document.getElementById("wish-url").value.trim();
  const priceRaw = document.getElementById("wish-price").value;
  const forWhom = document.getElementById("wish-for").value.trim();
  if (!title) return;
  showStatus("Adding wish...");
  try {
    const newWish = await api("/api/add-wish", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        listId: currentListId,
        title,
        url: url || undefined,
        price: priceRaw === "" ? undefined : Number(priceRaw),
        forWhom: forWhom || undefined,
      }),
    });
    document.getElementById("wish-form").reset();
    currentList.wishes.push(newWish);
    renderList();
    showStatus("Wish added.");
  } catch (err) {
    showStatus(err.message, true);
  }
});

document.getElementById("surprise-btn").addEventListener("click", async () => {
  showStatus("Picking a surprise...");
  try {
    const wish = await api("/api/pick?id=" + encodeURIComponent(currentListId));
    surpriseBoxEl.classList.remove("hidden");
    surpriseBoxEl.innerHTML =
      "<h3>Surprise pick</h3>" +
      "<p><strong>" + escapeHtml(wish.title) + "</strong></p>" +
      (wish.forWhom ? "<p class='muted'>For: " + escapeHtml(wish.forWhom) + "</p>" : "") +
      (wish.price !== null && wish.price !== undefined ? "<p class='muted'>Price: " + money(wish.price) + "</p>" : "") +
      "<p>Why not buy this one? Claim it below so nobody else picks it too.</p>";
    showStatus("");
  } catch (err) {
    showStatus(err.message, true);
  }
});

document.getElementById("copy-link").addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText(shareUrlEl.textContent);
    showStatus("Link copied.");
  } catch {
    showStatus("Copy the link from the address bar instead.", true);
  }
});

const params = new URLSearchParams(window.location.search);
const initialId = params.get("list");
if (initialId) {
  loadList(initialId);
}
