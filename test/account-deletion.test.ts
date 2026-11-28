import { deletionRequest } from "../src/account-deletion.ts";

const valid = { userId: "u-42", credentialId: "key-7", deletionTicket: "ticket-9" };
if (deletionRequest.parse(valid).userId !== "u-42") throw new Error("valid deletion request changed");
let rejected = false;
try {
  deletionRequest.parse({ userId: "", credentialId: "key-7", deletionTicket: "ticket-9" });
} catch {
  rejected = true;
}
if (!rejected) throw new Error("empty userId must be rejected");
console.log("deletion request validation passed");
