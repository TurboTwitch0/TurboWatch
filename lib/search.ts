import type { Creator, Post } from './model';

function normalize(value: string): string {
  return value.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
}

type SearchTerm = { value: string; scope: 'text' | 'username' | 'tag' };

function terms(query: string): SearchTerm[] {
  return normalize(query).trim().split(/[\s,]+/).map((term): SearchTerm => ({
    value: term.replace(/^[@#]+/, ''),
    scope: term.startsWith('@') ? 'username' : term.startsWith('#') ? 'tag' : 'text',
  })).filter(term => Boolean(term.value));
}

export function matchesCreator(creator: Creator, query: string): boolean {
  const text = normalize(`${creator.name} ${creator.username} ${creator.bio}`);
  const username = normalize(creator.username);
  return terms(query).every(term => {
    if (term.scope === 'username') return username.includes(term.value);
    // Hashtags describe posts; matching a biography would invent a tagged result.
    if (term.scope === 'tag') return false;
    return text.includes(term.value);
  });
}

export function matchesPost(post: Post, creator: Creator | undefined, query: string): boolean {
  const text = normalize(`${post.title} ${post.description} ${post.category} ${post.tags.join(' ')} ${creator?.name || ''} ${creator?.username || ''}`);
  const username = normalize(creator?.username || '');
  const tags = post.tags.map(normalize);
  return terms(query).every(term => {
    if (term.scope === 'username') return username.includes(term.value);
    if (term.scope === 'tag') return tags.some(tag => tag.includes(term.value));
    return text.includes(term.value);
  });
}
