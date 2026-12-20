import Markdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import type { Candidate } from '../types';
import { safeUrl } from '../safe';

type Node = { type: string; value?: string; tagName?: string; properties?: Record<string, unknown>; children?: Node[] };

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** 답변 속 후보 이름에 형광펜을 칠하고, [1, 2] 같은 각주 번호를 작게 줄인다 */
function highlight(ballot: Candidate[], names: Record<string, string>) {
  const byName = new Map<string, number>();
  for (const c of ballot) {
    for (const n of [c.name, names[c.id]]) if (n && n.length > 1 && !byName.has(n.toLowerCase())) byName.set(n.toLowerCase(), c.rank);
  }
  const keys = [...byName.keys()].sort((a, b) => b.length - a.length).map(escape);
  const re = new RegExp(`(${[...keys, '\\[\\d+(?:,\\s*\\d+)*\\]'].join('|')})`, 'gi');
  const walk = (node: Node) => {
    if (!node.children) return;
    if (node.tagName === 'a' || node.tagName === 'code') return;
    node.children = node.children.flatMap((ch): Node[] => {
      if (ch.type !== 'text' || !ch.value) {
        walk(ch);
        return [ch];
      }
      return ch.value.split(re).filter(Boolean).map((part): Node => {
        if (/^\[\d/.test(part)) return { type: 'element', tagName: 'sup', properties: { className: ['fn'] }, children: [{ type: 'text', value: part }] };
        const rank = byName.get(part.toLowerCase());
        if (rank === undefined) return { type: 'text', value: part };
        return { type: 'element', tagName: 'mark', properties: { className: [rank === 1 ? 'm1' : 'mx'], title: `이 투표소 ${rank}위` }, children: [{ type: 'text', value: part }] };
      });
    });
  };
  return () => (tree: Node) => walk(tree);
}

export function Answer({ text, ballot, names }: { text: string; ballot: Candidate[]; names: Record<string, string> }) {
  const md = text.replace(/<\/?b>/g, '**');
  return (
    <div className="answer">
      <Markdown
        remarkPlugins={[remarkGfm]}
        rehypePlugins={[highlight(ballot, names)]}
        // 외부 답변이므로: HTML은 실행하지 않고(기본), 링크는 http(s)만, 이미지는 불러오지 않는다
        urlTransform={(url) => safeUrl(url) ?? ''}
        disallowedElements={['img']}
        unwrapDisallowed
        components={{
          a: ({ href, children }) =>
            safeUrl(href) ? (
              <a href={safeUrl(href)} target="_blank" rel="noreferrer noopener nofollow">
                {children}
              </a>
            ) : (
              <span>{children}</span>
            ),
        }}
      >
        {md}
      </Markdown>
    </div>
  );
}
