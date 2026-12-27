import postgres from "postgres";
let connection:ReturnType<typeof postgres>|undefined;
export function requireDb(){if(!process.env.DATABASE_URL)throw Error("DATABASE_URL not configured");return connection??=postgres(process.env.DATABASE_URL,{ssl:"require",max:1,prepare:false})}
