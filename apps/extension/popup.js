const $ = (id) => /** @type {HTMLElement} */ (document.getElementById(id));

function parseParticipants(text) {
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  const out = [];
  for (const line of lines) {
    // Preferred format: Name:email
    const colonIdx = line.indexOf(":");
    if (colonIdx !== -1) {
      const name = line.slice(0, colonIdx).trim();
      const email = line.slice(colonIdx + 1).trim();
      if (name && email.includes("@")) {
        out.push({ name, email: email.toLowerCase() });
        continue;
      }
    }

    // Backwards-compatible: Name <email@x.com>
    const m = line.match(/^(?<name>.+?)\s*<(?<email>[^>]+)>$/);
    if (!m?.groups) continue;
    out.push({ name: m.groups.name.trim(), email: m.groups.email.trim().toLowerCase() });
  }
  return out;
}

async function getActiveTab() {
  const [tab] = await chrome.tabs.query({ active: true, lastFocusedWindow: true });
  return tab;
}

async function sendToTab(tabId, message) {
  return chrome.tabs.sendMessage(tabId, message);
}

function setStatus(msg, isError = false) {
  const msgEl = $("msg");
  const errEl = $("err");
  if (isError) {
    errEl.style.display = "block";
    errEl.textContent = msg;
  } else {
    errEl.style.display = "none";
    errEl.textContent = "";
    msgEl.textContent = msg;
  }
}

async function createMeeting({ baseUrl, agentKey, hostEmail, platform, participants, meetingUrl }) {
  const res = await fetch(`${baseUrl}/api/meetings`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-agent-key": agentKey,
    },
    body: JSON.stringify({
      hostEmail,
      platform,
      meetingUrl,
      consentedAtISO: new Date().toISOString(),
      startedAtISO: new Date().toISOString(),
      participants,
      title: null,
    }),
  });
  const json = await res.json();
  if (!res.ok) throw new Error(json.error || "Failed to create meeting");
  return json.id;
}

async function appendTranscript({ baseUrl, agentKey, meetingId, append, endedAtISO }) {
  const res = await fetch(`${baseUrl}/api/meetings/${meetingId}/transcript`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-agent-key": agentKey,
    },
    body: JSON.stringify({ append, endedAtISO }),
  });
  const json = await res.json();
  if (!res.ok) throw new Error(json.error || "Failed to append transcript");
  return json;
}

async function start() {
  const hostEmail = /** @type {HTMLInputElement} */ ($("hostEmail")).value.trim().toLowerCase();
  const participantsRaw = /** @type {HTMLTextAreaElement} */ ($("participants")).value;
  const platform = /** @type {HTMLSelectElement} */ ($("platform")).value;
  const baseUrl = /** @type {HTMLInputElement} */ ($("baseUrl")).value.trim().replace(/\/$/, "");
  const agentKey = /** @type {HTMLInputElement} */ ($("agentKey")).value.trim();

  if (!hostEmail.includes("@")) throw new Error("Enter a valid host email.");
  const participants = parseParticipants(participantsRaw);
  if (participants.length === 0) throw new Error("Add at least one participant in the format: Name:email.");
  if (!agentKey) throw new Error("Dev agent key is required.");

  const tab = await getActiveTab();
  if (!tab?.id) throw new Error("No active tab found.");

  const meetingUrl = tab.url || null;
  const meetingId = await createMeeting({ baseUrl, agentKey, hostEmail, platform, participants, meetingUrl });

  await chrome.storage.local.set({
    taskwise_activeMeeting: {
      meetingId,
      baseUrl,
      agentKey,
      hostEmail,
      startedAtISO: new Date().toISOString(),
    },
  });

  setStatus(`Started. Meeting ID: ${meetingId}`);
  $("startBtn").setAttribute("disabled", "true");
  $("stopBtn").removeAttribute("disabled");

  // Tell the content script to begin capturing captions (Google Meet only, v1).
  await sendToTab(tab.id, { type: "TASKWISE_START", meetingId, baseUrl, agentKey });
}

