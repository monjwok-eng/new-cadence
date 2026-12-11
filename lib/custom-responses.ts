import { CustomResponseDeliveryMode, KnowledgeSource } from '@/lib/types';

export type CustomResponseOrigin = 'downvoted' | 'manual' | 'marked';

export interface CustomResponseLikeItem {
  sourceName?: string;
  sourceType?: string;
  sourceUrl?: string;
  content?: string;
}

export interface ParsedCustomResponse {
  question: string;
  answer: string;
  mode: CustomResponseDeliveryMode;
  variants: string[];
  originalBotReply?: string;
}

export interface ActiveCustomResponseEntry {
  id: string;
  sourceName: string;
  origin: CustomResponseOrigin;
  question: string;
  answer: string;
  mode: CustomResponseDeliveryMode;
  variants: string[];
}

const CUSTOM_RESPONSE_STOP_WORDS = new Set([
  'a', 'an', 'and', 'are', 'as', 'at', 'be', 'been', 'being', 'but', 'by',
  'can', 'could', 'did', 'do', 'does', 'for', 'from', 'had', 'has', 'have',
  'how', 'i', 'if', 'in', 'into', 'is', 'it', 'its', 'just', 'know', 'like',
  'me', 'more', 'my', 'of', 'on', 'or', 'our', 'please', 'should', 'so',
  'some', 'tell', 'that', 'the', 'their', 'them', 'then', 'there', 'these',
  'they', 'this', 'those', 'to', 'us', 'was', 'we', 'were', 'what', 'whats',
  'when', 'where', 'which', 'who', 'why', 'will', 'with', 'would', 'you',
  'your', 'yours',
]);

export function isCustomResponseItem(item: CustomResponseLikeItem): boolean {
  const url = (item.sourceUrl || '').trim();
  if (url.startsWith('qna://')) return true;
  if (
    item.sourceType === 'text' &&
    item.sourceName !== 'Text Snippets' &&
    typeof item.content === 'string' &&
    item.content.trim().startsWith('Question: ')
  ) {
    return true;
  }
  return false;
}

export function getCustomResponseOrigin(sourceUrl?: string): CustomResponseOrigin {
  if (sourceUrl === 'qna://downvoted') return 'downvoted';
  if (sourceUrl === 'qna://chat-history') return 'marked';
  return 'manual';
}

export function getCustomResponseOriginLabel(origin: CustomResponseOrigin): string {
  if (origin === 'downvoted') return 'Downvoted by User';
  if (origin === 'marked') return 'Added from Chat History';
  return 'Manually Added';
}

export function parseCustomResponseContent(
  rawContent?: string,
  fallbackSourceName?: string
): ParsedCustomResponse {
  const raw = (rawContent || '').replace(/\r\n/g, '\n');
  const fallbackQuestion = (fallbackSourceName || '').trim();

  if (!raw.startsWith('Question: ')) {
    return {
      question: fallbackQuestion,
      answer: raw.trim(),
      mode: 'exact',
      variants: [],
    };
  }

  const answerMarkerRegex = /\n\n?Answer:\s*/;
  const markerMatch = answerMarkerRegex.exec(raw);
  if (!markerMatch) {
    const firstNewline = raw.indexOf('\n');
    const qLine =
      firstNewline === -1
        ? raw.slice('Question: '.length)
        : raw.slice('Question: '.length, firstNewline);
    return {
      question: qLine.trim() || fallbackQuestion,
      answer: '',
      mode: 'exact',
      variants: [],
    };
  }

  const headerBlock = raw.slice(0, markerMatch.index);
  const answer = raw.slice(markerMatch.index + markerMatch[0].length).trim();

  const headerLines = headerBlock.split('\n');
  let question = '';
  let mode: CustomResponseDeliveryMode = 'exact';
  let variants: string[] = [];
  let originalBotReply: string | undefined;

  for (const line of headerLines) {
    if (line.startsWith('Question: ')) {
      question = line.slice('Question: '.length).trim();
    } else if (line.startsWith('Mode: ')) {
      const val = line.slice('Mode: '.length).trim().toLowerCase();
      mode = val === 'ai' ? 'ai' : 'exact';
    } else if (line.startsWith('Variants: ')) {
      const rawVariants = line.slice('Variants: '.length).trim();
      variants = rawVariants
        .split(/\s*\|\s*/)
        .map((v) => v.trim())
        .filter((v) => v.length > 0)
        .slice(0, 12);
    } else if (line.startsWith('Flagged Reply: ')) {
      const val = line.slice('Flagged Reply: '.length).trim();
      if (val) originalBotReply = val;
    }
  }

  return {
    question: question || fallbackQuestion,
    answer,
    mode,
    variants,
    ...(originalBotReply ? { originalBotReply } : {}),
  };
}

