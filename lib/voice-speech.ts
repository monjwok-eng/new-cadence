export interface VoiceSpeechProfile {
  langPrefixes: string[];
  preferredNames: string[];
  pitch: number;
  rate: number;
}

const VOICE_SPEECH_MAP: Record<string, VoiceSpeechProfile> = {
  voice_tom: {
    langPrefixes: ['en-US', 'en'],
    preferredNames: ['tom', 'alex', 'david', 'guy', 'aaron', 'male'],
    pitch: 0.98,
    rate: 1.0,
  },
  voice_wyman: {
    langPrefixes: ['en-US', 'en'],
    preferredNames: ['wyman', 'daniel', 'mark', 'guy', 'male'],
    pitch: 0.92,
    rate: 0.98,
  },
  voice_brian: {
    langPrefixes: ['en-US', 'en'],
    preferredNames: ['brian', 'david', 'alex', 'guy', 'male'],
    pitch: 0.95,
    rate: 1.01,
  },
};

export function pickBrowserVoice(
  voices: SpeechSynthesisVoice[],
  voiceId?: string,
  language?: string
): { voice: SpeechSynthesisVoice | null; pitch: number; rate: number; lang: string } {
  const profile =
    (voiceId && VOICE_SPEECH_MAP[voiceId]) || VOICE_SPEECH_MAP.voice_tom;

  const langHint =
    language?.toLowerCase().includes('spanish')
      ? 'es-ES'
      : language?.toLowerCase().includes('uk')
        ? 'en-GB'
        : language?.toLowerCase().includes('au')
          ? 'en-AU'
          : profile.langPrefixes[0] || 'en-US';

  if (!voices || voices.length === 0) {
    return {
      voice: null,
      pitch: profile.pitch,
      rate: profile.rate,
      lang: langHint,
    };
  }

  for (const nameHint of profile.preferredNames) {
    const match = voices.find((v) => {
      const n = v.name.toLowerCase();
      const l = v.lang.toLowerCase();
      const langOk = profile.langPrefixes.some((p) => l.startsWith(p.toLowerCase()));
      return langOk && n.includes(nameHint);
    });
    if (match) {
      return {
        voice: match,
        pitch: profile.pitch,
        rate: profile.rate,
        lang: match.lang || langHint,
      };
    }
  }

  const langMatch = voices.find((v) =>
    profile.langPrefixes.some((p) =>
      v.lang.toLowerCase().startsWith(p.toLowerCase())
    )
  );

  return {
    voice: langMatch || voices[0] || null,
    pitch: profile.pitch,
    rate: profile.rate,
    lang: langMatch?.lang || langHint,
  };
}
