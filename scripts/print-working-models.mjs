import fs from 'fs';

try {
    const results = fs.readFileSync('quota-results.txt', 'utf16le');
    const lines = results.split('\n');

    const working = [];

    for (let line of lines) {
        line = line.trim();
        if (line.includes('SUCCESS')) {
            const name = line.match(/ (gemini-[a-z0-9.-]+):/)?.[1] || line;
            working.push(name);
        }
    }

    console.log(working.join('\n'));
} catch (e) {
    console.error(e.message);
}
