import {verifyClaims, type Claim, type Verification} from "./oneTruthLogic.ts";
export const destinations = [
 {id:"ascap",name:"ASCAP",short:"AS",category:"Composition · Performance",kind:"work",description:"Prepare composition and writer/publisher information.",fields:["title","writers","ipi","publisher"]},
 {id:"mlc",name:"The MLC",short:"MLC",category:"Composition · Mechanical",kind:"work",description:"Prepare work ownership and recording links for eligible rights holders.",fields:["title","writers","publisher","isrc"]},
 {id:"soundexchange",name:"SoundExchange",short:"SX",category:"Recording · Performance",kind:"recording",description:"Prepare recording and performer/rights-owner repertoire data.",fields:["title","artist","isrc","label"]},
 {id:"pandora",name:"Pandora AMP",short:"P",category:"Artist profile · Claim",kind:"artist",description:"Prepare an artist profile claim; not a royalty registration.",fields:["artistName","artistUrl"]},
 {id:"hfa",name:"Harry Fox Agency",short:"HFA",category:"Composition · Mechanical",kind:"work",description:"Prepare publishing metadata for eligible accounts.",fields:["title","writers","publisher"]},
 {id:"musicreports",name:"Music Reports",short:"MR",category:"Rights administration",kind:"work",description:"Prepare composition and ownership information for review.",fields:["title","writers","publisher","isrc"]},
 {id:"luminate",name:"Luminate",short:"LU",category:"Recording · Release data",kind:"release",description:"Prepare recording and release identifiers; not a royalty registration.",fields:["title","artist","isrc","upc","releaseDate"]}
] as const;
export type Destination = typeof destinations[number]["id"];
export type Profile={artistName:string;legalName:string;email:string;ipi:string;publisher:string;label:string;artistUrl:string};
export type Track={id:string;title:string;artist:string;isrc:string;iswc:string;upc:string;releaseDate:string;genre:string;mood:string;tempo:string;writers:string;claims:Claim[];verification:Verification|null;shared:boolean;cart:boolean};
export type RegistrationStatus="SIMULATED"|"PREPARED"|"SUBMITTED"|"EXTERNALLY_CONFIRMED";
export type Registration={id:string;destination:Destination;assetId:string;assetTitle:string;status:RegistrationStatus;createdAt:string;payload:Record<string,string>;missing:string[];reference?:string;provenance:"simulation"|"local_preparation"|"user_report"|"authorized_connector"};
export type Event={id:string;at:string;action:string;detail:string};
export type Workspace={profile:Profile;tracks:Track[];registrations:Registration[];events:Event[]};
export const emptyProfile:Profile={artistName:"",legalName:"",email:"",ipi:"",publisher:"",label:"",artistUrl:""};
export const emptyWorkspace=():Workspace=>({profile:{...emptyProfile},tracks:[],registrations:[],events:[]});
export const emptyTrack=():Omit<Track,"id"|"claims"|"verification"|"shared"|"cart">=>({title:"",artist:"",isrc:"",iswc:"",upc:"",releaseDate:"",genre:"",mood:"",tempo:"",writers:""});
const newId=()=>crypto.randomUUID();
const str=(v:unknown,max=300)=>typeof v==="string"?v.trim().slice(0,max):"";
function log(s:Workspace,action:string,detail:string){s.events.unshift({id:newId(),at:new Date().toISOString(),action,detail});s.events=s.events.slice(0,1000)}
export type Command =
 | {type:"profile";profile:Profile}
 | {type:"track";track:ReturnType<typeof emptyTrack>;id?:string}
 | {type:"import";csv:string}
 | {type:"claim";id:string;claim:Claim}
 | {type:"removeClaim";id:string;index:number}
 | {type:"verify";id:string}
 | {type:"cart";id:string;value:boolean}
 | {type:"share";id:string;value:boolean}
 | {type:"prepare";id:string;destinations:Destination[];simulate:boolean}
 | {type:"report";registrationId:string;reference:string};
