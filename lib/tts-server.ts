import { GoogleGenAI } from '@google/genai';

export type SupportedVoiceId = 'voice_tom' | 'voice_wyman' | 'voice_brian';

interface VoiceTtsProfile {
  voiceId: SupportedVoiceId;
  voiceName: 'Puck' | 'Charon' | 'Fenrir';
  openAiVoice: 'alloy' | 'onyx' | 'echo';
  style: string;
}

const VOICE_TTS_PROFILES: Record<SupportedVoiceId, VoiceTtsProfile> = {
  voice_tom: {
    voiceId: 'voice_tom',
    voiceName: 'Puck',
    openAiVoice: 'alloy',
    style:
      'Warm, easygoing Australian-friendly male voice named Tom. Natural, articulate, upbeat conversational cadence suited for storytelling and helpful customer dialogue, clear crisp diction and gentle warmth.',
  },
  voice_wyman: {
    voiceId: 'voice_wyman',
    voiceName: 'Charon',
    openAiVoice: 'onyx',
    style:
      'Relaxed, laid-back male podcast host voice named Wyman. Unhurried, calm, smooth warm baritone like an old friend kicking back in natural conversation, gentle reassuring warmth and casual pacing.',
  },
  voice_brian: {
    voiceId: 'voice_brian',
    voiceName: 'Fenrir',
    openAiVoice: 'echo',
    style:
      'Relatable, grounded American everyman male voice named Brian. Earnest, friendly, steady medium-deep baritone with crisp everyday conversational realism, approachable and trustworthy.',
  },
};

function getConfiguredGeminiApiKey(): string {
  return (
    process.env.GEMINI_API_KEY?.trim() ||
    process.env.GOOGLE_API_KEY?.trim() ||
    process.env.GOOGLE_GENAI_API_KEY?.trim() ||
    ''
  );
}

// speechMetadata and speechConfig require v1beta on @google/genai.
const moduleApiKey = getConfiguredGeminiApiKey();
export const ttsAi = moduleApiKey
  ? new GoogleGenAI({
      apiKey: moduleApiKey,
      apiVersion: 'v1beta',
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    })
  : null;

function getOptionalTtsClient(): GoogleGenAI | null {
  if (ttsAi) return ttsAi;
  const freshKey = getConfiguredGeminiApiKey();
  if (!freshKey) return null;
  return new GoogleGenAI({
    apiKey: freshKey,
    apiVersion: 'v1beta',
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

export function resolveVoiceTtsProfile(voiceId?: string): VoiceTtsProfile {
  if (voiceId === 'voice_wyman') return VOICE_TTS_PROFILES.voice_wyman;
  if (voiceId === 'voice_brian') return VOICE_TTS_PROFILES.voice_brian;
  return VOICE_TTS_PROFILES.voice_tom;
}

export function prepareSpeechText(rawText: string): string {
  const cleaned = rawText
    .replace(/\[([^\]]+)\]\((?:https?:\/\/|mailto:|tel:)[^)]+\)/gi, '$1')
    .replace(/https?:\/\/[^\s)]+/gi, '')
    .replace(/```[\s\S]*?```/g, '')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/[*_~#>]+/g, '')
    .replace(/^\s*[-+•]\s+/gm, '')
    .replace(/^\s*\d+\.\s+/gm, '')
    .replace(/\s+/g, ' ')
    .trim();

  if (!cleaned) return '';
  return cleaned.length > 1800 ? `${cleaned.slice(0, 1795).trim()}...` : cleaned;
}

export type SynthesizeSpeechOutcome =
  | {
      available: true;
      audioBase64: string;
      mimeType: string;
      voiceId: SupportedVoiceId;
      modelUsed: string;
    }
  | {
      available: false;
      fallbackToBrowserSpeech: true;
      voiceId: SupportedVoiceId;
      reason: 'no_tts_provider_configured';
    };

async function synthesizeWithOpenAi(
  cleanText: string,
  profile: VoiceTtsProfile,
  openAiKey: string
): Promise<{
  available: true;
  audioBase64: string;
  mimeType: string;
  voiceId: SupportedVoiceId;
  modelUsed: string;
}> {
  const res = await fetch('https://api.openai.com/v1/audio/speech', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${openAiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: 'tts-1',
      voice: profile.openAiVoice,
      input: cleanText,
      response_format: 'mp3',
    }),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(
      `OpenAI TTS request failed (${res.status}): ${errText.slice(0, 200)}`
    );
  }

  const buf = Buffer.from(await res.arrayBuffer());
  return {
    available: true,
    audioBase64: buf.toString('base64'),
    mimeType: 'audio/mpeg',
    voiceId: profile.voiceId,
    modelUsed: 'openai-tts-1',
  };
}

export async function synthesizeAgentSpeech(input: {
  text: string;
  voiceId?: string;
  language?: string;
}): Promise<SynthesizeSpeechOutcome> {
  const cleanText = prepareSpeechText(input.text);
  if (!cleanText) {
    throw new Error('No speakable text provided.');
  }

  const profile = resolveVoiceTtsProfile(input.voiceId);
  const client = getOptionalTtsClient();

  if (!client) {
    const openAiKey = process.env.OPENAI_API_KEY?.trim() || '';
    if (openAiKey) {
      try {
        return await synthesizeWithOpenAi(cleanText, profile, openAiKey);
      } catch {
        // Optional OpenAI key may be out of credits/quota; degrade cleanly to browser speech.
      }
    }
    return {
      available: false,
      fallbackToBrowserSpeech: true,
      voiceId: profile.voiceId,
      reason: 'no_tts_provider_configured',
    };
  }

  const langLabel =
    typeof input.language === 'string' &&
    input.language.trim() &&
    !input.language.toLowerCase().includes('english')
      ? ` Speak naturally in ${input.language.trim()} while preserving the voice character.`
      : '';

  const stylePrompt = `${profile.style}${langLabel}`;
  const modelsToTry = ['gemini-3.8-flash-tts', 'gemini-3.8-flash-lite-tts'];
  let lastError: unknown = null;

  for (const model of modelsToTry) {
    try {
      const response = await client.models.generateContent({
        model,
        contents: [
          {
            role: 'user',
            parts: [
              {
                text: cleanText,
                speechMetadata: {
                  style: stylePrompt,
                },
              },
            ],
          },
        ],
        config: {
          responseModalities: ['AUDIO'],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName: profile.voiceName },
            },
          },
        },
      });

      const parts = response.candidates?.[0]?.content?.parts || [];
      const audioPart = parts.find(
        (p) => typeof p?.inlineData?.data === 'string' && p.inlineData.data.length > 0
      );

      const audioBase64 = audioPart?.inlineData?.data;
      if (audioBase64) {
        return {
          available: true,
          audioBase64,
          mimeType: audioPart?.inlineData?.mimeType || 'audio/wav',
          voiceId: profile.voiceId,
          modelUsed: model,
        };
      }

      lastError = new Error(`Model ${model} returned no audio data.`);
    } catch (err) {
      lastError = err;
      const msg = err instanceof Error ? err.message : String(err);
      const isModelMissing =
        msg.includes('404') ||
        msg.includes('NOT_FOUND') ||
        msg.toLowerCase().includes('not found');
      if (!isModelMissing) {
        throw err;
      }
    }
  }

  throw lastError instanceof Error
    ? lastError
    : new Error('Unable to generate voice audio right now.');
}
