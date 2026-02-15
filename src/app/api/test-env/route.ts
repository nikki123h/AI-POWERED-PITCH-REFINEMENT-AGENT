import { NextResponse } from "next/server";
import dns from "dns";
import { promisify } from "util";

const resolve4 = promisify(dns.resolve4);

export async function GET() {
    let connectivity = "Unknown";
    let dnsInfo = "Unknown";
    let fetchErrorDetail = null;

    try {
        const ips = await resolve4("api.openai.com");
        dnsInfo = `Resolved to: ${ips.join(", ")}`;
    } catch (e: any) {
        dnsInfo = `DNS Resolution Failed: ${e.message}`;
    }

    try {
        const res = await fetch("https://api.openai.com/v1/models", {
            headers: { "Authorization": `Bearer ${process.env.OPENAI_API_KEY}` },
            signal: AbortSignal.timeout(5000)
        });
        connectivity = res.ok ? "Success (200)" : `Failed (${res.status}: ${res.statusText})`;
    } catch (e: any) {
        connectivity = `Connection Error: ${e.message}`;
        fetchErrorDetail = {
            name: e.name,
            code: e.code,
            status: e.status,
            cause: e.cause ? {
                name: e.cause.name,
                code: e.cause.code,
                message: e.cause.message,
                address: e.cause.address,
                port: e.cause.port
            } : "No trace of cause"
        };
    }

    return NextResponse.json({
        NODE_VERSION: process.version,
        OPENAI_DNS: dnsInfo,
        OPENAI_CONNECTIVITY: connectivity,
        FETCH_ERROR_DETAIL: fetchErrorDetail,
        OPENAI_API_KEY_LENGTH: process.env.OPENAI_API_KEY?.length || 0,
    });
}
