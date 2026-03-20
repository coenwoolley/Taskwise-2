export type MeetingParticipant = {
    name: string;
    email?: string;
};
export type ActionItemPriority = "low" | "medium" | "high";
export type ExtractedActionItem = {
    /** A stable id inside a single extraction run (not a DB id). */
    localId: string;
    title: string;
    description?: string;
    assignee: {
        name?: string;
        email?: string;
    };
    dueDateISO?: string;
    priority?: ActionItemPriority;
    /** Text evidence from transcript that supports the assignment/commitment. */
    evidence: string;
};
export type MeetingExtractionResult = {
    meetingTitle?: string;
    items: ExtractedActionItem[];
    notes?: string;
};
export type AgentIngestRequest = {
    /** Plain text transcript (can include speaker labels). */
    transcript: string;
    /** Best-effort participant list as seen by extension. */
    participants?: MeetingParticipant[];
    /** Optional: the host/meeting owner email if known. */
    hostEmail?: string;
    /** Optional metadata. */
    meetingUrl?: string;
    meetingPlatform?: "zoom" | "google_meet" | "other";
};
export type AgentIngestResponse = {
    /** Items extracted from transcript. */
    extracted: MeetingExtractionResult;
    /** Items created in Taskwise (if auto-sync enabled). */
    createdTodoIds?: string[];
};
