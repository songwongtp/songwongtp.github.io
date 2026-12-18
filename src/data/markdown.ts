import MarkdownIt from 'markdown-it';

const markdown = new MarkdownIt({ html: false, linkify: true });
markdown.core.ruler.push('heading-ids', state => {
  const used = new Set<string>();
  for (const [index, token] of state.tokens.entries()) {
    if (token.type !== 'heading_open') continue;
    const label = state.tokens[index + 1]?.content ?? '';
    const base = label.toLowerCase().normalize('NFKD').replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '') || 'heading';
    let slug = base;
    for (let suffix = 2; used.has(slug); suffix++) slug = base + '-' + suffix;
    used.add(slug);
    token.attrSet('id', slug);
  }
});

export function renderMarkdownSections(value: string) {
  const env = {};
  const tokens = markdown.parse(value, env);
  const isSection = (index: number) => tokens[index]?.type === 'heading_open' && tokens[index].tag === 'h2' && tokens[index].level === 0;
  const starts = tokens.flatMap((_, index) => index === 0 || isSection(index) ? [index] : []);
  const render = (start: number, end: number) => markdown.renderer.render(tokens.slice(start, end), markdown.options, env);
  return starts.map((start, index) => {
    const heading = isSection(start);
    const bodyStart = heading ? start + 3 : start;
    return {
      anchor: heading ? tokens[start].attrGet('id') : null,
      heading: heading ? render(start, bodyStart) : '',
      body: render(bodyStart, starts[index + 1] ?? tokens.length),
    };
  });
}

export function markdownTargets(value: string) {
  const tokens = markdown.parse(value, {});
  const anchors = tokens.filter(token => token.type === 'heading_open').map(token => token.attrGet('id')!);
  const links = tokens.flatMap(token => token.children ?? []).flatMap(token => {
    const target = token.type === 'link_open' ? token.attrGet('href') : token.type === 'image' ? token.attrGet('src') : null;
    return target ? [target] : [];
  });
  return { anchors, links };
}
