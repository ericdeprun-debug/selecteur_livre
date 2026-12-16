// GET /api/prices?isbn=9782070360024
// Interroge quelques librairies françaises, lit le prix et le stock dans les données
// structurées (JSON-LD schema.org) de la page produit, puis renvoie le tout en JSON.
const SHOPS = [
  { shop: 'Fnac', url: i => `https://www.fnac.com/SearchResult/ResultList.aspx?Search=${i}` },
  { shop: 'Cultura', url: i => `https://www.cultura.com/search/results?search_query=${i}` },
  { shop: 'Leclerc Culture', url: i => `https://www.e.leclerc/recherche?q=${i}` },
  { shop: 'Decitre', url: i => `https://www.decitre.fr/rechercher/result?q=${i}` },
];
const UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1';

function* walk(n) {
  if (Array.isArray(n)) { for (const x of n) yield* walk(x); }
  else if (n && typeof n === 'object') { yield n; for (const k in n) yield* walk(n[k]); }
}
const digits = s => String(s ?? '').replace(/\D/g, '');

function parseOffer(html, isbn) {
  const found = [];
  for (const m of html.matchAll(/<script[^>]+application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi)) {
    let json; try { json = JSON.parse(m[1]); } catch { continue; }
    for (const n of walk(json)) {
      if (!n.offers) continue;
      const o = Array.isArray(n.offers) ? n.offers[0] : n.offers;
      const price = parseFloat(String(o?.price ?? o?.lowPrice ?? '').replace(',', '.'));
      if (!isFinite(price)) continue;
      found.push({ price, avail: String(o.availability || ''), url: o.url || n.url || '',
        ids: [n.isbn, n.gtin13, n.gtin, n.sku, n.productID].map(digits) });
    }
  }
  // On n'accepte que le produit dont l'ISBN correspond, ou l'unique produit d'une page produit.
  const hit = found.find(f => f.ids.includes(digits(isbn))) || (found.length === 1 ? found[0] : null);
  if (!hit) return null;
  const availability = /InStock|LimitedAvailability|PreOrder|BackOrder|OnlineOnly/i.test(hit.avail) ? 'in'
    : /OutOfStock|SoldOut|Discontinued/i.test(hit.avail) ? 'out' : 'unknown';
  return { price: hit.price, availability, url: hit.url };
}

module.exports = async (req, res) => {
  const isbn = String(req.query.isbn || '').replace(/[\s-]/g, '');
  if (!/^(\d{9}[\dXx]|\d{13})$/.test(isbn)) return res.status(400).json({ error: 'ISBN invalide' });

  const results = await Promise.all(SHOPS.map(async s => {
    const url = s.url(isbn);
    const empty = { shop: s.shop, url, price: null, availability: 'unknown' };
    const ctl = new AbortController();
    const t = setTimeout(() => ctl.abort(), 6000);
    try {
      const r = await fetch(url, { headers: { 'user-agent': UA, 'accept-language': 'fr-FR,fr;q=0.9' }, redirect: 'follow', signal: ctl.signal });
      if (!r.ok) return empty;
      const o = parseOffer(await r.text(), isbn);
      if (!o) return { ...empty, url: r.url || url };
      let link = r.url || url;
      try { if (o.url) link = new URL(o.url, r.url).href; } catch {}
      return { shop: s.shop, url: link, price: o.price, availability: o.availability };
    } catch { return empty; }
    finally { clearTimeout(t); }
  }));

  const prices = results.map(r => r.price).filter(p => p != null);
  res.setHeader('Cache-Control', 's-maxage=21600, stale-while-revalidate=86400');
  res.status(200).json({ isbn, refPrice: prices.length ? Math.min(...prices) : null, results });
};
module.exports.parseOffer = parseOffer;
