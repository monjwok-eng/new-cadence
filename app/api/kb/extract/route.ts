import { NextRequest, NextResponse } from 'next/server';
import zlib from 'zlib';
import { GoogleGenAI } from '@google/genai';

interface ZipEntry {
  name: string;
  data: Buffer;
}

function decodeXmlEntities(input: string): string {
  return input
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => {
      const cp = parseInt(hex, 16);
      return Number.isFinite(cp) ? String.fromCodePoint(cp) : '';
    })
    .replace(/&#(\d+);/g, (_, dec) => {
      const cp = parseInt(dec, 10);
      return Number.isFinite(cp) ? String.fromCodePoint(cp) : '';
    });
}

function readZipEntries(buf: Buffer): ZipEntry[] {
  const entries: ZipEntry[] = [];
  // Find End of Central Directory signature 0x06054b50 from end
  let eocdOffset = -1;
  const minOffset = Math.max(0, buf.length - 65557);
  for (let i = buf.length - 22; i >= minOffset; i--) {
    if (buf.readUInt32LE(i) === 0x06054b50) {
      eocdOffset = i;
      break;
    }
  }
  if (eocdOffset === -1) return entries;

  const totalEntries = buf.readUInt16LE(eocdOffset + 10);
  const cdOffset = buf.readUInt32LE(eocdOffset + 16);
  let cursor = cdOffset;

  for (let i = 0; i < totalEntries && cursor + 46 <= buf.length; i++) {
    if (buf.readUInt32LE(cursor) !== 0x02014b50) break;
    const compressionMethod = buf.readUInt16LE(cursor + 10);
    const compressedSize = buf.readUInt32LE(cursor + 20);
    const fileNameLen = buf.readUInt16LE(cursor + 28);
    const extraLen = buf.readUInt16LE(cursor + 30);
    const commentLen = buf.readUInt16LE(cursor + 32);
    const localHeaderOffset = buf.readUInt32LE(cursor + 42);
    const name = buf.toString('utf8', cursor + 46, cursor + 46 + fileNameLen);
    cursor += 46 + fileNameLen + extraLen + commentLen;

    if (
      name.endsWith('/') ||
      localHeaderOffset + 30 > buf.length ||
      buf.readUInt32LE(localHeaderOffset) !== 0x04034b50
    ) {
      continue;
    }

    const localNameLen = buf.readUInt16LE(localHeaderOffset + 26);
    const localExtraLen = buf.readUInt16LE(localHeaderOffset + 28);
    const dataStart = localHeaderOffset + 30 + localNameLen + localExtraLen;
    const dataEnd = Math.min(buf.length, dataStart + compressedSize);
    if (dataStart >= buf.length || dataEnd <= dataStart) continue;

    const rawSlice = buf.subarray(dataStart, dataEnd);
    try {
      if (compressionMethod === 0) {
        entries.push({ name, data: rawSlice });
      } else if (compressionMethod === 8) {
        entries.push({ name, data: zlib.inflateRawSync(rawSlice) });
      }
    } catch {
      // Skip corrupt zip entry
    }
  }
  return entries;
}

function extractDocxText(buf: Buffer): string {
  const entries = readZipEntries(buf);
  const targetNames = entries
    .filter((e) => /^word\/(document|header\d*|footer\d*)\.xml$/i.test(e.name))
    .sort((a, b) => {
      if (a.name.toLowerCase() === 'word/document.xml') return -1;
      if (b.name.toLowerCase() === 'word/document.xml') return 1;
      return a.name.localeCompare(b.name);
    });

  const parts: string[] = [];
  for (const entry of targetNames) {
    const xml = entry.data.toString('utf8');
    const text = decodeXmlEntities(
      xml
        .replace(/<\/w:p>/gi, '\n')
        .replace(/<\/w:tr>/gi, '\n')
        .replace(/<w:tab\b[^>]*\/>/gi, '\t')
        .replace(/<w:br\b[^>]*\/>/gi, '\n')
        .replace(/<[^>]+>/g, '')
    )
      .replace(/\n{3,}/g, '\n\n')
      .trim();
    if (text) parts.push(text);
  }
  return parts.join('\n\n').trim();
}

