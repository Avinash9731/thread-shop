import { Buffer } from 'node:buffer';
import account from '../api/account.js';
import admin from '../api/admin.js';
import contact from '../api/contact.js';
import coupon from '../api/coupon.js';
import customers from '../api/customers.js';
import hero from '../api/hero.js';
import img from '../api/img.js';
import order from '../api/order.js';
import products from '../api/products.js';
import settings from '../api/settings.js';
import track from '../api/track.js';
import db from '../lib/db.js';

const routes = { account, admin, contact, coupon, customers, hero, img, order, products, settings, track };

// Runs a Vercel-style handler (req, res) and turns the result into a Response.
async function run(handler, request, url) {
  const headers = {};
  request.headers.forEach((v, k) => { headers[k] = v; });
  let body = {};
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    const text = await request.text();
    try { body = JSON.parse(text); } catch (_) { body = text ? {} : {}; }
  }
  const req = { method: request.method, headers, body, query: Object.fromEntries(url.searchParams), url: url.pathname + url.search };
  return new Promise((resolve) => {
    const h = new Headers();
    const res = {
      statusCode: 200,
      setHeader(k, v) { if (String(k).toLowerCase() === 'set-cookie') h.append('Set-Cookie', String(v)); else h.set(k, String(v)); return this; },
      getHeader(k) { return h.get(k); },
      end(data) {
        const empty = data === undefined || data === null || res.statusCode === 204;
        resolve(new Response(empty ? null : (typeof data === 'string' || data instanceof Uint8Array ? data : Buffer.from(data)), { status: res.statusCode, headers: h }));
      },
    };
    Promise.resolve(handler(req, res)).catch((e) => {
      console.error(e);
      res.statusCode = 500;
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.end(JSON.stringify({ ok: false, error: 'Server error.' }));
    });
  });
}

export default {
  async fetch(request, env, ctx) {
    // Make the Worker's variables and secrets readable as process.env, like on Vercel.
    for (const k of Object.keys(env)) if (typeof env[k] === 'string') process.env[k] = env[k];
    db.bind(env.DB);
    const url = new URL(request.url);
    const m = /^\/api\/([a-z]+)\/?$/.exec(url.pathname);
    if (m) {
      const handler = routes[m[1]];
      if (!handler) return new Response(JSON.stringify({ ok: false }), { status: 404, headers: { 'Content-Type': 'application/json' } });
      return run(handler, request, url);
    }
    // Same URL behaviour as before: "/" and "/admin/" serve their index page, /product-<slug>.html serves the product page.
    const serve = (path) => env.ASSETS.fetch(new Request(new URL(path, url), request));
    const skin = (r, home) => {
      if (url.pathname.startsWith('/admin') || !(r.headers.get('content-type') || '').includes('text/html')) return r;
      const rw = new HTMLRewriter().on('head', { element(e) { e.append('<link rel="stylesheet" href="/assets/theme.css">' + (home ? '<link rel="stylesheet" href="/assets/h3d.css">' : ''), { html: true }); } });
      if (home) rw.on('body', { element(e) { e.append('<script src="/assets/h3d.js" defer></script>', { html: true }); } });
      return rw.transform(r);
    };
    if (url.pathname === '/index.html') return Response.redirect(new URL('/', url).href + url.search, 301);
    if (url.pathname === '/') {
      const r = await serve('/index.html');
      return r.ok ? skin(r, true) : r;
    }
    if (url.pathname === '/admin') return Response.redirect(new URL('/admin/', url).href + url.search, 308);
    if (url.pathname === '/admin/') return serve('/admin/index.html');
    if (/^\/product-[^/]+\.html$/.test(url.pathname)) return skin(await serve('/product.html'));
    return skin(await env.ASSETS.fetch(request));
  },
};
