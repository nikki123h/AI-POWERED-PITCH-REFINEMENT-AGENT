import fs from 'fs';

const results = fs.readFileSync('quota-results.txt', 'utf16le');
const lines = results.split('\n');

const success = [];
const quota = [];
const restricted = [];
const notFound = [];

for (const line of lines) {
    if (line.includes('✅')) {
        success.push(line.split('✅ ')[1].split(':')[0].trim());
    } else if (line.includes('⚠️')) {
        const name = line.split('⚠️ ')[1].split(':')[0].trim();
        const limit = line.includes('Limit: ') ? line.split('Limit: ')[1].trim() : "unknown";
        if (limit === "0") {
            restricted.push(name);
        } else {
            quota.push(`${name} (Limit: ${limit})`);
        }
    } else if (line.includes('404 NOT FOUND')) {
        notFound.push(line.split('❌ ')[1].split(':')[0].trim());
    }
}

console.log("--- SCAN SUMMARY ---");
console.log("\nWORKING MODELS (SUCCESS):", success.length);
success.forEach(s => console.log(`- ${s}`));

console.log("\nQUOTA HIT (LIMIT > 0):", quota.length);
quota.forEach(q => console.log(`- ${q}`));

console.log("\nRESTRICTED (LIMIT 0):", restricted.length);
restricted.forEach(r => console.log(`- ${r}`));

console.log("\nNOT FOUND (404):", notFound.length);
notFound.forEach(n => console.log(`- ${n}`));
