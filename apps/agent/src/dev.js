import { AgentIngestRequest } from "@taskwise/shared";

// Placeholder dev entrypoint.
// We'll replace this with the actual agent service (HTTP + queue/worker) once
// we wire up transcription + extraction + Taskwise sync.

/** @type {AgentIngestRequest} */
const example = {
  transcript:
    "Alex: I'll send the updated deck to Priya by Friday.\nPriya: I'll review and share feedback by Monday.",
  participants: [{ name: "Alex", email: "alex@example.com" }, { name: "Priya", email: "priya@example.com" }],
  hostEmail: "boss@example.com",
  meetingPlatform: "google_meet",
};

console.log("Agent dev stub loaded. Example ingest payload:");
console.log(example);

