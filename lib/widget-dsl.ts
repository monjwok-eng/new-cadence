export type WidgetPropValue =
  | string
  | number
  | boolean
  | { __expr: string }
  | null;

export interface WidgetNode {
  type: string;
  props: Record<string, WidgetPropValue>;
  children: WidgetNode[];
  text?: string;
}

export interface WidgetParseResult {
  nodes: WidgetNode[];
  error: string | null;
}

export const ALLOWED_WIDGET_COMPONENTS = new Set([
  'Card',
  'Row',
  'Col',
  'Title',
  'Text',
  'Markdown',
  'Badge',
  'Image',
  'Divider',
  'Spacer',
  'Table',
  'Form',
  'Input',
  'Textarea',
  'Select',
  'Option',
  'Checkbox',
  'DatePicker',
  'Button',
]);

function stripComments(source: string): string {
  return source
    .replace(/\{\/\*[\s\S]*?\*\/\}/g, '')
    .replace(/<!--[\s\S]*?-->/g, '');
}

export function sanitizeWidgetUrl(rawUrl: unknown): string | null {
  if (typeof rawUrl !== 'string') return null;
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith('/')) return trimmed;
  try {
    const parsed = new URL(trimmed);
    if (
      parsed.protocol === 'https:' ||
      parsed.protocol === 'http:' ||
      parsed.protocol === 'mailto:'
    ) {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

export function resolveDataPath(
  data: Record<string, unknown>,
  rawPath: string
): unknown {
  const clean = rawPath.trim().replace(/^data\./, '');
  if (!clean) return undefined;
  if (Object.prototype.hasOwnProperty.call(data, clean)) {
    return data[clean];
  }
  const parts = clean.split('.');
  let current: unknown = data;
  for (const part of parts) {
    if (
      current === null ||
      current === undefined ||
      typeof current !== 'object' ||
      Array.isArray(current)
    ) {
      return undefined;
    }
    if (!Object.prototype.hasOwnProperty.call(current, part)) {
      return undefined;
    }
    current = (current as Record<string, unknown>)[part];
  }
  return current;
}

export function interpolateText(
  template: string,
  data: Record<string, unknown>
): string {
  if (!template.includes('{{')) return template;
  return template.replace(/\{\{\s*([a-zA-Z0-9_.-]+)\s*\}\}/g, (_match, key) => {
    const val = resolveDataPath(data, String(key));
    if (val === undefined || val === null) return '';
    if (typeof val === 'string' || typeof val === 'number' || typeof val === 'boolean') {
      return String(val);
    }
    try {
      return JSON.stringify(val);
    } catch {
      return '';
    }
  });
}

export function resolveWidgetProp(
  prop: WidgetPropValue | undefined,
  data: Record<string, unknown>
): unknown {
  if (prop === undefined || prop === null) return undefined;
  if (typeof prop === 'object' && '__expr' in prop) {
    const expr = prop.__expr.trim();
    if (expr === 'true') return true;
    if (expr === 'false') return false;
    if (expr === 'null') return null;
    if (/^-?\d+(\.\d+)?$/.test(expr)) return Number(expr);
    if (
      (expr.startsWith('"') && expr.endsWith('"')) ||
      (expr.startsWith("'") && expr.endsWith("'"))
    ) {
      return interpolateText(expr.slice(1, -1), data);
    }
    if (expr.startsWith('{') && expr.endsWith('}')) {
      const inner = expr.slice(1, -1).trim();
      if (/^[a-zA-Z0-9_.-]+$/.test(inner)) {
        return resolveDataPath(data, inner);
      }
    }
    if (/^[a-zA-Z0-9_.-]+$/.test(expr)) {
      return resolveDataPath(data, expr);
    }
    return undefined;
  }
  if (typeof prop === 'string') {
    const singleBinding = prop.trim().match(/^\{\{\s*([a-zA-Z0-9_.-]+)\s*\}\}$/);
    if (singleBinding) {
      const resolved = resolveDataPath(data, singleBinding[1]);
      return resolved !== undefined ? resolved : '';
    }
    return interpolateText(prop, data);
  }
  return prop;
}

interface ParseCursor {
  src: string;
  pos: number;
}

function skipWhitespace(c: ParseCursor) {
  while (c.pos < c.src.length && /\s/.test(c.src[c.pos])) {
    c.pos++;
  }
}

function readIdentifier(c: ParseCursor): string {
  const start = c.pos;
  while (c.pos < c.src.length && /[a-zA-Z0-9_.:-]/.test(c.src[c.pos])) {
    c.pos++;
  }
  return c.src.slice(start, c.pos);
}

function readBalancedBraces(c: ParseCursor): string {
  // c.src[c.pos] === '{'
  c.pos++; // skip opening '{'
  let depth = 1;
  let out = '';
  let quote: string | null = null;
  while (c.pos < c.src.length && depth > 0) {
    const ch = c.src[c.pos];
    if (quote) {
      if (ch === '\\' && c.pos + 1 < c.src.length) {
        out += ch + c.src[c.pos + 1];
        c.pos += 2;
        continue;
      }
      if (ch === quote) quote = null;
      out += ch;
      c.pos++;
      continue;
    }
    if (ch === '"' || ch === "'") {
      quote = ch;
      out += ch;
      c.pos++;
      continue;
    }
    if (ch === '{') {
      depth++;
      out += ch;
      c.pos++;
      continue;
    }
    if (ch === '}') {
      depth--;
      if (depth === 0) {
        c.pos++;
        break;
      }
      out += ch;
      c.pos++;
      continue;
    }
    out += ch;
    c.pos++;
  }
  if (depth !== 0) {
    throw new Error('Unclosed "{" expression in widget markup.');
  }
  return out;
}

function readQuotedString(c: ParseCursor): string {
  const quote = c.src[c.pos];
  c.pos++;
  let out = '';
  while (c.pos < c.src.length) {
    const ch = c.src[c.pos];
    if (ch === '\\' && c.pos + 1 < c.src.length) {
      const next = c.src[c.pos + 1];
      if (next === 'n') out += '\n';
      else if (next === 't') out += '\t';
      else out += next;
      c.pos += 2;
      continue;
    }
    if (ch === quote) {
      c.pos++;
      return out;
    }
    out += ch;
    c.pos++;
  }
  throw new Error(`Unclosed string literal starting with ${quote}.`);
}

function parseAttributes(c: ParseCursor): Record<string, WidgetPropValue> {
  const props: Record<string, WidgetPropValue> = {};
  while (c.pos < c.src.length) {
    skipWhitespace(c);
    if (
      c.pos >= c.src.length ||
      c.src[c.pos] === '>' ||
      c.src.slice(c.pos, c.pos + 2) === '/>'
    ) {
      break;
    }
    const key = readIdentifier(c);
    if (!key) {
      throw new Error(`Unexpected character "${c.src[c.pos]}" inside tag attributes.`);
    }
    skipWhitespace(c);
    if (c.src[c.pos] !== '=') {
      props[key] = true;
      continue;
    }
    c.pos++; // skip '='
    skipWhitespace(c);
    const valStart = c.src[c.pos];
    if (valStart === '"' || valStart === "'") {
      props[key] = readQuotedString(c);
    } else if (valStart === '{') {
      const expr = readBalancedBraces(c).trim();
      props[key] = { __expr: expr };
    } else {
      const token = readIdentifier(c);
      if (token === 'true') props[key] = true;
      else if (token === 'false') props[key] = false;
      else if (/^-?\d+(\.\d+)?$/.test(token)) props[key] = Number(token);
      else props[key] = token;
    }
  }
  return props;
}

function parseNodes(c: ParseCursor, closingTag?: string, depth = 0): WidgetNode[] {
  if (depth > 25) {
    throw new Error('Widget nesting depth exceeds maximum allowed level (25).');
  }
  const nodes: WidgetNode[] = [];
  while (c.pos < c.src.length) {
    if (closingTag && c.src.slice(c.pos, c.pos + 2) === '</') {
      const savePos = c.pos;
      c.pos += 2;
      const endTag = readIdentifier(c);
      skipWhitespace(c);
      if (c.src[c.pos] !== '>') {
        throw new Error(`Malformed closing tag </${endTag}.`);
      }
      c.pos++;
      if (endTag !== closingTag) {
        c.pos = savePos;
        throw new Error(`Expected </${closingTag}> but found </${endTag}>.`);
      }
      return nodes;
    }

    if (c.src[c.pos] === '<') {
      if (c.src.slice(c.pos, c.pos + 2) === '</') {
        throw new Error('Unexpected closing tag without matching opening tag.');
      }
      c.pos++; // skip '<'
      const tagName = readIdentifier(c);
      if (!tagName) {
        throw new Error('Expected component name after "<".');
      }
      if (!ALLOWED_WIDGET_COMPONENTS.has(tagName)) {
        throw new Error(
          `Unsupported component <${tagName}>. Allowed components: ${Array.from(ALLOWED_WIDGET_COMPONENTS).join(', ')}.`
        );
      }
      const props = parseAttributes(c);
      skipWhitespace(c);
      if (c.src.slice(c.pos, c.pos + 2) === '/>') {
        c.pos += 2;
        nodes.push({ type: tagName, props, children: [] });
        continue;
      }
      if (c.src[c.pos] === '>') {
        c.pos++;
        const children = parseNodes(c, tagName, depth + 1);
        nodes.push({ type: tagName, props, children });
        continue;
      }
      throw new Error(`Expected ">" or "/>" to close <${tagName}>.`);
    }

    // Text node until next '<'
    const textStart = c.pos;
    while (c.pos < c.src.length && c.src[c.pos] !== '<') {
      c.pos++;
    }
    const rawText = c.src.slice(textStart, c.pos);
    const trimmed = rawText.replace(/\s+/g, ' ').trim();
    if (trimmed) {
      nodes.push({
        type: '__text__',
        props: {},
        children: [],
        text: trimmed,
      });
    }
  }

  if (closingTag) {
    throw new Error(`Unclosed <${closingTag}> tag.`);
  }
  return nodes;
}

export function parseWidgetDsl(code: string): WidgetParseResult {
  const cleaned = stripComments(String(code || '')).trim();
  if (!cleaned) {
    return { nodes: [], error: 'Widget template code is empty.' };
  }
  try {
    const cursor: ParseCursor = { src: cleaned, pos: 0 };
    const nodes = parseNodes(cursor);
    if (nodes.length === 0) {
      return { nodes: [], error: 'No widget components found in template.' };
    }
    return { nodes, error: null };
  } catch (err) {
    return {
      nodes: [],
      error: err instanceof Error ? err.message : 'Unable to parse widget code.',
    };
  }
}
