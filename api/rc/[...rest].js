export default async function handler(req, res) {
  try {
    const targetBase = 'https://restcountries.com/v3.1';
    // req.url includes the full path including querystring, e.g. /api/rc/name/egypt
    const path = (req.url || '').replace(/^\/api\/rc/, '') || '/';
    const target = targetBase + path;

    const fetchOptions = {
      method: req.method || 'GET',
      headers: {
        // preserve Accept header if provided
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
