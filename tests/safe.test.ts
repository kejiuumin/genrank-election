import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { createElement } from 'react';
import { safeUrl } from '../src/safe';
import { Answer } from '../src/views/Answer';
// @ts-expect-error 스크립트는 JS
import { lighten } from '../scripts/split.mjs';

describe('safeUrl', () => {
  it('http·https만 통과', () => {
    expect(safeUrl('https://blog.naver.com/a')).toBe('https://blog.naver.com/a');
    expect(safeUrl('javascript:alert(1)')).toBeUndefined();
    expect(safeUrl(' JaVaScRiPt:alert(1)')).toBeUndefined();
    expect(safeUrl('data:text/html,<script>')).toBeUndefined();
    expect(safeUrl('/상대경로')).toBeUndefined();
    expect(safeUrl(null)).toBeUndefined();
  });
});

describe('답변 원문 렌더링', () => {
  const html = (text: string) => renderToStaticMarkup(createElement(Answer, { text, ballot: [], names: {} }));
  it('HTML 태그는 실행하지 않고 글자로 둔다', () => {
    const out = html('<script>alert(1)</script><img src=x onerror=alert(1)>');
    expect(out).not.toContain('<script');
    expect(out).not.toContain('<img');
  });
  it('javascript: 링크는 링크로 만들지 않는다', () => {
    const out = html('[눌러](javascript:alert(1))');
    expect(out).not.toContain('javascript:');
    expect(out).not.toContain('<a');
  });
  it('마크다운 이미지는 불러오지 않는다', () => expect(html('![x](https://evil.example/t.png)')).not.toContain('<img'));
  it('정상 링크는 새 창 + noopener', () => expect(html('[출처](https://example.com)')).toContain('rel="noreferrer noopener nofollow"'));
});

describe('수집 단계 정화', () => {
  it('출처 주소가 http(s)가 아니면 지운다', () => {
    const { details } = lighten({
      week: 'w',
      districts: [{ slug: 's', week: 'w', names: {}, previous: null, stations: [{ model: 'm', status: 'ok', ballot: [], text: 'x', citations: [{ domain: 'a', url: 'javascript:alert(1)' }, { domain: 'b', url: 'https://b.com/' }] }] }],
    });
    expect(details[0].stations.m.citations.map((c: { url: string | null }) => c.url)).toEqual([null, 'https://b.com/']);
  });
});
