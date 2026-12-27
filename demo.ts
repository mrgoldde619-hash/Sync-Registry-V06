import {emptyWorkspace,applyCommand,emptyTrack,type Workspace} from "./registry.ts";
export function demoWorkspace():Workspace{
 let s=emptyWorkspace();
 s=applyCommand(s,{type:"profile",profile:{artistName:"Gold De (demo)",legalName:"Demo Artist",email:"artist@example.invalid",ipi:"",publisher:"Independent (demo)",label:"Independent (demo)",artistUrl:""}});
 for(const [title,genre,mood,tempo] of [["Midnight Drive","Hip-hop","Focused","96"],["Open Horizon","Cinematic","Uplifting","112"],["After the Rain","R&B","Reflective","82"],["The Long Way","Soul","Warm","91"]]){
 s=applyCommand(s,{type:"track",track:{...emptyTrack(),title,artist:"Gold De (demo)",genre,mood,tempo,writers:"Demo Artist"}});
 }
 const t=s.tracks[3];for(const type of ["master","publishing"] as const)s=applyCommand(s,{type:"claim",id:t.id,claim:{type,owner:"Demo Artist",share:100,registered:true,evidence:true}});
 s=applyCommand(s,{type:"verify",id:t.id});s=applyCommand(s,{type:"cart",id:t.id,value:true});s=applyCommand(s,{type:"share",id:t.id,value:true});
 return s;
}