export function formatCustomResponseContent(input: {
  question: string;
  answer: string;
  mode?: CustomResponseDeliveryMode;
  variants?: string[];
  originalBotReply?: string;
}): string {
  const cleanQuestion = input.question.replace(/\s+/g, ' ').trim();
  const cleanAnswer = input.answer.trim();
  const mode: CustomResponseDeliveryMode = input.mode === 'ai' ? 'ai' : 'exact';
  const cleanVariants = (input.variants || [])
    .map((v) => v.replace(/[\r\n|]+/g, ' ').replace(/\s+/g, ' ').trim())
    .filter((v) => v.length > 0 && v.toLowerCase() !== cleanQuestion.toLowerCase())
    .filter((v, idx, arr) => arr.findIndex((x) => x.toLowerCase() === v.toLowerCase()) === idx)
    .slice(0, 12);

  const lines: string[] = [
    `Question: ${cleanQuestion}`,
    `Mode: ${mode}`,
  ];

  if (cleanVariants.length > 0) {
    lines.push(`Variants: ${cleanVariants.join(' | ')}`);
  }

  const cleanFlagged = input.originalBotReply
    ?.replace(/\s+/g, ' ')
    .trim()
    .slice(0, 400);
  if (cleanFlagged) {
    lines.push(`Flagged Reply: ${cleanFlagged}`);
  }

  return `${lines.join('\n')}\n\nAnswer: ${cleanAnswer}`;
}

export function getCustomResponseStatus(source: KnowledgeSource): 'open' | 'updated' {
  const parsed = parseCustomResponseContent(source.content, source.sourceName);
  return source.processingStatus === 'ready' && parsed.answer.length > 0
    ? 'updated'
    : 'open';
}

export function normalizeQuestionForMatch(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function getMeaningfulTokens(normalizedText: string): string[] {
  return normalizedText
    .split(' ')
    .filter((t) => t.length >= 2 && !CUSTOM_RESPONSE_STOP_WORDS.has(t));
}

export function extractActiveCustomResponses(
  items: CustomResponseLikeItem[]
): ActiveCustomResponseEntry[] {
  const entries: ActiveCustomResponseEntry[] = [];
  items.forEach((item, idx) => {
    if (!isCustomResponseItem(item)) return;
    const parsed = parseCustomResponseContent(item.content, item.sourceName);
    if (!parsed.question || !parsed.answer) return;
    entries.push({
      id: `cr_${idx}`,
      sourceName: (item.sourceName || parsed.question).trim(),
      origin: getCustomResponseOrigin(item.sourceUrl),
      question: parsed.question,
      answer: parsed.answer,
      mode: parsed.mode,
      variants: parsed.variants,
    });
  });
  return entries;
}

export function findDeterministicCustomResponseMatch(
  userMessage: string,
  entries: ActiveCustomResponseEntry[]
): { entry: ActiveCustomResponseEntry; confidence: number } | null {
  const normQuery = normalizeQuestionForMatch(userMessage);
  if (!normQuery) return null;

  const queryTokens = getMeaningfulTokens(normQuery);
  let bestMatch: { entry: ActiveCustomResponseEntry; confidence: number } | null = null;

  for (const entry of entries) {
    const candidates = [entry.question, ...entry.variants];
    for (const candidate of candidates) {
      const normCand = normalizeQuestionForMatch(candidate);
      if (!normCand) continue;

      if (normQuery === normCand) {
        return { entry, confidence: 1.0 };
      }

      const candTokens = getMeaningfulTokens(normCand);
      if (queryTokens.length === 0 || candTokens.length === 0) continue;

      const candSet = new Set(candTokens);
      const querySet = new Set(queryTokens);

      let intersection = 0;
      for (const tok of querySet) {
        if (candSet.has(tok)) intersection += 1;
      }

      if (intersection === 0) continue;

      const queryRecall = intersection / querySet.size;
      const candRecall = intersection / candSet.size;

      // Require strong bidirectional agreement so narrow sub-questions
      // (e.g. "do you offer nonprofit discounts on pricing?") aren't falsely hijacked
      // by a broad "What is the pricing?" Q&A.
      if (queryRecall >= 0.8 && candRecall >= 0.8) {
        const score = 0.85 + Math.min(0.14, (queryRecall + candRecall - 1.6) * 0.35);
        if (!bestMatch || score > bestMatch.confidence) {
          bestMatch = { entry, confidence: score };
        }
      }
    }
  }

  return bestMatch;
}
