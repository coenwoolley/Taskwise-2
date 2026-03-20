let running = false;
let meetingId = null;
let baseUrl = null;
let agentKey = null;

const sent = new Set();

function nowISO() {
  return new Date().toISOString();
}

async function appendLine(line) {
  if (!meetingId || !baseUrl || !agentKey) return;
  try {
    await fetch(`${baseUrl}/api/meetings/${meetingId}/transcript`, {
      method: "POST",
      headers: { "content-type": "application/json", "x-agent-key": agentKey },
      body: JSON.stringify({ append: line }),
    });
  } catch {
    // ignore network errors in v1
  }
}

function findCaptionNodes() {
  // Google Meet DOM changes frequently; this is a best-effort selector set.
  // We search for elements that look like speaker blocks with captions.
  const candidates = Array.from(document.querySelectorAll("[data-self-name], [data-sender-name], [aria-live]"));
  return candidates;
}

function scrapeCaptions() {
  // Strategy: collect any newly-seen text blocks that look like "Speaker\ncaption"
  const nodes = findCaptionNodes();

  for (const node of nodes) {
    const text = (node.textContent || "").trim();
    if (!text) continue;

    // Heuristic: must contain at least one newline or be "Speaker: caption"
    if (!text.includes("\n") && !text.includes(":")) continue;

    // Normalize to "Speaker: caption"
    const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    if (lines.length < 2) continue;
    const speaker = lines[0];
    const caption = lines.slice(1).join(" ");
    const normalized = `${speaker}: ${caption}`.replace(/\s+/g, " ").trim();

    if (normalized.length < 6) continue;
    if (sent.has(normalized)) continue;
    sent.add(normalized);

    appendLine(normalized);
  }
}

let interval = null;

chrome.runtime.onMessage.addListener((msg) => {
  if (msg?.type === "TASKWISE_START") {
    running = true;
    meetingId = msg.meetingId;
    baseUrl = msg.baseUrl;
    agentKey = msg.agentKey;

    sent.clear();
    appendLine(`Taskwise: captions capture started at ${nowISO()}`);

    if (interval) clearInterval(interval);
    interval = setInterval(() => {
      if (!running) return;
      scrapeCaptions();
    }, 1500);
  }

  if (msg?.type === "TASKWISE_STOP") {
    running = false;
    appendLine(`Taskwise: captions capture stopped at ${nowISO()}`);
    if (interval) clearInterval(interval);
    interval = null;
  }
});

