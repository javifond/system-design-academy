import { SITE_NAME } from './seo';

/** schema.org data for search engines. Pure builders: pages pass addresses and text in. */
export type Node = { '@type': string } & Record<string, unknown>;

/** The content of a JSON-LD script. `<` is escaped, so no text can close the element. */
export function jsonLd(nodes: readonly Node[]): string {
  return JSON.stringify({ '@context': 'https://schema.org', '@graph': nodes }).replaceAll(
    '<',
    '\\u003c',
  );
}

const ENTITIES: Readonly<Record<string, string>> = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  nbsp: ' ',
};

/** The words of an HTML fragment that this site rendered from Markdown. */
export function plainText(html: string): string {
  return html
    .replace(/<\/?(?:p|li|ul|ol|pre|br|h[1-6]|table|thead|tbody|tr|td|th|blockquote)\b[^>]*>/g, ' ')
    .replace(/<[^>]+>/g, '')
    .replace(/&(?:#x([0-9a-f]+)|#(\d+)|(\w+));/gi, (whole, hex, decimal, name) => {
      if (typeof hex === 'string') return String.fromCodePoint(Number.parseInt(hex, 16));
      if (typeof decimal === 'string') return String.fromCodePoint(Number(decimal));
      return ENTITIES[String(name).toLowerCase()] ?? whole;
    })
    .replace(/\s+/g, ' ')
    .trim();
}

const organisationId = (home: string): string => `${home}#organisation`;

/** The site and who publishes it, for the home page. */
export function websiteData(options: { home: string; description: string; logo: string }): Node[] {
  const { home, description, logo } = options;
  return [
    {
      '@type': 'WebSite',
      '@id': `${home}#website`,
      name: SITE_NAME,
      url: home,
      description,
      inLanguage: 'en-GB',
      publisher: { '@id': organisationId(home) },
    },
    { '@type': 'Organization', '@id': organisationId(home), name: SITE_NAME, url: home, logo },
  ];
}

export function breadcrumbData(trail: readonly { name: string; url: string }[]): Node {
  return {
    '@type': 'BreadcrumbList',
    itemListElement: trail.map(({ name, url }, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name,
      item: url,
    })),
  };
}

export function articleData(options: {
  home: string;
  url: string;
  headline: string;
  description: string;
  image: string;
  minutes: number;
}): Node {
  const { home, url, headline, description, image, minutes } = options;
  const organisation = {
    '@type': 'Organization',
    '@id': organisationId(home),
    name: SITE_NAME,
    url: home,
  };
  return {
    '@type': 'Article',
    headline,
    description,
    image,
    mainEntityOfPage: url,
    url,
    inLanguage: 'en-GB',
    isAccessibleForFree: true,
    timeRequired: `PT${String(minutes)}M`,
    author: organisation,
    publisher: organisation,
  };
}

/** Question and answer cards. Every card must also be visible on the page that carries this. */
export function flashcardData(options: {
  name: string;
  about: string;
  /** HTML, as the page shows it. */
  cards: readonly { question: string; answer: string }[];
}): Node {
  return {
    '@type': 'Quiz',
    name: options.name,
    about: { '@type': 'Thing', name: options.about },
    hasPart: options.cards.map(({ question, answer }) => ({
      '@type': 'Question',
      eduQuestionType: 'Flashcard',
      text: plainText(question),
      acceptedAnswer: { '@type': 'Answer', text: plainText(answer) },
    })),
  };
}
