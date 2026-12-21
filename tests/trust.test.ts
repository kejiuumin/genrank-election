import { describe, expect, it } from 'vitest';
import { resultOf } from '../src/election';
import { evidenceOf } from '../src/trust';
import { district, MODELS, st } from './fixtures';

const cite = (domain: string, type = 'portal') => ({ domain, title: domain, url: `https://${domain}/x`, type });

describe('근거가 서로 다른가', () => {
  // gpt·go·na가 a를 1위, claude는 b
  const d = district([st('gpt', 'a>b'), st('go', 'a>b'), st('na', 'a'), st('claude', 'b>a')]);
  const r = resultOf(d, MODELS);
  const detail = {
    slug: d.slug,
    week: d.week,
    stations: {
      gpt: { text: '', citations: [cite('blog.naver.com'), cite('x.com', 'social'), cite('blog.naver.com')] },
      go: { text: '', citations: [cite('blog.naver.com'), cite('y.kr', 'media')] },
      na: { text: '', citations: [] },
      claude: { text: '', citations: [cite('z.com')] },
    },
  };
  const e = evidenceOf(r, detail);
  it('당선자를 1위로 꼽은 AI만 본다', () => expect(e.backers.sort()).toEqual(['go', 'gpt', 'na']));
  it('같은 사이트는 한 번만 세고, 2곳 이상이 함께 본 사이트를 찾는다', () => {
    expect(e.domains).toBe(3);
    expect(e.shared).toEqual([{ domain: 'blog.naver.com', by: 2 }]);
  });
  it('출처 없이 답한 AI를 따로 적는다', () => expect(e.noCite).toEqual(['na']));
});
