function createToast(text) {
  const existing = document.getElementById("jt-toast");
  if (existing) existing.remove();

  const el = document.createElement("div");
  el.id = "jt-toast";

  const msg = document.createElement("span");
  msg.textContent = text;
  el.appendChild(msg);

  const closeBtn = document.createElement("button");
  closeBtn.id = "jt-toast-close";
  closeBtn.textContent = "×";
  closeBtn.onclick = () => {
    el.classList.remove("show");
    setTimeout(() => el.remove(), 200);
  };
  el.appendChild(closeBtn);

  document.documentElement.appendChild(el);
  setTimeout(() => el.classList.add("show"), 10);
}

(async function run() {
  try {
    const url = location.href;
    const resp = await chrome.runtime.sendMessage({ type: "CHECK_URL", url });
    if (!resp?.ok || !resp.hit) return;

    const hit = resp.hit;
    const dateStr = hit.date ? hit.date.slice(0, 10) : "";
    const msg = `Already applied:\n${hit.company || ""}, ${hit.role || ""}\n${dateStr}`;

    if (resp.settings?.alertMode === "alert") {
      alert(msg);
      return;
    }
    if (resp.settings?.alertMode === "toast") {
      createToast(msg);
      return;
    }
  } catch {}
})();
