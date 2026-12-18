import type { Publication } from './schema.ts';

export function citationAuthors(authors: string[]) {
  return authors.map((name, index) => {
    const names = name.split(' ');
    const surname = names.pop();
    const label = [...names.map(part => part[0] + '.'), surname].join(' ');
    const separator = index === 0 ? '' : index === authors.length - 1 ? (index === 1 ? ' and ' : ', and ') : ', ';
    return { name, label, separator };
  });
}

export function citationDetails(publication: Publication) {
  const year = publication.date.slice(0, 4);
  return year + (publication.locator ? ', ' + publication.locator : '') + '.';
}
