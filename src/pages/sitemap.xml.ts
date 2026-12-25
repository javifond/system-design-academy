import type { APIRoute } from 'astro';
import { canonicalUrl } from '../lib/seo';
import { indexablePages, sitemapXml } from '../lib/site-pages';

export const GET: APIRoute = ({ site }) =>
  new Response(
    sitemapXml(indexablePages().map((path) => canonicalUrl(path, site, import.meta.env.BASE_URL))),
    { headers: { 'Content-Type': 'application/xml; charset=utf-8' } },
  );
