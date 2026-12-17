// GET /api/books?q=subject:fiction&start=0&lang=fr&order=newest
// Relais vers Google Books. Avec la variable GOOGLE_BOOKS_KEY, le quota est compté pour votre
// clé et non pour l'adresse IP du téléphone ; les réponses sont mises en cache 1 h.
module.exports = async (req, res) => {
  const { q = '', start = '0', lang = 'fr', order = 'newest' } = req.query;
  if (!/^subject:("[a-zA-Z &]{2,40}"|[a-zA-Z]{2,30})$/.test(q)) return res.status(400).json({ error: 'requête non autorisée' });
  const st = parseInt(start, 10);
  if (!(st >= 0 && st <= 200) || !['newest', 'relevance'].includes(order) || !['fr', 'en', 'all'].includes(lang))
    return res.status(400).json({ error: 'paramètres invalides' });

  let url = 'https://www.googleapis.com/books/v1/volumes?q=' + encodeURIComponent(q) +
    '&orderBy=' + order + '&printType=books&maxResults=40&country=FR&startIndex=' + st +
    (lang !== 'all' ? '&langRestrict=' + lang : '');
  if (process.env.GOOGLE_BOOKS_KEY) url += '&key=' + encodeURIComponent(process.env.GOOGLE_BOOKS_KEY);

  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), 8000);
  try {
    const r = await fetch(url, { signal: ctl.signal });
    const body = await r.text();
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    if (r.ok) res.setHeader('Cache-Control', 's-maxage=3600, stale-while-revalidate=86400');
    res.status(r.status).send(body);
  } catch {
    res.status(502).json({ error: 'Google Books ne répond pas' });
  } finally { clearTimeout(t); }
};