function extractPptxText(buf: Buffer): string {
  const entries = readZipEntries(buf);
  const slides = entries
    .filter((e) => /^ppt\/slides\/slide\d+\.xml$/i.test(e.name))
    .sort((a, b) => {
      const numA = parseInt(a.name.match(/slide(\d+)/i)?.[1] || '0', 10);
      const numB = parseInt(b.name.match(/slide(\d+)/i)?.[1] || '0', 10);
      return numA - numB;
    });

  const sections: string[] = [];
  for (const slide of slides) {
    const slideNum = slide.name.match(/slide(\d+)/i)?.[1] || '';
    const xml = slide.data.toString('utf8');
    const text = decodeXmlEntities(
      xml
        .replace(/<\/a:p>/gi, '\n')
        .replace(/<a:br\b[^>]*\/>/gi, '\n')
        .replace(/<[^>]+>/g, '')
    )
      .replace(/[ \t]+\n/g, '\n')
      .replace(/\n{3,}/g, '\n\n')
      .trim();
    if (text) {
      sections.push(`Slide ${slideNum}:\n${text}`);
    }
  }
  return sections.join('\n\n').trim();
}

function extractXlsxText(buf: Buffer): string {
  const entries = readZipEntries(buf);
  const sharedEntry = entries.find((e) => /^xl\/sharedStrings\.xml$/i.test(e.name));
  const sharedStrings: string[] = [];
  if (sharedEntry) {
    const sXml = sharedEntry.data.toString('utf8');
    const siMatches = sXml.match(/<si\b[^>]*>[\s\S]*?<\/si>/gi) || [];
    for (const si of siMatches) {
      const tMatches = si.match(/<t\b[^>]*>([\s\S]*?)<\/t>/gi) || [];
      const joined = tMatches
        .map((t) => decodeXmlEntities(t.replace(/<[^>]+>/g, '')))
        .join('');
      sharedStrings.push(joined);
    }
  }

  const sheets = entries
    .filter((e) => /^xl\/worksheets\/sheet\d+\.xml$/i.test(e.name))
    .sort((a, b) => {
      const numA = parseInt(a.name.match(/sheet(\d+)/i)?.[1] || '0', 10);
      const numB = parseInt(b.name.match(/sheet(\d+)/i)?.[1] || '0', 10);
      return numA - numB;
    });

  const out: string[] = [];
  for (const sheet of sheets) {
    const sheetNum = sheet.name.match(/sheet(\d+)/i)?.[1] || '';
    const xml = sheet.data.toString('utf8');
    const rowMatches = xml.match(/<row\b[^>]*>[\s\S]*?<\/row>/gi) || [];
    const lines: string[] = [];

    for (const rowXml of rowMatches) {
      const cellMatches = rowXml.match(/<c\b[^>]*>[\s\S]*?<\/c>/gi) || [];
      const vals: string[] = [];
      for (const cell of cellMatches) {
        const typeMatch = cell.match(/\bt="([^"]+)"/i);
        const cellType = typeMatch ? typeMatch[1] : '';
        if (cellType === 'inlineStr') {
          const tMatch = cell.match(/<t\b[^>]*>([\s\S]*?)<\/t>/i);
          vals.push(tMatch ? decodeXmlEntities(tMatch[1]) : '');
        } else {
          const vMatch = cell.match(/<v\b[^>]*>([\s\S]*?)<\/v>/i);
          if (vMatch) {
            if (cellType === 's') {
              const idx = parseInt(vMatch[1], 10);
              vals.push(sharedStrings[idx] ?? '');
            } else {
              vals.push(decodeXmlEntities(vMatch[1]));
            }
          }
        }
      }
      const line = vals.filter((v) => v.trim().length > 0).join(' | ');
      if (line) lines.push(line);
    }

    if (lines.length > 0) {
      out.push(`Sheet ${sheetNum}:\n${lines.join('\n')}`);
    }
  }

  return out.join('\n\n').trim();
}

