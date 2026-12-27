export type Claim = {type:"master"|"publishing"; owner:string; share:number; registered:boolean; evidence:boolean};
export type Verification = {status:"PARTIAL_CLEARANCE"|"NOT_CLEARED"|"READY_FOR_REVIEW"; issues:string[]; masterTotal:number; publishingTotal:number};
export function verifyClaims(claims:Claim[]):Verification {
  const issues:string[]=[];
  const total=(type:Claim["type"])=>Math.round(claims.filter(c=>c.type===type).reduce((s,c)=>s+Math.round(c.share*10000),0))/10000;
  const masterTotal=total("master"), publishingTotal=total("publishing");
  if(claims.some(c=>!Number.isFinite(c.share)||c.share<=0||c.share>100||!c.owner.trim())) issues.push("Invalid ownership claim.");
  if(masterTotal!==100) issues.push(`Master ownership totals ${masterTotal}%; expected 100%.`);
  if(publishingTotal!==100) issues.push(`Publishing ownership totals ${publishingTotal}%; expected 100%.`);
  if(claims.some(c=>!c.registered)) issues.push("Registration has not been reported for every claim.");
  if(claims.some(c=>!c.evidence)) issues.push("Supporting evidence has not been reported for every claim.");
  for(const type of ["master","publishing"] as const){
    const names=claims.filter(c=>c.type===type).map(c=>c.owner.trim().toLowerCase());
    if(new Set(names).size!==names.length) issues.push(`Duplicate ${type} claimant; reconcile before review.`);
  }
  return {status:masterTotal>100||publishingTotal>100||issues.some(x=>x.startsWith("Invalid")||x.startsWith("Duplicate"))?"NOT_CLEARED":issues.length?"PARTIAL_CLEARANCE":"READY_FOR_REVIEW",issues,masterTotal,publishingTotal};
}
