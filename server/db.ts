import * as schema from "@shared/schema";

if (!process.env.DATABASE_URL) {
  throw new Error(
    "DATABASE_URL must be set. Did you forget to provision a database?",
  );
}

// Use Neon driver for Replit/serverless, regular postgres driver for local
const isReplit = process.env.REPLIT || process.env.REPL_ID;
const isNeonUrl = process.env.DATABASE_URL.includes('neon');

let db: any;

if (isReplit || isNeonUrl) {
  // Use Neon driver for Replit or Neon databases
  const { Pool, neonConfig } = await import('@neondatabase/serverless');
  const { drizzle } = await import('drizzle-orm/neon-serverless');
  const ws = await import('ws');
  
  neonConfig.webSocketConstructor = ws.default;
  const pool = new Pool({ connectionString: process.env.DATABASE_URL });
  db = drizzle({ client: pool, schema });
} else {
  // Use regular postgres driver for local development
  const postgres = (await import('postgres')).default;
  const { drizzle } = await import('drizzle-orm/postgres-js');
  
  const sql = postgres(process.env.DATABASE_URL);
  db = drizzle(sql, { schema });
}

export { db };