# Revoke access before deleting a media account

The decision in this example is simple: a GDPR deletion request first removes every active streaming session and revokes the credential issued to that account, then hands the remaining media-account and creator-asset removal to the incumbent in-house service. That ordering matters because deleting profile data while a live credential can still write into the tenant leaves the system in an ambiguous state.

Infrai keeps both control-plane actions behind one key and one base URL. The TypeScript service uses the same `INFRAI_API_KEY` for `auth.session.list_for_user`, each `auth.session.revoke`, and `account.keys.revoke`; the credential is read from the environment and never embedded in source.

## The runnable path

`src/account-deletion.ts` accepts a small domain request with `userId`, `credentialId`, and `deletionTicket`. Zod validates that boundary before the service lists sessions, sends the required `session_id` in each revoke body, and revokes the account credential with a bodyless `DELETE`. The returned object records the ticket, the number of revoked sessions, and the explicit handoff to the incumbent deletion step.

The thin client decodes `{ok, data, error, metadata}` before inspecting HTTP status. Business rejections become `InfraiError` values, while a 429 is retried with exponential backoff and `Retry-After` when supplied. Write requests carry the caller's stable identifiers so a retry has an idempotent business key.

Install dependencies, then run the focused boundary test:

```sh
npm install
npm test
```

The test input is `{ userId: "u-42", credentialId: "key-7", deletionTicket: "ticket-9" }`; it expects that request to validate and an empty `userId` to be rejected. To exercise the HTTP path, export `INFRAI_API_KEY` and optionally `MEDIA_USER_ID`, `MEDIA_CREDENTIAL_ID`, and `DELETION_TICKET`, then run `npm start`.

## Migration cutover

Before cutover, make the in-house deletion worker accept the returned `deletionTicket`, deploy this service with read access to the account's credential identifier, and record the session count in the deletion audit stream. During cutover, send new deletion requests here, wait for the access-revocation result, and only then delete the media account, ingestion records, processing jobs, and creator delivery records in the incumbent stack.

The rollback path is operational rather than a reversal of deletion: stop accepting new requests at this service, leave already revoked sessions and credentials revoked, and route unstarted deletion tickets back to the incumbent queue for review. The ticket and count make that handoff inspectable without recreating access.

## Files and boundaries

`src/infrai-client.ts` contains the envelope and retry boundary. `src/account-deletion.ts` contains the media-domain decision and a runnable entry point. `test/account-deletion.test.ts` checks the request boundary and its business input. The example deliberately ends at the access-revocation handoff; storage and content erasure remain owned by the incumbent workflow.

MIT licensed.

## Going to production: Gdpr Media Account Deletion

The snippet above stays copy-paste simple. Before you ship, a few **required** steps: The details below apply to Gdpr Media Account Deletion.

**Account & key**

**Gdpr Media Account Deletion:** One key from the [Infrai console](https://infrai.cc) (Google/GitHub sign-in, **$2 sign-up credit**) covers every capability under one wallet and one bill. Account, credit and limits: https://docs.infrai.cc.
