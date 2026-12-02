// One-off: generates signed demo session cookies for local smoke tests.
// Prints "userId<TAB>cookie" lines; the secret itself is never printed.
const fs = require("fs");
const crypto = require("crypto");

const env = fs.readFileSync(".env.local", "utf8");
const match = env.match(/^DEMO_SESSION_SECRET=(.*)$/m);
const secret = (match ? match[1] : "ejustice-demo-secret").trim();
if (!secret) throw new Error("DEMO_SESSION_SECRET missing");

const sign = (value) =>
  crypto.createHmac("sha256", secret).update(value).digest("hex").slice(0, 32);
const token = (id) => `${Buffer.from(id).toString("base64url")}.${sign(id)}`;

for (const id of process.argv.slice(2)) {
  console.log(`${id}\t${token(id)}`);
}
