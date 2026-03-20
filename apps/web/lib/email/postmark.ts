import "server-only";

import { ServerClient } from "postmark";

export function getPostmarkClient() {
  const token = process.env.POSTMARK_SERVER_TOKEN;
  if (!token) {
    throw new Error("Missing POSTMARK_SERVER_TOKEN");
  }
  return new ServerClient(token);
}

export function getPostmarkFromEmail() {
  const from = process.env.POSTMARK_FROM_EMAIL;
  if (!from) {
    throw new Error("Missing POSTMARK_FROM_EMAIL");
  }
  return from;
}

