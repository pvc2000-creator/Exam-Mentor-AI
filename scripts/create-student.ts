/**
 * Creates a student account (for a closed or invite-only trial). The password is prompted for or read
 * from STUDENT_PASSWORD and never printed.
 *   npm run student:create
 *   STUDENT_EMAIL=... STUDENT_NAME="Priya" STUDENT_LANGUAGE=HI npm run student:create
 */
import readline from "node:readline";
import { prisma } from "../src/lib/server/db";
import { hashPassword } from "../src/lib/server/auth";

function ask(q: string, hidden = false): Promise<string> {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: true });
  if (hidden) {
    const out = rl as unknown as { _writeToOutput: (s: string) => void; output: NodeJS.WriteStream };
    out._writeToOutput = (s: string) => { if (s.includes(q)) out.output.write(s); };
  }
  return new Promise((res) => rl.question(q, (a) => { rl.close(); if (hidden) process.stdout.write("\n"); res(a.trim()); }));
}

async function main() {
  const email = (process.env.STUDENT_EMAIL || (await ask("Student email (used to sign in): "))).toLowerCase();
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) throw new Error("Enter a valid email.");
  const name = process.env.STUDENT_NAME || (await ask("Student name or nickname: "));
  if (name.length < 2) throw new Error("Enter a name.");
  const lang = (process.env.STUDENT_LANGUAGE || (await ask("Question language, EN or HI [EN]: ")) || "EN").toUpperCase();
  if (lang !== "EN" && lang !== "HI") throw new Error("Language must be EN or HI.");
  const password = process.env.STUDENT_PASSWORD || (await ask("Password (min 10 chars, letters and numbers): ", true));
  if (password.length < 10 || !/[A-Za-z]/.test(password) || !/\d/.test(password)) throw new Error("Password must be at least 10 characters and include letters and numbers.");
  if (await prisma.user.findUnique({ where: { email } })) throw new Error("An account with this email already exists.");
  const u = await prisma.user.create({ data: { email, name, role: "STUDENT", preferredLanguage: lang, passwordHash: await hashPassword(password) } });
  await prisma.auditLog.create({ data: { userId: u.id, action: "STUDENT_CREATED", target: u.id, detail: { by: "cli" } } });
  console.log(`Student account created for ${email}.`);
}

main()
  .catch((e) => { console.error(e instanceof Error ? e.message : e); process.exitCode = 1; })
  .finally(() => prisma.$disconnect());
