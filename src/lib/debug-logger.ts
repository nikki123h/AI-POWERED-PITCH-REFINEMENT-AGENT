export function debugLog(message: string, data?: any) {
    const timestamp = new Date().toISOString();
    const formattedData = data ? (typeof data === 'string' ? data : JSON.stringify(data, null, 2)) : '';
    const logEntry = `${timestamp} - ${message} ${formattedData}\n`;

    // Always log to console
    console.log(`[DEBUG] ${message}`, data || '');

    // Only try to write to file if we are in a Node.js environment
    // Use dynamic require/import logic that won't crash Edge
    if (typeof process !== 'undefined' && process.versions && process.versions.node) {
        try {
            // Use dynamic import/require to avoid bundling issues in Edge
            // eslint-disable-next-line @typescript-eslint/no-require-imports
            const fs = require('fs');
            // eslint-disable-next-line @typescript-eslint/no-require-imports
            const path = require('path');
            const logFile = path.join(process.cwd(), 'debug-server.log');
            fs.appendFileSync(logFile, logEntry);
        } catch (err) {
            // Silently fail if fs is not available
        }
    }
}
