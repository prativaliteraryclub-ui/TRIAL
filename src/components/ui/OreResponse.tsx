import { useMemo, useState } from 'react';
import { Check, Copy } from 'lucide-react';

interface Block {
  type: 'heading' | 'paragraph' | 'bullets' | 'numbered' | 'code';
  content: string;
  lang?: string;
  items?: string[];
}

function parseMarkdownBlocks(text: string): Block[] {
  const blocks: Block[] = [];
  const lines = text.replace(/\r\n/g, '\n').split('\n');
  let i = 0;

  while (i < lines.length) {
    const raw = lines[i];
    const trimmed = raw.trim();

    if (!trimmed) {
      i++;
      continue;
    }

    // Fenced code or formula block
    if (trimmed.startsWith('```')) {
      const lang = trimmed.slice(3).trim() || 'formula';
      const codeLines: string[] = [];
      i++;
      while (i < lines.length && !lines[i].trim().startsWith('```')) {
        codeLines.push(lines[i]);
        i++;
      }
      if (i < lines.length) i++;
      blocks.push({ type: 'code', lang, content: codeLines.join('\n') });
      continue;
    }

    // Heading
    if (/^#{1,3}\s+/.test(trimmed)) {
      blocks.push({
        type: 'heading',
        content: trimmed.replace(/^#{1,3}\s+/, ''),
      });
      i++;
      continue;
    }

    // Bullet list
    if (/^[-*]\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^[-*]\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^[-*]\s+/, ''));
        i++;
      }
      blocks.push({ type: 'bullets', content: '', items });
      continue;
    }

    // Numbered list
    if (/^\d+\.\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^\d+\.\s+/, ''));
        i++;
      }
      blocks.push({ type: 'numbered', content: '', items });
      continue;
    }

    // Paragraph
    const paraLines: string[] = [];
    while (
      i < lines.length &&
      lines[i].trim() !== '' &&
      !lines[i].trim().startsWith('```') &&
      !/^#{1,3}\s+/.test(lines[i].trim()) &&
      !/^[-*]\s+/.test(lines[i].trim()) &&
      !/^\d+\.\s+/.test(lines[i].trim())
    ) {
      paraLines.push(lines[i].trim());
      i++;
    }
    blocks.push({ type: 'paragraph', content: paraLines.join(' ') });
  }

  return blocks;
}

function renderInline(text: string): React.ReactNode[] {
  const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return (
        <strong key={idx} className="font-semibold text-[#252422] dark:text-[#F3F0EA]">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith('`') && part.endsWith('`')) {
      return (
        <code
          key={idx}
          className="px-1.5 py-0.5 rounded bg-[#F2EDE6] dark:bg-[#2C2824] font-mono text-[12.5px] text-[#C65D38] dark:text-[#D4724F]"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    return <span key={idx}>{part}</span>;
  });
}

function CodeBlock({ content, lang }: { content: string; lang?: string }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    void navigator.clipboard?.writeText(content).then(() => {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    });
  };

  return (
    <div className="my-2.5 rounded-xl border border-[#E8E5DF] dark:border-[#33302B] bg-[#F4F2ED] dark:bg-[#1E1C1A] overflow-hidden">
      <div className="flex items-center justify-between px-3.5 py-1.5 border-b border-[#E8E5DF] dark:border-[#33302B] text-[11px] text-[#77746F] dark:text-[#A49E95]">
        <span className="font-mono uppercase tracking-wider">{lang || 'formula'}</span>
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-1 hover:text-[#252422] dark:hover:text-[#F3F0EA] transition-colors cursor-pointer"
        >
          {copied ? <Check className="w-3 h-3 text-[#24573E]" /> : <Copy className="w-3 h-3" />}
          <span>{copied ? 'Copied' : 'Copy'}</span>
        </button>
      </div>
      <pre className="px-3.5 py-2.5 overflow-x-auto text-[12.5px] font-mono leading-[1.6] text-[#252422] dark:text-[#EAE4DC]">
        <code>{content}</code>
      </pre>
    </div>
  );
}

export function OreResponseContent({
  text,
  error = false,
  isStreaming = false,
}: {
  text: string;
  error?: boolean;
  isStreaming?: boolean;
}) {
  const blocks = useMemo(() => parseMarkdownBlocks(text), [text]);

  if (error) {
    return (
      <p className="text-[14.5px] leading-[1.6] text-[#A33B2E] dark:text-[#E8A48C]">
        {text}
      </p>
    );
  }

  return (
    <div className="space-y-2.5 text-[14.5px] sm:text-[15px] font-normal leading-[1.62] text-[#292724] dark:text-[#EAE4DC]">
      {blocks.map((block, idx) => {
        if (block.type === 'heading') {
          return (
            <h4
              key={idx}
              className="pt-1.5 text-[13px] font-semibold tracking-[-0.01em] text-[#252422] dark:text-[#F3F0EA] transition-opacity duration-200"
            >
              {renderInline(block.content)}
            </h4>
          );
        }
        if (block.type === 'bullets' && block.items) {
          return (
            <ul key={idx} className="space-y-1 pl-4 list-disc marker:text-[#B77958]">
              {block.items.map((item, iIdx) => (
                <li key={iIdx}>{renderInline(item)}</li>
              ))}
            </ul>
          );
        }
        if (block.type === 'numbered' && block.items) {
          return (
            <ol key={idx} className="space-y-1 pl-4 list-decimal marker:text-[#77746F]">
              {block.items.map((item, iIdx) => (
                <li key={iIdx}>{renderInline(item)}</li>
              ))}
            </ol>
          );
        }
        if (block.type === 'code') {
          return <CodeBlock key={idx} content={block.content} lang={block.lang} />;
        }
        return (
          <p key={idx} className="transition-opacity duration-200">
            {renderInline(block.content)}
          </p>
        );
      })}
      {isStreaming && (
        <span
          aria-hidden="true"
          className="inline-block w-1.5 h-3.5 align-middle ml-1 rounded-[1px] bg-[#C65D38]/75 animate-pulse motion-reduce:hidden"
        />
      )}
    </div>
  );
}
