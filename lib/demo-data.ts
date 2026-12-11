import { VoiceOption } from './types';

export const VOICE_OPTIONS: VoiceOption[] = [
  {
    id: 'voice_tom',
    name: 'Tom',
    gender: 'Male',
    language: 'English (US)',
    accent: 'Conversational & Books',
    tone: 'Warm & Easygoing',
    sampleLine:
      "G'day. I'm Tom. This is a quick sample of my voice—warm, easygoing, and built for natural conversations and storytelling.",
    audioPreviewUrl:
      '/assets/aistudio/voice_preview_tom_-_conversations___books_08842875.mp3',
  },
  {
    id: 'voice_wyman',
    name: 'Wyman',
    gender: 'Male',
    language: 'English (US)',
    accent: 'Relaxed Podcast',
    tone: 'Conversational & Calm',
    sampleLine:
      'Hey there, you caught me just kicking back. If you need a voice that sounds like an old friend instead of a machine, I got you.',
    audioPreviewUrl:
      '/assets/aistudio/voice_preview_wyman_-_conversational__relaxed__podcast_d9a9e053.mp3',
  },
  {
    id: 'voice_brian',
    name: 'Brian',
    gender: 'Male',
    language: 'English (US)',
    accent: 'Relatable Everyman',
    tone: 'Friendly & Grounded',
    sampleLine:
      'Hey, I am Brian. Your go-to guy for stories, explanations, and anything that needs to sound like a real human actually said it.',
    audioPreviewUrl:
      '/assets/aistudio/voice_preview_brian_-_relatable_everyman_33fb8f13.mp3',
  },
];
