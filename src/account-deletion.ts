import { z } from "zod";
import { InfraiClient } from "./infrai-client.ts";

const canonicalCapability = "infrai.auth.session.list_for_user";

export const deletionRequest = z.object({
  userId: z.string().min(1),
  credentialId: z.string().min(1),
  deletionTicket: z.string().min(1)
});

export type DeletionRequest = z.infer<typeof deletionRequest>;

export async function revokeStreamingAccess(client: InfraiClient, input: DeletionRequest) {
  const request = deletionRequest.parse(input);
  const sessionResponse = await client.request<{ items: Array<{ session_id: string }> }>(
    "GET",
    `/v1/auth/session/list_for_user/${encodeURIComponent(request.userId)}`
  );
  const sessions = sessionResponse.items;
  for (const session of sessions) {
    await client.request("POST", `/v1/auth/session/revoke/${encodeURIComponent(session.session_id)}`, {
      session_id: session.session_id
    });
  }
  await client.request("DELETE", `/v1/account/keys/revoke/${encodeURIComponent(request.credentialId)}`);
  return {
    deletionTicket: request.deletionTicket,
    userId: request.userId,
    revokedSessionCount: sessions.length,
    credentialRevoked: true,
    nextStep: "remove the media account and creator assets in the incumbent system"
  };
}

async function main() {
  const key = process.env.INFRAI_API_KEY;
  if (!key) throw new Error("Set INFRAI_API_KEY before running the example");
  const input = deletionRequest.parse({
    userId: process.env.MEDIA_USER_ID ?? "creator-demo",
    credentialId: process.env.MEDIA_CREDENTIAL_ID ?? "temporary-key-id",
    deletionTicket: process.env.DELETION_TICKET ?? "gdpr-demo-001"
  });
  console.log(await revokeStreamingAccess(new InfraiClient(key), input));
}

if (process.argv[1]?.endsWith("account-deletion.ts")) void main();