function unescapePdfLiteral(str: string): string {
  return str
    .replace(/\\n/g, '\n')
    .replace(/\\r/g, '\r')
    .replace(/\\t/g, '\t')
    .replace(/\\\(/g, '(')
    .replace(/\\\)/g, ')')
    .replace(/\\\\/g, '\\')
    .replace(/\\([0-7]{1,3})/g, (_, oct) => String.fromCharCode(parseInt(oct, 8)));
}

function decodePdfHexString(hex: string): string {
  const clean = hex.replace(/[^0-9a-fA-F]/g, '');
  if (clean.length < 2) return '';
  const bytes: number[] = [];
  for (let i = 0; i + 1 < clean.length; i += 2) {
    bytes.push(parseInt(clean.slice(i, i + 2), 16));
  }
  const buf = Buffer.from(bytes);
  // UTF-16BE BOM (FE FF) or alternating null bytes
  if (
    (buf.length >= 2 && buf[0] === 0xfe && buf[1] === 0xff) ||
    (buf.length >= 4 && buf[0] === 0x00 && buf[2] === 0x00)
  ) {
    const start = buf[0] === 0xfe && buf[1] === 0xff ? 2 : 0;
    let out = '';
    for (let i = start; i + 1 < buf.length; i += 2) {
      const code = (buf[i] << 8) | buf[i + 1];
      if (code >= 32 && code !== 127) {
        out += String.fromCharCode(code);
      } else if (code === 10 || code === 13 || code === 9) {
        out += ' ';
      }
    }
    return out;
  }
  return buf
    .toString('latin1')
    .replace(/[^\x20-\x7E\n\r\t]/g, '');
}

function extractTextFromPdfContentStream(content: string): string {
  const chunks: string[] = [];
  const btBlocks = content.match(/BT[\s\S]*?ET/g) || [content];
  for (const block of btBlocks) {
    // Match literal (...) Tj, hex <...> Tj, and [...] TJ arrays
    const literalRegex =
      /\(([^()\\]*(?:\\.[^()\\]*)*)\)\s*(?:Tj|'|")|<([0-9a-fA-F\s]+)>\s*(?:Tj|'|")|\[([^\]]+)\]\s*TJ/g;
    let m: RegExpExecArray | null;
    while ((m = literalRegex.exec(block)) !== null) {
      if (m[1] !== undefined) {
        const decoded = unescapePdfLiteral(m[1]).trim();
        if (decoded) chunks.push(decoded);
      } else if (m[2] !== undefined) {
        const decoded = decodePdfHexString(m[2]).trim();
        if (decoded) chunks.push(decoded);
      } else if (m[3] !== undefined) {
        const inner = m[3];
        const parts: string[] = [];
        const innerRegex = /\(([^()\\]*(?:\\.[^()\\]*)*)\)|<([0-9a-fA-F\s]+)>/g;
        let im: RegExpExecArray | null;
        while ((im = innerRegex.exec(inner)) !== null) {
          if (im[1] !== undefined) {
            parts.push(unescapePdfLiteral(im[1]));
          } else if (im[2] !== undefined) {
            parts.push(decodePdfHexString(im[2]));
          }
        }
        const joined = parts.join('').trim();
        if (joined) chunks.push(joined);
      }
    }
  }
  return chunks.join(' ').replace(/\s{2,}/g, ' ').trim();
}

function extractPdfTextBasic(buf: Buffer): string {
  const raw = buf.toString('latin1');
  const collected: string[] = [];

  // Scan PDF stream blocks
  let pos = 0;
  while (pos < raw.length) {
    const streamIdx = raw.indexOf('stream', pos);
    if (streamIdx === -1) break;
    const afterKeyword = raw.slice(streamIdx + 6, streamIdx + 8);
    const dataOffset = afterKeyword === '\r\n' ? streamIdx + 8 : afterKeyword[0] === '\n' || afterKeyword[0] === '\r' ? streamIdx + 7 : -1;
    if (dataOffset === -1) {
      pos = streamIdx + 6;
      continue;
    }
    const endIdx = raw.indexOf('endstream', dataOffset);
    if (endIdx === -1) break;

    const dictWindow = raw.slice(Math.max(0, streamIdx - 300), streamIdx);
    const streamSlice = buf.subarray(dataOffset, endIdx);

    let decodedText = '';
    if (/\/FlateDecode/i.test(dictWindow)) {
      try {
        const inflated = zlib.inflateSync(streamSlice);
        decodedText = inflated.toString('latin1');
      } catch {
        try {
          const trimmed = streamSlice.subarray(0, streamSlice.length - 1);
          decodedText = zlib.inflateSync(trimmed).toString('latin1');
        } catch {
          decodedText = '';
        }
      }
    } else if (!/\/Image|\/DCTDecode|\/JPXDecode/i.test(dictWindow)) {
      decodedText = streamSlice.toString('latin1');
    }

    if (
      decodedText &&
      (/BT[\s\S]*?ET/.test(decodedText) ||
        /[)>]\s*Tj/.test(decodedText) ||
        /\]\s*TJ/.test(decodedText))
    ) {
      const extracted = extractTextFromPdfContentStream(decodedText);
      if (extracted) collected.push(extracted);
    }

    pos = endIdx + 9;
  }

  return collected.join('\n').replace(/\n{3,}/g, '\n\n').trim();
}

