// These are integration contracts only. No vendor endpoints, tokens or network calls exist in V0.4.
import type {Destination,Registration} from "./registry.ts";
export interface Authorization {destination:Destination; accountId:string; consentReference:string; expiresAt:string}
export interface SubmissionReceipt {externalReference:string; submittedAt:string}
export interface ExternalConfirmation {externalReference:string; confirmedAt:string; evidenceReference:string}
export interface AuthorizedSubmissionAdapter {
  destination:Destination;
  submit(record:Registration, authorization:Authorization, idempotencyKey:string):Promise<SubmissionReceipt>;
  confirm(receipt:SubmissionReceipt, authorization:Authorization):Promise<ExternalConfirmation|null>;
}
export function disabledAdapter(destination:Destination):AuthorizedSubmissionAdapter {
 return {destination,async submit(){throw Error("External submission disabled: approved connector not configured.")},async confirm(){throw Error("External confirmation disabled: approved connector not configured.")}};
}
