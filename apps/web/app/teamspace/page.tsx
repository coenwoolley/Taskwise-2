import { getSession } from "@/lib/auth";
import { TeamSpaceClient } from "./TeamSpaceClient";

export default async function TeamSpacePage() {
  const session = await getSession();
  const isBoss = session?.role === "boss";
  return <TeamSpaceClient isBoss={isBoss} />;
}

