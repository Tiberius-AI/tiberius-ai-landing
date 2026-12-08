const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const assert = require('node:assert/strict');

process.env.TIBERIUS_TEST_SIMULATE_EMAIL = '1';
process.env.RECON_STORE_PATH = path.join(
  os.tmpdir(),
  `tiberius-buyer-flow-test-${Date.now()}.json`
);
process.env.RECON_SQLITE_PATH = ':memory:';

const leadHandler = require('../api/lead.js');
const stripeWebhookHandler = require('../api/webhooks/stripe.js');
const smartsitesKickoffHandler = require('../api/smartsites-kickoff.js');
const activateHandler = require('../api/recon/activate.js');
const authHandler = require('../api/recon/auth.js');
const { verifySessionToken } = require('../db/auth.js');
const {
  loadStore,
  saveStore,
  hydrateAccountFromSession
} = require('../db/store.js');

function invokeMockHandler(handler, { method = 'POST', body = {}, headers = {}, query = {} } = {}) {
  return new Promise((resolve, reject) => {
    let statusCode = 200;
    const resHeaders = {};
    const req = { method, body, headers, query };
    const res = {
      setHeader(k, v) {
        resHeaders[k.toLowerCase()] = v;
      },
      status(code) {
        statusCode = code;
        return {
          json(payload) {
            resolve({ statusCode, headers: resHeaders, body: payload });
          },
          end() {
            resolve({ statusCode, headers: resHeaders, body: null });
          }
        };
      },
      end(raw) {
        resolve({
          statusCode: res.statusCode || statusCode,
          headers: resHeaders,
          body: raw ? JSON.parse(raw) : null
        });
      }
    };
    Promise.resolve(handler(req, res)).catch(reject);
  });
}

test('watch.html post-checkout button routes to standalone /smartsites/onboarding (never #pricing or /recon)', () => {
  const watchHtml = fs.readFileSync(path.join(__dirname, '..', 'watch.html'), 'utf8');
  assert.match(
    watchHtml,
    /id="checkout-success-onboarding-btn"[\s\S]*?href="\/smartsites\/onboarding"/
  );
  assert.doesNotMatch(watchHtml, /checkout-success-actions[\s\S]{0,260}href="#pricing"/);
  assert.doesNotMatch(watchHtml, /\/recon\/onboarding/);
});

test('post-checkout /api/lead and /api/webhooks/stripe send Smart Sites kickoff email + SMS with zero Recon links and deduplicate', async () => {
  const uniqueEmail = `buyer+${Date.now()}@gmail.com`;
  const checkoutReturnRes = await invokeMockHandler(leadHandler, {
    method: 'POST',
    body: {
      source: 'stripe-checkout-completed',
      eventCategory: 'SALE',
      name: 'Jake Callahan',
      phone: '830-555-0194',
      email: `${uniqueEmail} (Callahan Custom Remodeling)`,
      planLabel: '12-Month Rent-to-Own ($297/mo)',
      industry: 'Home Services & Contracting (Remodel, Roof, Trades)'
    }
  });

  assert.equal(checkoutReturnRes.statusCode, 200);
  assert.equal(checkoutReturnRes.body.ok, true);
  assert.ok(checkoutReturnRes.body.onboardingUrl.includes('/smartsites/onboarding?'));
  assert.ok(checkoutReturnRes.body.onboardingUrl.includes('Callahan+Custom+Remodeling'));
  assert.doesNotMatch(checkoutReturnRes.body.onboardingUrl, /\/recon/);
  assert.doesNotMatch(checkoutReturnRes.body.smsPreview, /\/recon/);
  assert.ok(checkoutReturnRes.body.buyerEmailReceipt?.ok);
  assert.match(
    checkoutReturnRes.body.buyerEmailReceipt.subject,
    /Welcome to Tiberius Smart Sites™ — Complete Your 2-Minute Build Kickoff/
  );

  // Immediate duplicate Stripe webhook within 90s window should be cleanly deduplicated
  const webhookDupRes = await invokeMockHandler(stripeWebhookHandler, {
    method: 'POST',
    body: {
      type: 'checkout.session.completed',
      data: {
        object: {
          id: 'cs_test_123',
          amount_total: 29700,
          currency: 'usd',
          customer_details: {
            name: 'Jake Callahan',
            email: uniqueEmail,
            phone: '830-555-0194'
          }
        }
      }
    }
  });
  assert.equal(webhookDupRes.statusCode, 200);
  assert.equal(webhookDupRes.body.customerEmailReceipt?.deduplicated, true);
  assert.equal(webhookDupRes.body.customerSmsReceipt?.deduplicated, true);
});