export function preparePackage(profile:Profile, track:Track|undefined, id:Destination) {
 const d=destinations.find(x=>x.id===id); if(!d) throw Error("Unknown destination.");
 const values:Record<string,string>={...profile,...(track ? {title:track.title,artist:track.artist,isrc:track.isrc,iswc:track.iswc,upc:track.upc,releaseDate:track.releaseDate,writers:track.writers} : {})};
 const payload:Record<string,string>={};
 for(const field of d.fields) payload[field]=values[field]||"";
 // Local preparation checks only; no assertion of recipient acceptance or eligibility.
 const missing=Object.keys(payload).filter(k=>!payload[k]);
 if(track&&d.kind!=="artist"){payload.iswc=track.iswc;payload.isrc=track.isrc;payload.upc=track.upc;payload.releaseDate=track.releaseDate;payload.claims=JSON.stringify(track.claims.map(c=>({type:c.type,owner:c.owner,share:c.share,registrationSelfReported:c.registered,evidenceSelfReported:c.evidence}))); }
 return {payload,missing,assetId:d.kind==="artist"?"ARTIST":track?.id||"",assetTitle:d.kind==="artist"?profile.artistName:track?.title||""};
}
export function parseCatalogCSV(csv:string):ReturnType<typeof emptyTrack>[] {
 if(typeof csv!=="string"||csv.length>50000)throw Error("CSV must be under 50 KB.");
 const rows:string[][]=[];let row:string[]=[],field="",quoted=false,closed=false;
 for(let i=0;i<csv.length;i++){const ch=csv[i];if(quoted){if(ch==='"'&&csv[i+1]==='"'){field+='"';i++}else if(ch==='"'){quoted=false;closed=true}else field+=ch;continue}
 if(closed&&ch!==","&&ch!=="\n"&&ch!=="\r")throw Error("Unexpected character after quoted CSV field.");
 if(ch==='"'&&!field&&!closed){quoted=true;continue}
 if(ch==='"')throw Error("Invalid quote in CSV field.");
 if(ch===","){row.push(field);field="";closed=false;continue}
 if(ch==="\n"||ch==="\r"){if(ch==="\r"&&csv[i+1]==="\n")i++;row.push(field);if(row.some(x=>x.trim()))rows.push(row);row=[];field="";closed=false;continue}
 field+=ch;
 }
 if(quoted)throw Error("Unclosed quoted CSV field.");row.push(field);if(row.some(x=>x.trim()))rows.push(row);
 const headers=(rows.shift()||[]).map(x=>x.trim().replace(/^\uFEFF/,"").toLowerCase());
 if(!headers.includes("title")||!headers.includes("artist")||new Set(headers).size!==headers.length)throw Error("CSV needs unique title and artist headers.");
 if(!rows.length||rows.length>200)throw Error("Import 1–200 tracks per batch.");
 return rows.map((values,i)=>{if(values.length!==headers.length)throw Error("Row "+(i+2)+" has the wrong number of fields.");const t=emptyTrack();for(const k of Object.keys(t) as (keyof typeof t)[]){const idx=headers.indexOf(k.toLowerCase());if(idx>=0)t[k]=values[idx]}return t});
}
export function applyCommand(current:Workspace,c:Command):Workspace{
 const s=structuredClone(current);
 const track=(id:string)=>{const t=s.tracks.find(x=>x.id===id);if(!t)throw Error("Track not found.");return t};
 const invalidate=(t:Track)=>{t.verification=null;t.cart=false;t.shared=false};
 switch(c.type){
 case "profile": { const p={...emptyProfile}; for(const k of Object.keys(p) as (keyof Profile)[])p[k]=str(c.profile?.[k]); s.profile=p; for(const t of s.tracks)invalidate(t);log(s,"Profile updated","Master identity saved; track review reset.");break; }
 case "track": { const data=emptyTrack(); for(const k of Object.keys(data) as (keyof typeof data)[])data[k]=str(c.track?.[k]);if(!data.title||!data.artist)throw Error("Title and artist are required."); if(data.isrc&&!/^[A-Z]{2}[A-Z0-9]{3}[0-9]{7}$/i.test(data.isrc.replaceAll("-","")))throw Error("ISRC must contain 12 valid characters."); data.isrc=data.isrc.replaceAll("-","").toUpperCase();if(data.isrc&&s.tracks.some(t=>t.isrc===data.isrc&&t.id!==c.id))throw Error("This ISRC already exists in your catalog.");if(c.id){const t=track(c.id);Object.assign(t,data);invalidate(t)}else{s.tracks.unshift({...data,id:newId(),claims:[],verification:null,cart:false,shared:false})} log(s,"Catalog updated",data.title);break; }
 case "import": {let result=s; for(const item of parseCatalogCSV(c.csv)) result=applyCommand(result,{type:"track",track:item}); return result;}
 case "claim": {const t=track(c.id),x=c.claim; if(!x||!["master","publishing"].includes(x.type)||!str(x.owner)||typeof x.share!=="number"||!Number.isFinite(x.share)||x.share<=0||x.share>100||typeof x.registered!=="boolean"||typeof x.evidence!=="boolean")throw Error("Enter a valid owner and share (0–100].");const claim:Claim={type:x.type,owner:str(x.owner),share:Math.round(x.share*10000)/10000,registered:x.registered,evidence:x.evidence};t.claims.push(claim);invalidate(t);log(s,"Claim added",t.title);break; }
 case "removeClaim": {const t=track(c.id);if(!Number.isInteger(c.index)||c.index<0||c.index>=t.claims.length)throw Error("Claim not found.");t.claims.splice(c.index,1);invalidate(t);log(s,"Claim removed",t.title);break;}
 case "verify": {const t=track(c.id);t.verification=verifyClaims(t.claims);if(t.verification.status!=="READY_FOR_REVIEW"){t.cart=false;t.shared=false}log(s,"OTL readiness check",t.title+" · "+t.verification.status);break;}
 case "cart": {const t=track(c.id);if(c.value&&t.verification?.status!=="READY_FOR_REVIEW")throw Error("Pass the preliminary readiness check first.");t.cart=c.value===true;log(s,"Review cart updated",t.title);break;}
 case "share": {const t=track(c.id);if(c.value&&t.verification?.status!=="READY_FOR_REVIEW")throw Error("Only review-ready tracks may be shared.");t.shared=c.value===true;log(s,"Supervisor access updated",t.title);break;}
 case "prepare": {if(!Array.isArray(c.destinations)||!c.destinations.length||c.destinations.length>7)throw Error("Select registration destinations.");const t=c.id?track(c.id):undefined;for(const id of new Set(c.destinations)){const p=preparePackage(s.profile,t,id);if(!p.assetId)throw Error("Select a track for recording or composition preparation.");s.registrations.unshift({id:newId(),destination:id,assetId:p.assetId,assetTitle:p.assetTitle,status:c.simulate?"SIMULATED":"PREPARED",createdAt:new Date().toISOString(),payload:p.payload,missing:p.missing,provenance:c.simulate?"simulation":"local_preparation"});log(s,c.simulate?"Simulation created":"Draft prepared",id+" · "+p.assetTitle)}break;}
 case "report":{const r=s.registrations.find(x=>x.id===c.registrationId);if(!r||r.status!=="PREPARED"||r.missing.length)throw Error("Only complete prepared packages can be marked as manually submitted.");const ref=str(c.reference);if(!ref)throw Error("Enter an actual external submission receipt/reference.");r.status="SUBMITTED";r.reference=ref;r.provenance="user_report";log(s,"User-reported submission",r.destination+" · "+ref);break;}
 default: throw Error("Unsupported command.");
 }
 if(s.tracks.length>2000||s.registrations.length>5000||s.tracks.some(t=>t.claims.length>100))throw Error("Pilot storage limit reached.");
 return s;
}
export function supervisorView(s:Workspace){return {...emptyWorkspace(),tracks:s.tracks.filter(t=>t.shared&&t.verification?.status==="READY_FOR_REVIEW").map(t=>({...t,claims:[],cart:false}))}}