async function stop() {
  const tab = await getActiveTab();
  if (tab?.id) {
    try {
      await sendToTab(tab.id, { type: "TASKWISE_STOP" });
    } catch {}
  }

  const stored = await chrome.storage.local.get("taskwise_activeMeeting");
  const active = stored.taskwise_activeMeeting;
  if (active?.meetingId) {
    try {
      await appendTranscript({
        baseUrl: active.baseUrl,
        agentKey: active.agentKey,
        meetingId: active.meetingId,
        append: null,
        endedAtISO: new Date().toISOString(),
      });
    } catch {}
  }

  await chrome.storage.local.remove("taskwise_activeMeeting");

  setStatus("Submitted. Opening Taskwise meeting review…");
  $("stopBtn").setAttribute("disabled", "true");
  $("startBtn").removeAttribute("disabled");

  // Open the meeting review page for this meeting so the boss can immediately
  // see and approve the extracted to-dos.
  if (active?.meetingId && active.baseUrl) {
    const baseUrl = active.baseUrl.replace(/\/$/, "");
    chrome.tabs.create({
      url: `${baseUrl}/dashboard/meetings/${active.meetingId}`,
    });
  }
}

document.addEventListener("DOMContentLoaded", async () => {
  // Restore saved form values and active meeting state
  try {
    const stored = await chrome.storage.local.get([
      "taskwise_form",
      "taskwise_activeMeeting",
    ]);
    const form = stored.taskwise_form || {};
    if (form.hostEmail) /** @type {HTMLInputElement} */ ($("hostEmail")).value = form.hostEmail;
    if (form.participants) /** @type {HTMLTextAreaElement} */ ($("participants")).value = form.participants;
    if (form.platform) /** @type {HTMLSelectElement} */ ($("platform")).value = form.platform;
    if (form.baseUrl) /** @type {HTMLInputElement} */ ($("baseUrl")).value = form.baseUrl;
    if (form.agentKey) /** @type {HTMLInputElement} */ ($("agentKey")).value = form.agentKey;

    const active = stored.taskwise_activeMeeting;
    if (active?.meetingId) {
      $("startBtn").setAttribute("disabled", "true");
      $("stopBtn").removeAttribute("disabled");
      setStatus(`Running. Meeting ID: ${active.meetingId}`);
    }
  } catch (e) {
    console.warn("Taskwise: failed to restore form state", e);
  }

  // Persist form values on change so the side panel doesn't lose them
  const saveForm = async () => {
    const hostEmail = /** @type {HTMLInputElement} */ ($("hostEmail")).value;
    const participants = /** @type {HTMLTextAreaElement} */ ($("participants")).value;
    const platform = /** @type {HTMLSelectElement} */ ($("platform")).value;
    const baseUrl = /** @type {HTMLInputElement} */ ($("baseUrl")).value;
    const agentKey = /** @type {HTMLInputElement} */ ($("agentKey")).value;
    await chrome.storage.local.set({
      taskwise_form: { hostEmail, participants, platform, baseUrl, agentKey },
    });
  };

  ["hostEmail", "participants", "platform", "baseUrl", "agentKey"].forEach((id) => {
    const el = $(id);
    if (!el) return;
    el.addEventListener("input", saveForm);
    el.addEventListener("change", saveForm);
  });

  $("startBtn").addEventListener("click", async () => {
    try {
      setStatus("Starting…");
      await start();
    } catch (e) {
      setStatus(e instanceof Error ? e.message : "Failed to start", true);
    }
  });

  $("stopBtn").addEventListener("click", async () => {
    try {
      setStatus("Stopping…");
      await stop();
    } catch (e) {
      setStatus(e instanceof Error ? e.message : "Failed to stop", true);
    }
  });
});

