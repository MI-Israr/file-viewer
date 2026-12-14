import { NextResponse } from "next/server";
import {
  isSupportChatConfigured,
  isSupportVisionConfigured,
} from "@/lib/support/config";

export const dynamic = "force-dynamic";

/**
 * GET /api/support/capabilities
 *
 * The widget asks once on open so it can decide whether to show an image
 * button at all, rather than showing one and failing when it is pressed.
 */
export async function GET() {
  return NextResponse.json({
    chat: isSupportChatConfigured(),
    vision: isSupportVisionConfigured(),
    /*
     * Speech is handled entirely in the browser.
     *
     * The AIVideo assistant transcribed server-side with Whisper and spoke
     * with its own TTS pipeline, because that product already had both for
     * making videos. FileViewerHub has neither, and adding them would mean
     * uploading a visitor's voice to a server on a site whose entire promise
     * is that nothing gets uploaded. The Web Speech APIs do both locally at
     * no cost, so the client decides whether they are available.
     */
    speechInBrowser: true,
  });
}
