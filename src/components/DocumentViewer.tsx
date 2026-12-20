import { type ReactNode, useEffect, useState } from "react";
import { AlertTriangle, Download, FileText } from "lucide-react";
import { docUrl, type DocStatusLabel, type HardwareDocEntry } from "../hardware/docRegistry";

const STATUS_BADGE: Record<DocStatusLabel, string> = {
  "VERIFIED FROM DATASHEET": "bg-[var(--ul-ok-bg)] text-[var(--ul-ok)]",
  CALCULATED: "bg-ul-pill text-ul-accent",
  PROPOSED: "bg-[var(--ul-warn-bg)] text-[var(--ul-warn)]",
  "REQUIRES CONFIRMATION": "bg-[var(--ul-warn-bg)] text-[var(--ul-warn)]",
  "APPROVED FOR SIMULATION": "bg-[var(--ul-ok-bg)] text-[var(--ul-ok)]",
  "NOT APPROVED FOR POWER-UP": "bg-[var(--ul-err-bg)] text-[var(--ul-err)]",
  "PHYSICALLY TESTED": "bg-[var(--ul-ok-bg)] text-[var(--ul-ok)]",
};

/** Safe inline markdown renderer (bold, italic, inline code, links) without dangerouslySetInnerHTML. */
function renderInline(text: string): ReactNode[] {
  const out: ReactNode[] = [];
  const pattern = /(\*\*[^*]+\*\*|`[^`]+`|\*[^*\n]+\*|\[[^\]]+\]\([^)]+\))/g;
  let last = 0;
  let m: RegExpExecArray | null;
  let k = 0;
  while ((m = pattern.exec(text)) !== null) {
    if (m.index > last) out.push(text.slice(last, m.index));
    const tok = m[0];
    if (tok.startsWith("**")) {
      out.push(<strong key={k++} className="font-semibold text-[var(--ul-text-primary)]">{tok.slice(2, -2)}</strong>);
    } else if (tok.startsWith("`")) {
      out.push(
        <code key={k++} className="rounded bg-ul-well px-1 py-0.5 font-mono text-[11px] text-ul-accent">
          {tok.slice(1, -1)}
        </code>
      );
    } else if (tok.startsWith("*")) {
      out.push(<em key={k++} className="italic">{tok.slice(1, -1)}</em>);
    } else if (tok.startsWith("[")) {
      const lm = /^\[([^\]]+)\]\(([^)]+)\)$/.exec(tok);
      if (lm) {
        const href = lm[2];
        const safe = /^https?:\/\//i.test(href) || href.startsWith("#");
        out.push(
          safe ? (
            <a key={k++} href={href} className="text-ul-accent underline underline-offset-2" target="_blank" rel="noreferrer">
              {lm[1]}
            </a>
          ) : (
            <span key={k++} className="font-mono text-[11.5px] text-ul-accent">{lm[1]}</span>
          )
        );
      } else {
        out.push(tok);
      }
    }
    last = pattern.lastIndex;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

function splitTableRow(row: string): string[] {
  return row
    .trim()
    .replace(/^\|/, "")
    .replace(/\|$/, "")
    .split("|")
    .map((c) => c.trim());
}

