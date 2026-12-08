const http = require('http');
const fs = require('fs');
const path = require('path');
const leadHandler = require('./api/lead.js');
const smartsitesKickoffHandler = require('./api/smartsites-kickoff.js');
const activateHandler = require('./api/recon/activate.js');
const authHandler = require('./api/recon/auth.js');
const availabilityHandler = require('./api/recon/availability.js');
const knowledgeHandler = require('./api/recon/knowledge.js');
const stripeWebhookHandler = require('./api/webhooks/stripe.js');

const PORT = process.env.PORT || 8095;

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webp': 'image/webp',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.mp4': 'video/mp4'
};

const server = http.createServer((req, res) => {
  const parsedUrl = new URL(req.url, `http://localhost:${PORT}`);
  let pathname = parsedUrl.pathname;
  try {
    pathname = decodeURIComponent(pathname);
  } catch (_e) {
    // Keep raw pathname
  }

  const apiHandlers = {
    '/api/lead': leadHandler,
    '/api/smartsites-kickoff': smartsitesKickoffHandler,
    '/api/recon/activate': activateHandler,
    '/api/recon/auth': authHandler,
    '/api/recon/availability': availabilityHandler,
    '/api/recon/knowledge': knowledgeHandler,
    '/api/webhooks/stripe': stripeWebhookHandler
  };

  if (apiHandlers[pathname]) {
    req.query = Object.fromEntries(parsedUrl.searchParams.entries());
    let bodyStr = '';
    req.on('data', (chunk) => {
      bodyStr += chunk;
    });
    req.on('end', async () => {
      try {
        req.body = bodyStr ? JSON.parse(bodyStr) : {};
      } catch (_e) {
        req.body = {};
      }
      res.status = (code) => {
        res.statusCode = code;
        return {
          json: (obj) => {
            res.setHeader('Content-Type', 'application/json; charset=utf-8');
            res.end(JSON.stringify(obj));
          },
          end: () => res.end()
        };
      };
      await apiHandlers[pathname](req, res);
    });
    return;
  }

  const reconRootRewrites = {
    '/onboarding': path.join('recon', 'onboarding.html'),
    '/onboarding.html': path.join('recon', 'onboarding.html'),
    '/onboarding.js': path.join('recon', 'onboarding.js'),
    '/login': path.join('recon', 'login.html'),
    '/login.html': path.join('recon', 'login.html'),
    '/login.js': path.join('recon', 'login.js'),
    '/inbox': path.join('recon', 'inbox.html'),
    '/inbox.html': path.join('recon', 'inbox.html'),
    '/inbox.js': path.join('recon', 'inbox.js'),
    '/command': path.join('recon', 'command.html'),
    '/command.html': path.join('recon', 'command.html'),
    '/command.js': path.join('recon', 'command.js'),
    '/briefing': path.join('recon', 'briefing.html'),
    '/briefing.html': path.join('recon', 'briefing.html'),
    '/briefing.js': path.join('recon', 'briefing.js')
  };

  const cleanRoute = pathname.replace(/\/+$/, '') || '/';
  let targetRel;
  if (cleanRoute === '/') {
    targetRel = 'index.html';
  } else if (cleanRoute === '/home-v2' || cleanRoute === '/home-v2.html') {
    targetRel = 'home-v2.html';
  } else if (cleanRoute === '/contractors') {
    targetRel = path.join('contractors', 'index.html');
  } else if (cleanRoute === '/smartsites' || cleanRoute === '/nb' || cleanRoute === '/tx') {
    targetRel = path.join('smartsites', 'index.html');
  } else if (cleanRoute === '/smartsites/onboarding' || cleanRoute === '/smartsites/kickoff') {
    targetRel = path.join('smartsites', 'onboarding.html');
  } else if (cleanRoute === '/watch') {
    targetRel = 'watch.html';
  } else if (cleanRoute === '/handoff') {
    targetRel = 'handoff.html';
  } else if (cleanRoute === '/ai-employee/onboarding' || cleanRoute === '/ai-employee-onboarding') {
    targetRel = 'ai-employee-onboarding.html';
  } else if (reconRootRewrites[cleanRoute]) {
    targetRel = reconRootRewrites[cleanRoute];
  } else {
    targetRel = pathname.replace(/^\/+/, '');
  }
  let fullPath = path.join(process.cwd(), targetRel);

  if (fs.existsSync(fullPath) && fs.statSync(fullPath).isDirectory()) {
    fullPath = path.join(fullPath, 'index.html');
  } else if (!fs.existsSync(fullPath) && fs.existsSync(`${fullPath}.html`)) {
    fullPath = `${fullPath}.html`;
  }

  if (!fs.existsSync(fullPath) || fs.statSync(fullPath).isDirectory()) {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Not found');
    return;
  }

  const ext = path.extname(fullPath).toLowerCase();
  const headers = { 'Content-Type': MIME_TYPES[ext] || 'application/octet-stream' };
  if (path.basename(fullPath) === 'home-v2.html') {
    headers['X-Robots-Tag'] = 'noindex, nofollow, noarchive';
  }
  res.writeHead(200, headers);
  res.end(fs.readFileSync(fullPath));
});

server.listen(PORT, () => {
  console.log(`Tiberius Smart Sites running at http://localhost:${PORT}`);
});
