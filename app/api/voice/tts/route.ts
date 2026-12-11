import { NextRequest, NextResponse } from 'next/server';
import { synthesizeAgentSpeech } from '@/lib/tts-server';
import { widgetCorsHeaders, widgetOptionsResponse } from '@/lib/widget-domain';

export async function OPTIONS() {
  return widgetOptionsResponse();
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => null);
    if (!body || typeof body !== 'object') {
      return NextResponse.json(
        { error: 'Invalid request body.' },
        { status: 400, headers: widgetCorsHeaders() }
      );
    }

    const text = typeof body.text === 'string' ? body.text.trim() : '';
    const voiceId = typeof body.voiceId === 'string' ? body.voiceId.trim() : undefined;
    const language = typeof body.language === 'string' ? body.language.trim() : undefined;

    if (!text) {
      return NextResponse.json(
        { error: 'Text is required for speech generation.' },
        { status: 400, headers: widgetCorsHeaders() }
      );
    }

    const result = await synthesizeAgentSpeech({
      text,
      voiceId,
      language,
    });

    if (!result.available) {
      return NextResponse.json(
        {
          available: false,
          fallbackToBrowserSpeech: true,
          voiceId: result.voiceId,
          reason: result.reason,
        },
        {
          status: 200,
          headers: {
            ...widgetCorsHeaders(),
            'Cache-Control': 'no-store',
          },
        }
      );
    }

    return NextResponse.json(
      {
        available: true,
        audioBase64: result.audioBase64,
        mimeType: result.mimeType,
        voiceId: result.voiceId,
        modelUsed: result.modelUsed,
      },
      {
        status: 200,
        headers: {
          ...widgetCorsHeaders(),
          'Cache-Control': 'no-store',
        },
      }
    );
  } catch (err) {
    console.warn('Voice TTS upstream warning:', err);
    const message =
      err instanceof Error ? err.message : 'Unable to generate AI voice audio.';
    return NextResponse.json(
      { error: message },
      { status: 502, headers: widgetCorsHeaders() }
    );
  }
}