/** Pure React block-level Markdown renderer (GFM tables, headings, code fences, blockquotes, lists, hr). */
function MarkdownBlocks({ source }: { source: string }) {
  const lines = source.replace(/\r\n/g, "\n").split("\n");
  const blocks: ReactNode[] = [];
  let i = 0;
  let key = 0;

  while (i < lines.length) {
    const line = lines[i];
    if (!line.trim()) {
      i++;
      continue;
    }

    // Fenced code block
    if (line.trim().startsWith("```")) {
      const codeLines: string[] = [];
      i++;
      while (i < lines.length && !lines[i].trim().startsWith("```")) {
        codeLines.push(lines[i]);
        i++;
      }
      i++;
      blocks.push(
        <pre key={key++} className="overflow-x-auto rounded-xl border border-ul-border bg-ul-well p-3.5 font-mono text-[11.5px] leading-relaxed text-[var(--ul-text-primary)]">
          <code>{codeLines.join("\n")}</code>
        </pre>
      );
      continue;
    }

    // Horizontal rule
    if (/^---+$/.test(line.trim())) {
      blocks.push(<hr key={key++} className="my-4 border-ul-border" />);
      i++;
      continue;
    }

    // Headings
    const hm = /^(#{1,4})\s+(.*)$/.exec(line);
    if (hm) {
      const level = hm[1].length;
      const cls =
        level === 1
          ? "mt-2 text-[20px] font-medium tracking-[-0.02em] text-[var(--ul-text-primary)]"
          : level === 2
            ? "mt-5 border-b border-ul-border/70 pb-1 text-[16px] font-medium text-[var(--ul-text-primary)]"
            : level === 3
              ? "mt-4 text-[14px] font-semibold text-[var(--ul-text-primary)]"
              : "mt-3 text-[13px] font-semibold text-[var(--ul-text-secondary)]";
      blocks.push(<div key={key++} role="heading" aria-level={level} className={cls}>{renderInline(hm[2])}</div>);
      i++;
      continue;
    }

    // Blockquote
    if (line.trim().startsWith(">")) {
      const qLines: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith(">")) {
        qLines.push(lines[i].replace(/^\s*>\s?/, ""));
        i++;
      }
      blocks.push(
        <blockquote key={key++} className="rounded-r-xl border-l-2 border-ul-accent bg-ul-well/65 px-3.5 py-2.5 text-[12.5px] leading-relaxed text-[var(--ul-text-secondary)]">
          {qLines.map((ql, qi) => (
            <p key={qi} className={qi > 0 ? "mt-1" : ""}>{renderInline(ql)}</p>
          ))}
        </blockquote>
      );
      continue;
    }

    // GFM Table
    if (line.includes("|") && i + 1 < lines.length && /^\s*\|?\s*:?-+/.test(lines[i + 1])) {
      const headers = splitTableRow(line);
      i += 2;
      const rows: string[][] = [];
      while (i < lines.length && lines[i].includes("|") && lines[i].trim() !== "") {
        rows.push(splitTableRow(lines[i]));
        i++;
      }
      blocks.push(
        <div key={key++} className="overflow-x-auto rounded-xl border border-ul-border">
          <table className="w-full min-w-[540px] text-left text-[11.5px]">
            <thead className="border-b border-ul-border bg-ul-well/70 text-[10.5px] uppercase tracking-wider text-[var(--ul-text-muted)]">
              <tr>
                {headers.map((h, hi) => (
                  <th key={hi} className="px-3 py-2 font-semibold">{renderInline(h)}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-ul-border/60">
              {rows.map((r, ri) => (
                <tr key={ri}>
                  {headers.map((_, ci) => (
                    <td key={ci} className="px-3 py-2 align-top text-[var(--ul-text-secondary)]">
                      {renderInline(r[ci] ?? "")}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
      continue;
    }

    // Unordered list
    if (/^\s*[-*]\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^\s*[-*]\s+/.test(lines[i])) {
        items.push(lines[i].replace(/^\s*[-*]\s+/, ""));
        i++;
      }
      blocks.push(
        <ul key={key++} className="list-disc space-y-1 pl-5 text-[12.5px] leading-relaxed text-[var(--ul-text-secondary)]">
          {items.map((it, ii) => (
            <li key={ii}>{renderInline(it)}</li>
          ))}
        </ul>
      );
      continue;
    }

    // Ordered list
    if (/^\s*\d+\.\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^\s*\d+\.\s+/.test(lines[i])) {
        items.push(lines[i].replace(/^\s*\d+\.\s+/, ""));
        i++;
      }
      blocks.push(
        <ol key={key++} className="list-decimal space-y-1 pl-5 text-[12.5px] leading-relaxed text-[var(--ul-text-secondary)]">
          {items.map((it, ii) => (
            <li key={ii}>{renderInline(it)}</li>
          ))}
        </ol>
      );
      continue;
    }

    // Paragraph
    const pLines: string[] = [];
    while (
      i < lines.length &&
      lines[i].trim() !== "" &&
      !lines[i].trim().startsWith("#") &&
      !lines[i].trim().startsWith("```") &&
      !lines[i].trim().startsWith(">") &&
      !/^\s*[-*]\s+/.test(lines[i]) &&
      !/^\s*\d+\.\s+/.test(lines[i]) &&
      !/^---+$/.test(lines[i].trim())
    ) {
      pLines.push(lines[i]);
      i++;
    }
    blocks.push(
      <p key={key++} className="text-[12.5px] leading-relaxed text-[var(--ul-text-secondary)]">
        {renderInline(pLines.join(" "))}
      </p>
    );
  }

  return <div className="space-y-3">{blocks}</div>;
}

interface DocumentViewerProps {
  entry: HardwareDocEntry;
}

export function DocumentViewer({ entry }: DocumentViewerProps) {
  const [content, setContent] = useState<string>("");
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const url = docUrl(entry);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    fetch(url)
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status} loading ${entry.relPath}`);
        return res.text();
      })
      .then((txt) => {
        if (!cancelled) {
          setContent(txt);
          setLoading(false);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : String(err));
          setLoading(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [url, entry.relPath]);

  return (
    <div className="ul-surface space-y-4 rounded-2xl p-5">
      {/* Header Metadata Bar */}
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-ul-border pb-3">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2 text-[14px] font-medium text-[var(--ul-text-primary)]">
            <FileText className="h-4 w-4 text-ul-accent" />
            <span>{entry.title}</span>
          </div>
          <div className="flex flex-wrap items-center gap-2 font-mono text-[10.5px] text-[var(--ul-text-muted)]">
            <span>{entry.revision}</span>
            <span>·</span>
            <span>{entry.date}</span>
            <span>·</span>
            <span>hardware-design/{entry.relPath}</span>
          </div>
          <div className="flex flex-wrap gap-1.5 pt-0.5">
            {entry.statuses.map((st) => (
              <span key={st} className={`rounded-full px-2 py-0.5 text-[9.5px] font-semibold ${STATUS_BADGE[st]}`}>
                {st}
              </span>
            ))}
          </div>
        </div>
        <a
          href={url}
          download={entry.relPath.split("/").pop()}
          className="ul-btn-pill flex items-center gap-1.5 rounded-full border border-ul-border px-3 py-1.5 text-[11.5px] text-[var(--ul-text-secondary)] hover:bg-ul-wash"
        >
          <Download className="h-3.5 w-3.5" />
          Download .md
        </a>
      </div>

      {entry.untestedWarning && (
        <div className="flex items-center gap-2 rounded-xl border border-[var(--ul-warn)]/30 bg-[var(--ul-warn-bg)] px-3 py-2 text-[11.5px] text-[var(--ul-warn)]">
          <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
          <span>Design documentation only — no physical assembly, oscilloscope trace, or acoustic range test has been executed.</span>
        </div>
      )}

      {loading ? (
        <div className="py-10 text-center text-[12.5px] text-[var(--ul-text-muted)]">Loading document…</div>
      ) : error ? (
        <div className="rounded-xl bg-[var(--ul-err-bg)] p-3 text-[12px] text-[var(--ul-err)]">
          Could not load document: {error}
        </div>
      ) : (
        <MarkdownBlocks source={content} />
      )}
    </div>
  );
}
