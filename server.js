const http = require('http');
const path = require('path');
const handler = require('serve-handler');

const PORT = process.env.PORT || 3000;
const config = require('./serve.json');

// Each app address is served from its folder in sites; every other host
// gets the main K2G LLC site, exactly as `serve .` did before.
const SITES = {
  'aark.k2gllc.online': path.join(__dirname, 'sites', 'aark'),
  'papertrail.k2gllc.online': path.join(__dirname, 'sites', 'papertrail'),
  'laya.k2gllc.online': path.join(__dirname, 'sites', 'laya'),
};
const MAIN = __dirname;

http.createServer((req, res) => {
  const host = (req.headers.host || '').split(':')[0].toLowerCase();
  let site = SITES[host];
  if (host === 'k2gllc.online' && /^\/aark(?:[/?]|$)/.test(req.url)) {
    if (!req.url.startsWith('/aark/')) {
      res.writeHead(302, { Location: req.url.replace('/aark', '/aark/') });
      return res.end();
    }
    site = SITES['aark.k2gllc.online'];
    req.url = req.url.slice('/aark'.length);
  }
  if (!site && /^\/sites(\/|$)/.test(req.url)) {
    res.statusCode = 404;
    return res.end('Not Found');
  }
  return handler(req, res, { ...config, public: site || MAIN });
}).listen(PORT, () => {
  console.log(`K2G LLC site listening on ${PORT}`);
});
