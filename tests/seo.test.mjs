import assert from 'node:assert/strict';
import test from 'node:test';
import { entryData, loadCatalog } from '../site/src/catalog.mjs';
import { ratePages } from '../site/src/rate/pages.mjs';
import { describe, href, layout, SITE } from '../site/src/lib.mjs';

const head = (lang, slug, extra = {}) => layout({ lang, slug, title: 'Title', description: 'Plain description',
  body: '', ...extra }).split('</head>')[0];
const json = (html) => JSON.parse(html.match(/<script type="application\/ld\+json">([^<]+)<\/script>/)[1]);

test('both language versions point to themselves, to each other and to the Chinese default', () => {
  for (const lang of ['zh', 'en']) {
    const html = head(lang, 'reference');
    assert.ok(html.includes(`rel="canonical" href="${SITE + href(lang, 'reference')}"`));
    for (const [tag, target] of [['en', '/en/reference'], ['zh-CN', '/reference'], ['x-default', '/reference']]) {
      assert.ok(html.includes(`hreflang="${tag}" href="${SITE + target}"`));
    }
    const lobby = json(head(lang, ''))['@graph'].find((node) => node['@type'] === 'WebSite');
    assert.equal(lobby.url, SITE + '/');
    assert.deepEqual(lobby.inLanguage, ['zh-CN', 'en']);
    const error = head(lang, '', { notFound: true });
    assert.match(error, /name="robots" content="noindex"/);
    assert.doesNotMatch(error, /rel="canonical"|hreflang=|og:url|application\/ld\+json/);
  }
});

test('catalogue entities share identifiers across languages and keep recorded titles and makers', () => {
  for (const kind of ['book', 'album']) {
    const ref = { title: { orig: 'Atlas <A>', en: 'Atlas <A>', zh: '图集' }, lang: 'en',
      [kind === 'album' ? 'artist' : 'author']: { en: 'The Collective', zh: '创作团体' } };
    const e = { kind, id: 'example', slug: 'atlas', ref };
    const slug = (kind === 'book' ? 'books/' : 'music/') + e.slug;
    for (const lang of ['zh', 'en']) {
      const html = head(lang, slug, { entity: entryData(lang, e) });
      const entity = json(html);
      assert.equal(entity['@type'], kind === 'book' ? 'Book' : 'MusicAlbum');
      assert.equal(entity['@id'], SITE + '/' + slug + '#entry');
      assert.equal(entity.mainEntityOfPage, SITE + href(lang, slug));
      assert.equal(entity.name, ref.title[lang]);
      assert.equal(entity[kind === 'album' ? 'byArtist' : 'author'].name, ref[kind === 'album' ? 'artist' : 'author'][lang]);
    }
    delete e.ref.author;
    if (kind === 'book') assert.equal(entryData('en', e).author, undefined);
  }
});

test('descriptions prefer a whole sentence and keep mixed Chinese text and supplementary characters intact', () => {
  assert.equal(describe('Short sentence. ' + 'long '.repeat(45)), 'Short sentence.');
  const clipped = describe('API ' + '书'.repeat(84) + '𠀀' + '目'.repeat(15));
  assert.equal([...clipped].length, 90);
  assert.ok(clipped.endsWith('𠀀…'));
  assert.ok(clipped.isWellFormed());
});

test('books published under the same English title have distinguishable page titles', () => {
  const cat = loadCatalog('.', { works: [] });
  const pages = ratePages({ cat });
  const title = (slug) => pages.find((p) => p.slug === 'books/' + slug).title('en');
  assert.match(title('herodotus-histories'), /Herodotus/);
  assert.match(title('polybius-histories'), /Polybius/);
});
