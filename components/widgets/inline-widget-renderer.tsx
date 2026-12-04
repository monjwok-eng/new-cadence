'use client';

import React, { useMemo, useState } from 'react';
import { CheckCircle2, ExternalLink, AlertCircle } from 'lucide-react';
import {
  interpolateText,
  parseWidgetDsl,
  resolveWidgetProp,
  sanitizeWidgetUrl,
  WidgetNode,
} from '@/lib/widget-dsl';

export interface WidgetActionEvent {
  type: 'send_message' | 'open_url' | 'submit';
  message?: string;
  url?: string;
  formValues?: Record<string, unknown>;
}

interface InlineWidgetRendererProps {
  code: string;
  data: Record<string, unknown>;
  theme?: 'light' | 'dark';
  accentColor?: string;
  onAction?: (event: WidgetActionEvent) => void;
  interactive?: boolean;
}

function renderInlineFormattedText(text: string, dark: boolean): React.ReactNode[] {
  const parts: React.ReactNode[] = [];
  const tokenRegex = /(\*\*[^*]+\*\*|`[^`]+`|\[[^\]]+\]\([^)]+\))/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let keyIdx = 0;

  while ((match = tokenRegex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      parts.push(text.slice(lastIndex, match.index));
    }
    const token = match[0];
    if (token.startsWith('**') && token.endsWith('**')) {
      parts.push(
        <strong
          key={`b_${keyIdx++}`}
          className={dark ? 'font-semibold text-white' : 'font-semibold text-slate-900'}
        >
          {token.slice(2, -2)}
        </strong>
      );
    } else if (token.startsWith('`') && token.endsWith('`')) {
      parts.push(
        <code
          key={`c_${keyIdx++}`}
          className={`px-1 py-0.5 rounded text-[11px] font-mono ${
            dark ? 'bg-zinc-800 text-zinc-200' : 'bg-slate-100 text-slate-800'
          }`}
        >
          {token.slice(1, -1)}
        </code>
      );
    } else if (token.startsWith('[')) {
      const linkMatch = token.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
      if (linkMatch) {
        const safeUrl = sanitizeWidgetUrl(linkMatch[2]);
        if (safeUrl) {
          parts.push(
            <a
              key={`a_${keyIdx++}`}
              href={safeUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="underline text-blue-600 hover:text-blue-700 font-medium"
            >
              {linkMatch[1]}
            </a>
          );
        } else {
          parts.push(linkMatch[1]);
        }
      } else {
        parts.push(token);
      }
    }
    lastIndex = match.index + token.length;
  }

  if (lastIndex < text.length) {
    parts.push(text.slice(lastIndex));
  }
  return parts;
}

function renderMarkdownBlocks(content: string, dark: boolean): React.ReactNode {
  const lines = content.split(/\r?\n/);
  const elements: React.ReactNode[] = [];
  let bulletBuffer: string[] = [];

  const flushBullets = (idx: number) => {
    if (bulletBuffer.length === 0) return;
    elements.push(
      <ul key={`ul_${idx}`} className="space-y-1 pl-4 list-disc">
        {bulletBuffer.map((item, bIdx) => (
          <li
            key={`li_${idx}_${bIdx}`}
            className={`text-[12.5px] leading-relaxed ${
              dark ? 'text-zinc-200' : 'text-slate-700'
            }`}
          >
            {renderInlineFormattedText(item, dark)}
          </li>
        ))}
      </ul>
    );
    bulletBuffer = [];
  };

  lines.forEach((rawLine, idx) => {
    const line = rawLine.trim();
    if (!line) {
      flushBullets(idx);
      return;
    }
    if (line.startsWith('- ') || line.startsWith('* ')) {
      bulletBuffer.push(line.slice(2).trim());
      return;
    }
    flushBullets(idx);
    if (line.startsWith('### ')) {
      elements.push(
        <h4
          key={`h3_${idx}`}
          className={`text-xs font-semibold ${dark ? 'text-white' : 'text-slate-900'}`}
        >
          {renderInlineFormattedText(line.slice(4), dark)}
        </h4>
      );
    } else if (line.startsWith('## ')) {
      elements.push(
        <h3
          key={`h2_${idx}`}
          className={`text-sm font-semibold ${dark ? 'text-white' : 'text-slate-900'}`}
        >
          {renderInlineFormattedText(line.slice(3), dark)}
        </h3>
      );
    } else {
      elements.push(
        <p
          key={`p_${idx}`}
          className={`text-[12.5px] leading-relaxed ${
            dark ? 'text-zinc-200' : 'text-slate-700'
          }`}
        >
          {renderInlineFormattedText(line, dark)}
        </p>
      );
    }
  });
  flushBullets(lines.length);

  return <div className="space-y-1.5">{elements}</div>;
}

function getTextFromChildren(
  children: WidgetNode[],
  data: Record<string, unknown>
): string {
  return children
    .filter((c) => c.type === '__text__' && c.text)
    .map((c) => interpolateText(c.text || '', data))
    .join(' ')
    .trim();
}

export function InlineWidgetRenderer({
  code,
  data,
  theme = 'light',
  accentColor = '#2563eb',
  onAction,
  interactive = true,
}: InlineWidgetRendererProps) {
  const dark = theme === 'dark';
  const parsed = useMemo(() => parseWidgetDsl(code), [code]);
  const [formValues, setFormValues] = useState<Record<string, string | boolean>>({});
  const [submittedNotice, setSubmittedNotice] = useState<string | null>(null);

  const mergedContext = useMemo<Record<string, unknown>>(
    () => ({
      ...data,
      ...formValues,
    }),
    [data, formValues]
  );

  if (parsed.error) {
    return (
      <div
        className={`rounded-xl border px-3.5 py-2.5 text-xs flex items-start gap-2 ${
          dark
            ? 'bg-red-950/40 border-red-900/60 text-red-200'
            : 'bg-red-50 border-red-200 text-red-700'
        }`}
      >
        <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
        <div>
          <p className="font-semibold">Widget syntax error</p>
          <p className="opacity-90 mt-0.5">{parsed.error}</p>
        </div>
      </div>
    );
  }

  const updateField = (name: string, val: string | boolean) => {
    setFormValues((prev) => ({ ...prev, [name]: val }));
  };

  const renderNode = (node: WidgetNode, key: string): React.ReactNode => {
    const p = (propName: string) => resolveWidgetProp(node.props[propName], mergedContext);

    switch (node.type) {
      case '__text__':
        return <span key={key}>{interpolateText(node.text || '', mergedContext)}</span>;

      case 'Card': {
        const cardThemeProp = p('theme');
        const isCardDark = cardThemeProp === 'dark' ? true : cardThemeProp === 'light' ? false : dark;
        return (
          <div
            key={key}
            className={`w-full rounded-2xl border p-3.5 shadow-sm space-y-3 ${
              isCardDark
                ? 'bg-zinc-900 border-zinc-800 text-zinc-100'
                : 'bg-white border-slate-200/90 text-slate-900'
            }`}
          >
            {node.children.map((child, idx) => renderNode(child, `${key}_${idx}`))}
          </div>
        );
      }

      case 'Row': {
        const justify = String(p('justify') || 'start');
        const align = String(p('align') || 'stretch');
        const wrap = Boolean(p('wrap'));
        const gapVal = Number(p('gap') ?? 8);
        const justifyClass =
          justify === 'between'
            ? 'justify-between'
            : justify === 'center'
              ? 'justify-center'
              : justify === 'end'
                ? 'justify-end'
                : 'justify-start';
        const alignClass =
          align === 'center'
            ? 'items-center'
            : align === 'end'
              ? 'items-end'
              : align === 'baseline'
                ? 'items-baseline'
                : align === 'start'
                  ? 'items-start'
                  : 'items-stretch';

        return (
          <div
            key={key}
            className={`flex ${justifyClass} ${alignClass} ${wrap ? 'flex-wrap' : ''}`}
            style={{ gap: `${Number.isFinite(gapVal) ? gapVal : 8}px` }}
          >
            {node.children.map((child, idx) => renderNode(child, `${key}_${idx}`))}
          </div>
        );
      }

      case 'Col': {
        const align = String(p('align') || 'stretch');
        const gapVal = Number(p('gap') ?? 6);
        const alignClass =
          align === 'center'
            ? 'items-center'
            : align === 'end'
              ? 'items-end'
              : align === 'start'
                ? 'items-start'
                : 'items-stretch';
        return (
          <div
            key={key}
            className={`flex flex-col ${alignClass}`}
            style={{ gap: `${Number.isFinite(gapVal) ? gapVal : 6}px` }}
          >
            {node.children.map((child, idx) => renderNode(child, `${key}_${idx}`))}
          </div>
        );
      }

      case 'Title': {
        const value = String(p('value') ?? getTextFromChildren(node.children, mergedContext) ?? '');
        const size = String(p('size') || 'md');
        const sizeClass =
          size === 'lg'
            ? 'text-[15px] font-bold tracking-tight'
            : size === 'sm'
              ? 'text-[12.5px] font-semibold'
              : 'text-[13.5px] font-semibold';
        return (
          <h3 key={key} className={`${sizeClass} ${dark ? 'text-white' : 'text-slate-900'}`}>
            {value}
          </h3>
        );
      }

      case 'Text': {
        const value = String(p('value') ?? getTextFromChildren(node.children, mergedContext) ?? '');
        const size = String(p('size') || 'sm');
        const muted = Boolean(p('muted'));
        const weight = String(p('weight') || 'normal');
        const sizeClass =
          size === 'xs'
            ? 'text-[11.5px]'
            : size === 'lg'
              ? 'text-[14px]'
              : 'text-[12.5px]';
        const weightClass =
          weight === 'bold'
            ? 'font-bold'
            : weight === 'semibold'
              ? 'font-semibold'
              : weight === 'medium'
                ? 'font-medium'
                : 'font-normal';
        const colorClass = muted
          ? dark
            ? 'text-zinc-400'
            : 'text-slate-500'
          : dark
            ? 'text-zinc-200'
            : 'text-slate-700';
        return (
          <p key={key} className={`${sizeClass} ${weightClass} ${colorClass} leading-snug`}>
            {value}
          </p>
        );
      }

      case 'Markdown': {
        const content = String(
          p('content') ?? p('value') ?? getTextFromChildren(node.children, mergedContext) ?? ''
        );
        return <div key={key}>{renderMarkdownBlocks(content, dark)}</div>;
      }

      case 'Badge': {
        const label = String(p('label') ?? p('value') ?? getTextFromChildren(node.children, mergedContext) ?? '');
        const variant = String(p('variant') || 'default');
        const badgeStyles: Record<string, string> = {
          success: dark
            ? 'bg-emerald-950/70 text-emerald-300 border-emerald-800/70'
            : 'bg-emerald-50 text-emerald-700 border-emerald-200',
          warning: dark
            ? 'bg-amber-950/70 text-amber-300 border-amber-800/70'
            : 'bg-amber-50 text-amber-700 border-amber-200',
          error: dark
            ? 'bg-red-950/70 text-red-300 border-red-800/70'
            : 'bg-red-50 text-red-700 border-red-200',
          info: dark
            ? 'bg-blue-950/70 text-blue-300 border-blue-800/70'
            : 'bg-blue-50 text-blue-700 border-blue-200',
          default: dark
            ? 'bg-zinc-800 text-zinc-200 border-zinc-700'
            : 'bg-slate-100 text-slate-700 border-slate-200',
        };
        const styleClass = badgeStyles[variant] || badgeStyles.default;
        return (
          <span
            key={key}
            className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10.5px] font-medium border shrink-0 ${styleClass}`}
          >
            {label}
          </span>
        );
      }

      case 'Image': {
        const safeSrc = sanitizeWidgetUrl(p('src'));
        const alt = String(p('alt') || 'Widget image');
        if (!safeSrc) return null;
        return (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            key={key}
            src={safeSrc}
            alt={alt}
            className="w-full max-h-48 object-cover rounded-xl border border-slate-200/80"
          />
        );
      }

      case 'Divider':
        return (
          <hr
            key={key}
            className={dark ? 'border-zinc-800 my-1' : 'border-slate-100 my-1'}
          />
        );

      case 'Spacer': {
        const size = Number(p('size') ?? 8);
        return (
          <div
            key={key}
            style={{ height: `${Number.isFinite(size) ? Math.min(64, Math.max(2, size)) : 8}px` }}
          />
        );
      }

      case 'Table': {
        const rawColumns = p('columns');
        const rawRows = p('rows');
        const rows = Array.isArray(rawRows) ? rawRows : [];
        let cols: string[] = [];
        if (typeof rawColumns === 'string' && rawColumns.trim()) {
          cols = rawColumns.split(',').map((c) => c.trim()).filter(Boolean);
        } else if (Array.isArray(rawColumns)) {
          cols = rawColumns.map((c) => String(c));
        } else if (rows.length > 0 && typeof rows[0] === 'object' && rows[0] !== null) {
          cols = Object.keys(rows[0] as Record<string, unknown>);
        }

        if (cols.length === 0 && rows.length === 0) {
          return null;
        }

        return (
          <div
            key={key}
            className={`overflow-x-auto rounded-xl border ${
              dark ? 'border-zinc-800 bg-zinc-950/60' : 'border-slate-200 bg-slate-50/40'
            }`}
          >
            <table className="w-full text-left border-collapse text-[11.5px]">
              {cols.length > 0 && (
                <thead>
                  <tr className={dark ? 'border-b border-zinc-800 text-zinc-400' : 'border-b border-slate-200 text-slate-500'}>
                    {cols.map((col, cIdx) => (
                      <th key={`th_${cIdx}`} className="py-1.5 px-2.5 font-semibold">
                        {col}
                      </th>
                    ))}
                  </tr>
                </thead>
              )}
              <tbody>
                {rows.slice(0, 12).map((row, rIdx) => {
                  const rowObj =
                    row && typeof row === 'object' && !Array.isArray(row)
                      ? (row as Record<string, unknown>)
                      : null;
                  const rowArr = Array.isArray(row) ? row : null;
                  return (
                    <tr
                      key={`tr_${rIdx}`}
                      className={
                        rIdx < rows.length - 1
                          ? dark
                            ? 'border-b border-zinc-800/70'
                            : 'border-b border-slate-100'
                          : ''
                      }
                    >
                      {cols.map((col, cIdx) => {
                        const cellVal = rowObj
                          ? rowObj[col] ?? rowObj[col.toLowerCase()] ?? ''
                          : rowArr
                            ? rowArr[cIdx] ?? ''
                            : '';
                        return (
                          <td
                            key={`td_${rIdx}_${cIdx}`}
                            className={`py-1.5 px-2.5 ${
                              dark ? 'text-zinc-200' : 'text-slate-700'
                            }`}
                          >
                            {String(cellVal ?? '')}
                          </td>
                        );
                      })}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        );
      }

      case 'Form': {
        const submitMessageTemplate = String(p('onSubmitMessage') || '');
        const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
          e.preventDefault();
          if (!interactive) return;
          const formData = new FormData(e.currentTarget);
          const collected: Record<string, unknown> = { ...mergedContext };
          formData.forEach((value, fieldKey) => {
            collected[fieldKey] = value;
          });
          // Ensure checkbox boolean states are reflected
          Object.entries(formValues).forEach(([k, v]) => {
            collected[k] = v;
          });

          const message = submitMessageTemplate
            ? interpolateText(submitMessageTemplate, collected)
            : `Submitted form: ${Object.entries(formValues)
                .map(([k, v]) => `${k}=${String(v)}`)
                .join(', ')}`;

          setSubmittedNotice('Submitted');
          onAction?.({
            type: 'submit',
            message,
            formValues: collected,
          });
        };

        return (
          <form key={key} onSubmit={handleSubmit} className="space-y-2.5">
            {node.children.map((child, idx) => renderNode(child, `${key}_${idx}`))}
            {submittedNotice && (
              <div
                className={`flex items-center gap-1.5 text-[11px] font-medium px-2.5 py-1.5 rounded-lg border ${
                  dark
                    ? 'bg-emerald-950/60 border-emerald-800 text-emerald-300'
                    : 'bg-emerald-50 border-emerald-200 text-emerald-700'
                }`}
              >
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                <span>Sent to assistant</span>
              </div>
            )}
          </form>
        );
      }

      case 'Input': {
        const name = String(p('name') || `input_${key}`);
        const label = p('label') ? String(p('label')) : '';
        const placeholder = p('placeholder') ? String(p('placeholder')) : '';
        const inputType = String(p('type') || 'text');
        const required = Boolean(p('required'));
        const defaultVal = p('defaultValue') !== undefined ? String(p('defaultValue')) : '';
        const val =
          formValues[name] !== undefined ? String(formValues[name]) : defaultVal;

        return (
          <div key={key} className="space-y-1 flex-1 min-w-0">
            {label && (
              <label
                className={`block text-[11px] font-medium ${
                  dark ? 'text-zinc-300' : 'text-slate-700'
                }`}
              >
                {label}
                {required && <span className="text-red-500 ml-0.5">*</span>}
              </label>
            )}
            <input
              name={name}
              type={inputType}
              required={required}
              placeholder={placeholder}
              value={val}
              onChange={(e) => updateField(name, e.target.value)}
              className={`w-full rounded-lg border px-2.5 py-1.5 text-xs outline-none transition-colors ${
                dark
                  ? 'bg-zinc-950 border-zinc-700 text-white placeholder:text-zinc-500 focus:border-blue-500'
                  : 'bg-white border-slate-200 text-slate-900 placeholder:text-slate-400 focus:border-blue-500'
              }`}
            />
          </div>
        );
      }

      case 'Textarea': {
        const name = String(p('name') || `textarea_${key}`);
        const label = p('label') ? String(p('label')) : '';
        const placeholder = p('placeholder') ? String(p('placeholder')) : '';
        const required = Boolean(p('required'));
        const rows = Number(p('rows') ?? 3);
        const defaultVal = p('defaultValue') !== undefined ? String(p('defaultValue')) : '';
        const val =
          formValues[name] !== undefined ? String(formValues[name]) : defaultVal;

        return (
          <div key={key} className="space-y-1">
            {label && (
              <label
                className={`block text-[11px] font-medium ${
                  dark ? 'text-zinc-300' : 'text-slate-700'
                }`}
              >
                {label}
                {required && <span className="text-red-500 ml-0.5">*</span>}
              </label>
            )}
            <textarea
              name={name}
              required={required}
              rows={Number.isFinite(rows) ? Math.min(8, Math.max(2, rows)) : 3}
              placeholder={placeholder}
              value={val}
              onChange={(e) => updateField(name, e.target.value)}
              className={`w-full rounded-lg border px-2.5 py-1.5 text-xs outline-none transition-colors resize-none ${
                dark
                  ? 'bg-zinc-950 border-zinc-700 text-white placeholder:text-zinc-500 focus:border-blue-500'
                  : 'bg-white border-slate-200 text-slate-900 placeholder:text-slate-400 focus:border-blue-500'
              }`}
            />
          </div>
        );
      }

      case 'Select': {
        const name = String(p('name') || `select_${key}`);
        const label = p('label') ? String(p('label')) : '';
        const required = Boolean(p('required'));
        const defaultVal = p('defaultValue') !== undefined ? String(p('defaultValue')) : '';
        const options = node.children.filter((c) => c.type === 'Option');
        const firstOptVal = options[0]
          ? String(resolveWidgetProp(options[0].props.value, mergedContext) ?? '')
          : '';
        const val =
          formValues[name] !== undefined
            ? String(formValues[name])
            : defaultVal || firstOptVal;

        return (
          <div key={key} className="space-y-1 flex-1 min-w-0">
            {label && (
              <label
                className={`block text-[11px] font-medium ${
                  dark ? 'text-zinc-300' : 'text-slate-700'
                }`}
              >
                {label}
                {required && <span className="text-red-500 ml-0.5">*</span>}
              </label>
            )}
            <select
              name={name}
              required={required}
              value={val}
              onChange={(e) => updateField(name, e.target.value)}
              className={`w-full rounded-lg border px-2.5 py-1.5 text-xs outline-none transition-colors ${
                dark
                  ? 'bg-zinc-950 border-zinc-700 text-white focus:border-blue-500'
                  : 'bg-white border-slate-200 text-slate-900 focus:border-blue-500'
              }`}
            >
              {options.map((opt, idx) => {
                const optValue = String(
                  resolveWidgetProp(opt.props.value, mergedContext) ?? ''
                );
                const optLabel = String(
                  resolveWidgetProp(opt.props.label, mergedContext) ??
                    getTextFromChildren(opt.children, mergedContext) ??
                    optValue
                );
                return (
                  <option key={`${key}_opt_${idx}`} value={optValue}>
                    {optLabel}
                  </option>
                );
              })}
            </select>
          </div>
        );
      }

      case 'Checkbox': {
        const name = String(p('name') || `checkbox_${key}`);
        const label = String(p('label') || getTextFromChildren(node.children, mergedContext) || '');
        const checked =
          formValues[name] !== undefined ? Boolean(formValues[name]) : Boolean(p('defaultChecked'));
        return (
          <label
            key={key}
            className={`flex items-start gap-2 text-[11.5px] cursor-pointer select-none ${
              dark ? 'text-zinc-300' : 'text-slate-700'
            }`}
          >
            <input
              name={name}
              type="checkbox"
              checked={checked}
              onChange={(e) => updateField(name, e.target.checked)}
              className="mt-0.5 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
            />
            <span>{label}</span>
          </label>
        );
      }

      case 'DatePicker': {
        const name = String(p('name') || `date_${key}`);
        const label = p('label') ? String(p('label')) : '';
        const required = Boolean(p('required'));
        const defaultVal = p('defaultValue') !== undefined ? String(p('defaultValue')) : '';
        const val =
          formValues[name] !== undefined ? String(formValues[name]) : defaultVal;

        return (
          <div key={key} className="space-y-1 flex-1 min-w-0">
            {label && (
              <label
                className={`block text-[11px] font-medium ${
                  dark ? 'text-zinc-300' : 'text-slate-700'
                }`}
              >
                {label}
                {required && <span className="text-red-500 ml-0.5">*</span>}
              </label>
            )}
            <input
              name={name}
              type="date"
              required={required}
              value={val}
              onChange={(e) => updateField(name, e.target.value)}
              className={`w-full rounded-lg border px-2.5 py-1.5 text-xs outline-none transition-colors ${
                dark
                  ? 'bg-zinc-950 border-zinc-700 text-white focus:border-blue-500'
                  : 'bg-white border-slate-200 text-slate-900 focus:border-blue-500'
              }`}
            />
          </div>
        );
      }

      case 'Button': {
        const label = String(p('label') ?? getTextFromChildren(node.children, mergedContext) ?? 'Action');
        const variant = String(p('variant') || 'primary');
        const btnType = p('type') === 'submit' ? 'submit' : 'button';
        const actionType = String(p('action') || (btnType === 'submit' ? 'submit' : 'send_message'));
        const url = sanitizeWidgetUrl(p('url'));
        const message = String(p('message') ?? label);
        const fullWidth = Boolean(p('fullWidth'));

        const className =
          variant === 'secondary'
            ? dark
              ? 'bg-zinc-800 hover:bg-zinc-700 text-zinc-100 border border-zinc-700'
              : 'bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-200'
            : variant === 'outline'
              ? dark
                ? 'bg-transparent hover:bg-zinc-800 text-zinc-200 border border-zinc-700'
                : 'bg-white hover:bg-slate-50 text-slate-700 border border-slate-300'
              : 'text-white hover:opacity-95 border border-transparent shadow-xs';

        const inlineStyle =
          variant === 'primary' ? { backgroundColor: accentColor || '#2563eb' } : undefined;

        if (actionType === 'open_url' && url) {
          return (
            <a
              key={key}
              href={url}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => onAction?.({ type: 'open_url', url })}
              style={inlineStyle}
              className={`inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                fullWidth ? 'w-full flex-1' : 'shrink-0'
              } ${className}`}
            >
              <span>{label}</span>
              <ExternalLink className="w-3 h-3 opacity-80" />
            </a>
          );
        }

        return (
          <button
            key={key}
            type={btnType}
            style={inlineStyle}
            onClick={() => {
              if (!interactive || btnType === 'submit') return;
              onAction?.({
                type: 'send_message',
                message,
              });
            }}
            className={`inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all cursor-pointer ${
              fullWidth ? 'w-full flex-1' : 'shrink-0'
            } ${className}`}
          >
            <span>{label}</span>
          </button>
        );
      }

      case 'Option':
        return null;

      default:
        return null;
    }
  };

  return (
    <div className="w-full space-y-2">
      {parsed.nodes.map((node, idx) => renderNode(node, `root_${idx}`))}
    </div>
  );
}
