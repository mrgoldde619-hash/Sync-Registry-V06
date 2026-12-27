import {NextResponse} from "next/server";
import {cookies} from "next/headers";
import {pilotEnabled,eq,createSession,readSession,type Role} from "../../../lib/auth";
export const dynamic="force-dynamic";
export async function GET(){return NextResponse.json({mode:pilotEnabled()?"pilot":"demo",role:readSession((await cookies()).get("sr04")?.value)},{headers:{"Cache-Control":"no-store"}})}
export async function POST(req:Request){
 if(!pilotEnabled())return NextResponse.json({error:"Pilot not configured."},{status:503});
 if(req.headers.get("origin")!==new URL(req.url).origin)return NextResponse.json({error:"Invalid origin"},{status:403});
 try{const {role,key}=await req.json();if(!["creator","supervisor"].includes(role)||typeof key!=="string"||!eq(key,role==="creator"?process.env.CREATOR_ACCESS_KEY!:process.env.SUPERVISOR_ACCESS_KEY!))return NextResponse.json({error:"Invalid access key."},{status:401});
 const r=NextResponse.json({role});r.cookies.set("sr04",createSession(role as Role),{httpOnly:true,secure:process.env.NODE_ENV==="production",sameSite:"strict",path:"/",maxAge:28800});return r;
 }catch{return NextResponse.json({error:"Invalid request."},{status:400})}
}
export async function DELETE(req:Request){if(req.headers.get("origin")!==new URL(req.url).origin)return NextResponse.json({error:"Invalid origin"},{status:403});const r=NextResponse.json({ok:true});r.cookies.delete("sr04");return r}