function cleanHtmlText(raw: string): string {
  return decodeXmlEntities(
    raw
      .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, ' ')
      .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, ' ')
      .replace(/<\/(p|div|li|tr|h[1-6]|br)>/gi, '\n')
      .replace(/<[^>]+>/g, ' ')
  )
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function cleanRtfText(raw: string): string {
  return raw
    .replace(/\{\\\*?[^{}]*\}/g, ' ')
    .replace(/\\par\b/g, '\n')
    .replace(/\\line\b/g, '\n')
    .replace(/\\tab\b/g, '\t')
    .replace(/\\'([0-9a-fA-F]{2})/g, (_, h) => String.fromCharCode(parseInt(h, 16)))
    .replace(/\\[a-z]+-?\d*\s?/gi, '')
    .replace(/[{}]/g, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function extractReadableBinaryRuns(buf: Buffer): string {
  // Check UTF-8 / ASCII runs of meaningful length
  const ascii = buf
    .toString('latin1')
    .replace(/[^\x20-\x7E\n\r\t]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (ascii.length >= 80) return ascii;

  // Try UTF-16LE runs (common in legacy .doc)
  const utf16 = buf
    .toString('utf16le')
    .replace(/[^\x20-\x7E\n\r\t]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return utf16.length > ascii.length ? utf16 : ascii;
}

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const uploaded = formData.get('file');
    if (!(uploaded instanceof File)) {
      return NextResponse.json({ error: 'No file provided.' }, { status: 400 });
    }

    const fileName = uploaded.name || 'document';
    const lower = fileName.toLowerCase();
    const arrayBuffer = await uploaded.arrayBuffer();
    const buf = Buffer.from(arrayBuffer);

    let extracted = '';
    let method = 'text';

    if (
      lower.endsWith('.txt') ||
      lower.endsWith('.md') ||
      lower.endsWith('.csv') ||
      lower.endsWith('.tsv') ||
      lower.endsWith('.json') ||
      lower.endsWith('.yaml') ||
      lower.endsWith('.yml') ||
      lower.endsWith('.log')
    ) {
      extracted = buf.toString('utf8').trim();
      method = 'plain-text';
    } else if (lower.endsWith('.html') || lower.endsWith('.htm') || lower.endsWith('.xml')) {
      extracted = cleanHtmlText(buf.toString('utf8'));
      method = 'markup-strip';
    } else if (lower.endsWith('.rtf')) {
      extracted = cleanRtfText(buf.toString('utf8'));
      method = 'rtf';
    } else if (lower.endsWith('.docx')) {
      extracted = extractDocxText(buf);
      method = 'docx-ooxml';
    } else if (lower.endsWith('.pptx')) {
      extracted = extractPptxText(buf);
      method = 'pptx-ooxml';
    } else if (lower.endsWith('.xlsx')) {
      extracted = extractXlsxText(buf);
      method = 'xlsx-ooxml';
    } else if (lower.endsWith('.pdf')) {
      extracted = extractPdfTextBasic(buf);
      method = 'pdf-stream';

      if (extracted.length < 120 && buf.length <= 12 * 1024 * 1024) {
        const apiKey =
          process.env.GEMINI_API_KEY?.trim() || process.env.GOOGLE_API_KEY?.trim();
        if (apiKey) {
          try {
            const ai = new GoogleGenAI({ apiKey });
            const resp = await ai.models.generateContent({
              model: 'gemini-2.5-flash',
              contents: [
                {
                  inlineData: {
                    mimeType: 'application/pdf',
                    data: buf.toString('base64'),
                  },
                },
                {
                  text: 'Extract all readable text and structured content from this PDF document verbatim in plain text. Preserve headings, bullet points, and tables cleanly without commentary.',
                },
              ],
            });
            const gemText = (resp.text || '').trim();
            if (gemText.length > extracted.length) {
              extracted = gemText;
              method = 'gemini-pdf';
            }
          } catch {
            // Fall back cleanly if Gemini key/quota fails
          }
        }

        const openRouterKey = process.env.OPENROUTER_API_KEY?.trim();
        if (extracted.length < 120 && openRouterKey) {
          try {
            const orRes = await fetch('https://openrouter.ai/api/v1/chat/completions', {
              method: 'POST',
              headers: {
                Authorization: `Bearer ${openRouterKey}`,
                'Content-Type': 'application/json',
              },
              body: JSON.stringify({
                model: 'google/gemini-2.5-flash',
                messages: [
                  {
                    role: 'user',
                    content: [
                      {
                        type: 'text',
                        text: 'Extract all readable text and structured content from this PDF document verbatim in plain text. Preserve headings, bullet points, and tables cleanly without commentary.',
                      },
                      {
                        type: 'file',
                        file: {
                          filename: fileName,
                          file_data: `data:application/pdf;base64,${buf.toString('base64')}`,
                        },
                      },
                    ],
                  },
                ],
                max_tokens: 4000,
              }),
              signal: AbortSignal.timeout(25000),
            });
            if (orRes.ok) {
              const orData = (await orRes.json()) as {
                choices?: Array<{ message?: { content?: string } }>;
              };
              const orText = (orData.choices?.[0]?.message?.content || '').trim();
              if (orText.length > extracted.length) {
                extracted = orText;
                method = 'openrouter-pdf';
              }
            }
          } catch {
            // Ignore OpenRouter fallback errors
          }
        }
      }
    } else {
      extracted = extractReadableBinaryRuns(buf);
      method = 'binary-runs';
    }

    if (!extracted || extracted.trim().length < 15) {
      extracted = `Document uploaded: ${fileName} (${uploaded.size} bytes). Official uploaded knowledge file.`;
      method = 'metadata-fallback';
    }

    const clean = extracted
      .replace(/\u0000/g, '')
      .replace(/[<>]/g, '')
      .trim()
      .slice(0, 19500);

    const charCount = clean.length;
    const pageCount = Math.max(1, Math.ceil(charCount / 2500));

    return NextResponse.json({
      success: true,
      extractedText: clean,
      charCount,
      pageCount,
      method,
    });
  } catch (err) {
    console.error('File extraction error:', err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Unable to read file.' },
      { status: 500 }
    );
  }
}
