import type { APIRoute } from 'astro';
import { canonicalUrl } from '../lib/seo';
import { robotsText } from '../lib/site-pages';
import { href } from '../lib/url';

export const GET: APIRoute = ({ site }) =>
  new Response(robotsText(canonicalUrl(href('/sitemap.xml'), site, import.meta.env.BASE_URL)), {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
