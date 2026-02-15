import fs from 'fs';

try {
    const results = fs.readFileSync('quota-results.txt', 'utf16le');
    const lines = results.split('\n');

    const summary = {
        success: [],
        quota: [],
        restricted: [],
        notFound: [],
        error: []
    };

    for (let line of lines) {
        line = line.trim();
        if (!line) continue;

        if (line.includes('SUCCESS')) {
            const name = line.match(/ (gemini-[a-z0-9.-]+):/)?.[1] || line;
            summary.success.push(name);
        } else if (line.includes('QUOTA')) {
            const name = line.match(/ (gemini-[a-z0-9.-]+):/)?.[1] || line;
            const limit = line.match(/Limit: (\d+)/)?.[1] || "unknown";
            if (limit === "0") {
                summary.restricted.push(name);
            } else {
                summary.quota.push(`${name} (Limit: ${limit})`);
            }
        } else if (line.includes('404 NOT FOUND')) {
            const name = line.match(/ (gemini-[a-z0-9.-]+):/)?.[1] || line;
            summary.notFound.push(name);
        } else if (line.includes('ERROR')) {
            summary.error.push(line);
        }
    }

    console.log("--- SCAN SUMMARY ---");
    console.log("\nWORKING MODELS:", summary.success.length);
    summary.success.forEach(s => console.log(`- ${s}`));

    console.log("\nQUOTA HIT (LIMIT > 0):", summary.quota.length);
    summary.quota.forEach(q => console.log(`- ${q}`));

    console.log("\nRESTRICTED (LIMIT 0):", summary.restricted.length);
    summary.restricted.forEach(r => console.log(`- ${r}`));

    console.log("\nNOT FOUND (404):", summary.notFound.length);
    summary.notFound.forEach(n => console.log(`- ${n}`));
} catch (e) {
    console.error("Analysis failed:", e.message);
}