test('/api/smartsites-kickoff auto-scans URLs and dispatches 7-day build spec + Day-7 login timeline confirmation', async () => {
  const scanRes = await invokeMockHandler(smartsitesKickoffHandler, {
    method: 'POST',
    body: {
      action: 'scan_website',
      websiteUrl: 'callahanremodeling.com',
      industry: 'Home Services & Contracting (Remodel, Roof, Trades)',
      businessName: 'Callahan Custom Remodeling'
    }
  });
  assert.equal(scanRes.statusCode, 200);
  assert.equal(scanRes.body.ok, true);
  assert.ok(scanRes.body.topServices.includes('Remodeling'));

  const submitRes = await invokeMockHandler(smartsitesKickoffHandler, {
    method: 'POST',
    body: {
      name: 'Jake Callahan',
      businessName: 'Callahan Custom Remodeling',
      phone: '830-555-0142',
      email: 'jake.kickoff@gmail.com',
      planLabel: '12-Month Rent-to-Own ($297/mo)',
      industry: 'Home Services & Contracting (Remodel, Roof, Trades)',
      websiteOrGbp: 'https://callahanremodeling.com',
      serviceArea: 'New Braunfels (78130), Seguin, Gruene',
      businessPhonePreference: 'Keep my existing business number & pair 3-sec missed-call AI text line',
      topServices: 'Kitchen & Master Bath Remodeling, Custom Covered Patios',
      pricingMode: "Collect 2–3 project photos & scope details first (don't show public prices)",
      calendarPreference: 'Mon–Fri 8am–5pm by text confirmation'
    }
  });

  assert.equal(submitRes.statusCode, 200);
  assert.equal(submitRes.body.ok, true);
  assert.match(submitRes.body.ticketId, /^SS-\d{6}$/);
  assert.ok(submitRes.body.launchDateLabel);
  assert.match(submitRes.body.buyerEmailReceipt.subject, /Build Kickoff Confirmed/);
  assert.match(submitRes.body.smsPreview, /Smart Site login credentials/);
  assert.doesNotMatch(submitRes.body.smsPreview, /Recon/i);
});

test('Recon onboarding (/api/recon/activate) remains independent and survives cold-Lambda login', async () => {
  const reconEmail = `recon.contractor.${Date.now()}@gmail.com`;
  const activateRes = await invokeMockHandler(activateHandler, {
    method: 'POST',
    body: {
      companyName: 'Hill Country Concrete LLC',
      ownerName: 'Mike Reynolds',
      workEmail: reconEmail,
      mobilePhone: '830-555-0149',
      password: 'Concrete78130!',
      primaryTrade: 'Commercial Concrete',
      territoryZip: '78130',
      tierLevel: 'Tier 2: Commercial Permits',
      isPaidOnboarding: true,
      sendWelcomeCredentials: true
    }
  });

  assert.equal(activateRes.statusCode, 200);
  assert.equal(activateRes.body.issuedCredentials.loginUrl, 'https://www.tiberius.ai/recon/login');
  assert.match(activateRes.body.welcomeEmailReceipt.subject, /Welcome to Tiberius Recon™/);

  const jwtClaims = verifySessionToken(activateRes.body.sessionToken);
  const store = loadStore();
  delete store.contractors[activateRes.body.contractor.id];
  delete store.briefings[activateRes.body.magicToken];
  saveStore(store);

  hydrateAccountFromSession(jwtClaims);

  const loginRes = await invokeMockHandler(authHandler, {
    method: 'POST',
    body: {
      action: 'login',
      identifier: reconEmail,
      password: 'Concrete78130!'
    }
  });
  assert.equal(loginRes.statusCode, 200);
  assert.equal(loginRes.body.ok, true);
});


test('smartsites/index.html ships ungated walkthrough video, native <dialog closedby="any">, and $0 free custom mock-up flow', async () => {
  const lpHtml = fs.readFileSync(path.join(__dirname, '..', 'smartsites', 'index.html'), 'utf8');
  assert.match(lpHtml, /<video[\s\S]*?id="watch-walkthrough-video"[\s\S]*?data-cold-start="20\.49"/);
  assert.match(lpHtml, /<dialog[^>]*id="lead-popup-modal"[^>]*closedby="any"/);
  assert.doesNotMatch(lpHtml, /<dialog[^>]*role="dialog"/);
  assert.match(lpHtml, /id="free-mockup-benefits"/);

  const mockupRes = await invokeMockHandler(leadHandler, {
    method: 'POST',
    body: {
      source: 'free-custom-mockup-request',
      industry: 'Home Services & Contracting (Remodel, Roof, Trades)',
      name: 'Cody',
      businessName: 'Comal Custom Decks, New Braunfels',
      phone: '830-555-0188',
      ownershipPreference: 'Free 24-Hr Custom Mock-Up Preview ($0 / No Card)',
      locationTag: 'nb'
    }
  });

  assert.equal(mockupRes.statusCode, 200);
  assert.equal(mockupRes.body.ok, true);
  assert.match(mockupRes.body.smsPreview, /FREE custom Smart Site mock-up \+ 3-benefit breakdown/);
  assert.match(mockupRes.body.smsPreview, /\$0, no credit card/);
  assert.match(mockupRes.body.mockupUrl, /\/smartsites\/preview\?.*biz=Comal\+Custom\+Decks/);

  process.env.TIBERIUS_TEST_SIMULATE_EMAIL = '1';
  const emailMockupRes = await invokeMockHandler(leadHandler, {
    method: 'POST',
    body: {
      source: 'free-custom-mockup-request',
      industry: 'Home Services & Contracting (Remodel, Roof, Trades)',
      businessName: 'Currie Remodel',
      phone: '(830) 481-0653',
      email: 'getlistedtv+adtest1@gmail.com',
      skipSms: true
    }
  });
  assert.equal(emailMockupRes.statusCode, 200);
  assert.equal(emailMockupRes.body.ok, true);
  assert.match(emailMockupRes.body.mockupUrl, /\/smartsites\/preview\?.*biz=Currie\+Remodel/);
  assert.ok(emailMockupRes.body.mockupEmailReceipt && emailMockupRes.body.mockupEmailReceipt.ok);
  assert.equal(emailMockupRes.body.mockupEmailReceipt.to, 'getlistedtv+adtest1@gmail.com');
  assert.match(emailMockupRes.body.mockupEmailReceipt.subject, /Currie Remodel/);
});
