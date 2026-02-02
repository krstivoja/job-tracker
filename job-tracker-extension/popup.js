// CONFIG is loaded from config.js

function formatDate() {
  const d = new Date();
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${yyyy}/${mm}/${dd}`;
}

async function getActiveTab() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  return tab;
}

async function postRow(payload) {
  const res = await fetch(CONFIG.SHEETS_WEBAPP_URL, {
    method: "POST",
    headers: { "Content-Type": "text/plain" },
    body: JSON.stringify({ ...payload, key: CONFIG.API_KEY })
  });
  const data = await res.json().catch(() => ({}));
  if (!data.ok) throw new Error(data.error || "Failed");
  return data;
}

async function syncNow() {
  // Ask background worker to sync
  await chrome.runtime.sendMessage({ type: "SYNC_NOW" });
}

(async function init() {
  const tab = await getActiveTab();
  const url = tab?.url || "";

  document.getElementById("meta").textContent = `URL: ${url}`;

  document.getElementById("save").addEventListener("click", async () => {
    const statusEl = document.getElementById("status");
    statusEl.className = "row";
    statusEl.textContent = "Saving…";

    const payload = {
      date: formatDate(),
      company: document.getElementById("company").value.trim(),
      role: document.getElementById("role").value.trim(),
      url,
      notes: document.getElementById("notes").value.trim(),
      status: document.getElementById("statusSel").value
    };

    if (!payload.company || !payload.role) {
      statusEl.className = "row err";
      statusEl.textContent = "Please fill Company and Role.";
      return;
    }

    try {
      await postRow(payload);
      // Tell background to update cache with this new entry
      await chrome.runtime.sendMessage({ type: "CACHE_ADD", payload });
      statusEl.className = "row ok";
      statusEl.textContent = "Saved ✅";
    } catch (e) {
      statusEl.className = "row err";
      statusEl.textContent = `Error: ${e.message}`;
    }
  });

  document.getElementById("sync").addEventListener("click", async () => {
    const statusEl = document.getElementById("status");
    statusEl.className = "row";
    statusEl.textContent = "Syncing…";
    try {
      await syncNow();
      statusEl.className = "row ok";
      statusEl.textContent = "Synced ✅";
    } catch (e) {
      statusEl.className = "row err";
      statusEl.textContent = `Sync error: ${e.message}`;
    }
  });
})();
