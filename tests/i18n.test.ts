import { describe, expect, it } from 'vitest';
import { STRINGS, t } from '../src/i18n/strings';
import { EVIDENCE, EARTH_MARS_ROWS } from '../src/data/evidence';
import type { ClaimTag } from '../src/data/evidence';

const ALLOWED_URLS = new Set([
  'https://www.jpl.nasa.gov/news/press_kits/insight/landing/facts/mars-at-a-glance/',
  'https://science.nasa.gov/mission/mars-2020-perseverance/science-instruments/',
  'https://eaps.mit.edu/news-impact/with-perseverance-and-a-little-moxie-mit-is-going-to-mars/',
  'https://pubmed.ncbi.nlm.nih.gov/19574385/',
  'https://www.jpl.nasa.gov/news/curiosity-rover-finds-biologically-useful-nitrogen-on-mars/',
  'https://doi.org/10.1515/opag-2019-0051',
  'https://ntrs.nasa.gov/citations/20040087941',
  'https://ntrs.nasa.gov/citations/19680005114',
  'https://science.nasa.gov/photojournal/a-water-ice-map-for-mars/',
  'https://ntrs.nasa.gov/citations/20060023362',
  'https://scixplorer.org/abs/1994EOSTr..75...33S/abstract',
  'https://www.esa.int/ga/articles/closed-loop-compartments',
  'https://www.undp.org/serbia/news/first-algae-air-purifier-serbia',
]);

const VALID_TAGS: ClaimTag[] = [
  'measured-mars',
  'earth-experiment',
  'assumption',
  'proposed',
];

describe('i18n strings', () => {
  it('hi and en have identical key sets', () => {
    expect(Object.keys(STRINGS.en).sort()).toEqual(
      Object.keys(STRINGS.hi).sort(),
    );
  });

  it('has a substantial dictionary (180-260 keys)', () => {
    const count = Object.keys(STRINGS.hi).length;
    expect(count).toBeGreaterThanOrEqual(180);
    expect(count).toBeLessThanOrEqual(260);
  });

  it('no empty strings in either language', () => {
    for (const lang of ['hi', 'en'] as const) {
      for (const [key, value] of Object.entries(STRINGS[lang])) {
        expect(value.trim(), `${lang}:${key}`).not.toBe('');
      }
    }
  });

  it('headline and main action are the exact Hindi strings', () => {
    expect(STRINGS.hi['app.title']).toBe(
      'क्या पेड़ अकेले गुंबद की ऑक्सीजन सँभाल सकते हैं?',
    );
    expect(STRINGS.hi['controls.runComparison']).toBe(
      'ऑक्सीजन मशीन बंद करें',
    );
  });

  it('Hindi strings actually contain Devanagari (except units)', () => {
    const devanagari = /[\u0900-\u097F]/;
    const unitOnly = new Set([
      'stats.ppm',
      'stats.kPa',
      'stats.kWh',
      'stats.kgPerSol',
    ]);
    for (const [key, value] of Object.entries(STRINGS.hi)) {
      if (unitOnly.has(key)) continue;
      expect(devanagari.test(value), `hi:${key}`).toBe(true);
    }
  });

  it('t() looks up both languages', () => {
    expect(t('hi', 'nav.experiment')).toBe(STRINGS.hi['nav.experiment']);
    expect(t('en', 'nav.experiment')).toBe(STRINGS.en['nav.experiment']);
    expect(t('hi', 'nav.experiment')).not.toBe(t('en', 'nav.experiment'));
  });

  it('t() interpolates {var} placeholders', () => {
    const out = t('en', 'explain.crew', {
      crew: 4,
      crewO2: '3.4',
      balance: '-1.2',
    });
    expect(out).toContain('4');
    expect(out).toContain('3.4');
    expect(out).toContain('-1.2');
    expect(out).not.toContain('{');
  });

  it('t() leaves unknown placeholders untouched', () => {
    const out = t('hi', 'explain.deficit', { deficit: '2.0' });
    expect(out).toContain('2.0');
    expect(out).toContain('{sols}');
  });
});

describe('evidence data', () => {
  it('has 16-20 items with unique ids', () => {
    expect(EVIDENCE.length).toBeGreaterThanOrEqual(16);
    expect(EVIDENCE.length).toBeLessThanOrEqual(20);
    const ids = EVIDENCE.map((item) => item.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('every item has a valid tag and an allowed https source URL', () => {
    for (const item of EVIDENCE) {
      expect(VALID_TAGS, item.id).toContain(item.tag);
      expect(item.sourceUrl.startsWith('https://'), item.id).toBe(true);
      expect(ALLOWED_URLS.has(item.sourceUrl), item.id).toBe(true);
      expect(item.sourceLabel.trim(), item.id).not.toBe('');
    }
  });

  it('every item is bilingual and non-empty', () => {
    for (const item of EVIDENCE) {
      for (const field of [
        item.titleHi,
        item.titleEn,
        item.bodyHi,
        item.bodyEn,
      ]) {
        expect(field.trim(), item.id).not.toBe('');
      }
      expect(/[\u0900-\u097F]/.test(item.titleHi), item.id).toBe(true);
      expect(/[\u0900-\u097F]/.test(item.bodyHi), item.id).toBe(true);
    }
  });

  it('covers all four claim tags', () => {
    const tags = new Set(EVIDENCE.map((item) => item.tag));
    for (const tag of VALID_TAGS) expect(tags.has(tag)).toBe(true);
  });
});

describe('earth vs mars rows', () => {
  it('has about 8 rows, bilingual and non-empty, with allowed URLs', () => {
    expect(EARTH_MARS_ROWS.length).toBeGreaterThanOrEqual(7);
    expect(EARTH_MARS_ROWS.length).toBeLessThanOrEqual(10);
    for (const row of EARTH_MARS_ROWS) {
      for (const field of [
        row.labelHi,
        row.labelEn,
        row.earthHi,
        row.earthEn,
        row.marsHi,
        row.marsEn,
      ]) {
        expect(field.trim(), row.labelEn).not.toBe('');
      }
      expect(VALID_TAGS, row.labelEn).toContain(row.tag);
      expect(ALLOWED_URLS.has(row.sourceUrl), row.labelEn).toBe(true);
    }
  });
});
