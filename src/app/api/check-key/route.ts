import { NextResponse } from "next/server";

export async function GET() {
    const key = process.env.OPENAI_API_KEY || "";
    return NextResponse.json({
        length: key.length,
        prefix: key.substring(0, 7),
        suffix: key.substring(key.length - 4),
        isStandardFormat: key.startsWith("sk-"),
        hasWhitespace: /\s/.test(key),
    });
}
