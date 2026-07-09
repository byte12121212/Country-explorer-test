export default async function handler(req, res) {
  try {
    const targetBase = 'https://restcountries.com/v3.1';

    // Build path from the catch-all route param if available (req.query.rest),
    // otherwise fall back to the raw URL after '/api/rc'. Also preserve query string.
    const url = require('url');
    const parsed = url.parse(req.url || '');
    const qs = parsed.query ? `?${parsed.query}` : '';

    let restPath = '';
    if (req.query && req.query.rest) {
      // req.query.rest can be a string or an array
      restPath = Array.isArray(req.query.rest) ? req.query.rest.join('/') : String(req.query.rest);
    } else {
      restPath = (req.url || '').replace(/^\/api\/rc/, '').replace(/^\//, '');
    }

    const path = restPath ? `/${restPath}${qs}` : `/${qs}`.replace('//','/');
    const target = targetBase + path;

    if (req.method === 'OPTIONS') {
      res.setHeader('Access-Control-Allow-Origin', '*');
      res.setHeader('Access-Control-Allow-Methods', 'GET,HEAD,OPTIONS');
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
      res.status(204).end();
      return;
    }

    const fetchOptions = {
      method: req.method || 'GET',
      headers: {
        Accept: req.headers['accept'] || 'application/json',
      },
    };

    const r = await fetch(target, fetchOptions);
    const body = await r.arrayBuffer();

    res.status(r.status);
    // Allow cross-origin requests from your site
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET,HEAD,OPTIONS');
    const ct = r.headers.get('content-type') || 'application/json';
    res.setHeader('Content-Type', ct);
    res.send(Buffer.from(body));
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
}
