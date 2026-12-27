import {createHmac,timingSafeEqual} from "node:crypto";
export type Role="creator"|"supervisor";
export function pilotEnabled(){return Boolean(process.env.DATABASE_URL&&process.env.SESSION_SECRET&&process.env.SESSION_SECRET.length>=32&&process.env.CREATOR_ACCESS_KEY&&process.env.CREATOR_ACCESS_KEY.length>=24&&process.env.SUPERVISOR_ACCESS_KEY&&process.env.SUPERVISOR_ACCESS_KEY.length>=24&&process.env.CREATOR_ACCESS_KEY!==process.env.SUPERVISOR_ACCESS_KEY)}
export function eq(a:string,b:string){const x=Buffer.from(a),y=Buffer.from(b);return x.length===y.length&&timingSafeEqual(x,y)}
function sign(s:string){return createHmac("sha256",process.env.SESSION_SECRET||"").update(s).digest("base64url")}
export function createSession(role:Role){const s=role+"."+String(Date.now()+8*3600000);return s+"."+sign(s)}
export function readSession(token:string|undefined):Role|null{if(!pilotEnabled()||!token)return null;const [r,expires,h,...rest]=token.split(".");if(rest.length||!h||!["creator","supervisor"].includes(r)||!Number.isFinite(Number(expires))||Number(expires)<Date.now()||!eq(h,sign(r+"."+expires)))return null;return r as Role}
