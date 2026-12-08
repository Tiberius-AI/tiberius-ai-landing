/**
 * Vercel Serverless Endpoint: /api/smartsites-kickoff
 * Powers the standalone Post-Checkout Tiberius Smart Sites™ 2-Minute Build Kickoff (/smartsites/onboarding):
 *   1. POST { action: 'scan_website', websiteUrl, industry, businessName }
 *      -> Zero-API live website scanner that extracts services, phone, credentials, and logo hints.
 *   2. POST { name, businessName, phone, email, planLabel, industry, websiteOrGbp, ... }
 *      -> Dispatches the complete 7-Day Build Spec to Admin (SMS + Email), sends the Buyer their
 *         7-Day Launch & Day-7 Login Confirmation receipt (Email + SMS), and threads into Conversation Room.
 */

const { ingestInboundWebhookReply } = require('../db/store');
const {
  getTargetLaunchDateLabel,
  dispatchSmartSiteKickoffConfirmation,
  dispatchAdminLeadAndSaleNotification
} = require('../workers/comms-dispatcher');

const INDUSTRY_BENCHMARK_SERVICES = {
  'Home Services & Contracting (Remodel, Roof, Trades)':
    'Kitchen & Master Bath Remodeling, Custom Covered Patios & Additions, Roof Replacement & Exterior Repairs, Free Photo-Quote & On-Site Estimates',
  'Roofing, Tree Service & Exterior Trades':
    'Full Roof Replacement & Storm Restoration, Emergency Leak & Tree Removal Dispatch, Gutter & Siding Upgrades, Instant Photo Ballpark Quotes',
  'HVAC, Plumbing & Electrical':
    '24/7 Emergency AC/Heating & Plumbing Dispatch, System Replacements & Panel Upgrades, Water Heaters & Drain Clearing, Seasonal Tune-Up Plans',
  'Professional Services (Mortgage, CPA, Legal, Real Estate)':
    '15-Minute Discovery & Pre-Qualification Consultations, Custom Purchase/Refi & Tax Strategy Reviews, Same-Day Scenario Quotes, Proactive Client Updates',
  'Local Storefront, Cafe, Bakery or Restaurant':
    'Corporate & Event Catering Packages, Custom Pre-Orders & Specialty Cakes/Platters, Fast Pickup Ordering, VIP Local Text Specials',
  'Medical, Salon, Fitness or Other Local Business':
    'New-Client Consultations & Appointments, Custom Treatment & Membership Packages, 24/7 SMS Scheduling & Reminders, VIP Follow-Up Care'
};

function parseCleanEmail(raw = '') {
  const match = String(raw || '').match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/);
  return match ? match[0] : '';
}

async function scanBusinessWebsite({ websiteUrl = '', industry = '', businessName = '' } = {}) {
  let targetUrl = String(websiteUrl || '').trim();
  if (!targetUrl) {
    return { ok: false, error: 'Please enter a website URL to auto-scan.' };
  }
  if (!/^https?:\/\//i.test(targetUrl)) {
    targetUrl = `https://${targetUrl}`;
  }

  let parsedUrl;
  try {
    parsedUrl = new URL(targetUrl);
  } catch (_err) {
    return { ok: false, error: 'Please enter a valid website URL (e.g. https://yourbusiness.com).' };
  }

  const benchmarkServices =
    INDUSTRY_BENCHMARK_SERVICES[industry] ||
    INDUSTRY_BENCHMARK_SERVICES['Home Services & Contracting (Remodel, Roof, Trades)'];

  let pageTitle = '';
  let metaDescription = '';
  let extractedServices = [];
  let detectedPhone = '';
  let detectedLogoUrl = '';
  let liveFetched = false;

  if (process.env.TIBERIUS_TEST_SIMULATE_EMAIL !== '1') {
    try {
      const resp = await fetch(parsedUrl.href, {
        headers: {
          'User-Agent':
            'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
          Accept: 'text/html,application/xhtml+xml'
        },
        signal: AbortSignal.timeout(4500)
      });
      if (resp.ok) {
        liveFetched = true;
        const html = await resp.text();

        const titleMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
        if (titleMatch) {
          pageTitle = titleMatch[1].replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
        }

        const descMatch =
          html.match(/<meta[^>]+name=["']description["'][^>]+content=["']([^"']+)["']/i) ||
          html.match(/<meta[^>]+content=["']([^"']+)["'][^>]+name=["']description["']/i);
        if (descMatch) {
          metaDescription = descMatch[1].replace(/\s+/g, ' ').trim();
        }

        const headingMatches = [...html.matchAll(/<h[1-3][^>]*>([\s\S]*?)<\/h[1-3]>/gi)];
        extractedServices = headingMatches
          .map((m) =>
            m[1]
              .replace(/<[^>]+>/g, ' ')
              .replace(/&amp;/g, '&')
              .replace(/&#[0-9]+;/g, '')
              .replace(/\s+/g, ' ')
              .trim()
          )
          .filter(
            (h) =>
              h.length >= 5 &&
              h.length <= 64 &&
              !/cookie|privacy|terms|login|sign in|menu|navigation|cart|copyright|404|home/i.test(h)
          )
          .slice(0, 5);

        const phoneMatch = html.match(/(?:\+?1[-.\s]?)?\(?\d{3}\)?[-.\s]\d{3}[-.\s]\d{4}/);
        if (phoneMatch) {
          detectedPhone = phoneMatch[0].trim();
        }

        const ogImgMatch =
          html.match(/<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']+)["']/i) ||
          html.match(/<link[^>]+rel=["'](?:apple-touch-icon|icon)["'][^>]+href=["']([^"']+)["']/i);
        if (ogImgMatch && ogImgMatch[1]) {
          try {
            detectedLogoUrl = new URL(ogImgMatch[1], parsedUrl.origin).href;
          } catch (_uErr) {
            detectedLogoUrl = ogImgMatch[1];
          }
        }
      }
    } catch (_fetchErr) {
      liveFetched = false;
    }
  }

  const servicesText =
    extractedServices.length >= 2 ? extractedServices.join(', ') : benchmarkServices;
  const inferredBizName =
    businessName ||
    (pageTitle ? pageTitle.split(/[|–—•-]/)[0].trim().slice(0, 60) : '');

  return {
    ok: true,
    liveFetched,
    scannedUrl: parsedUrl.href,
    inferredBusinessName: inferredBizName,
    pageTitle,
    metaDescription,
    topServices: servicesText,
    detectedPhone,
    detectedLogoUrl,
    brandSummary: detectedLogoUrl
      ? `Pull logo & brand colors from ${parsedUrl.hostname} (${detectedLogoUrl})`
      : `Match brand colors, photos & logo from ${parsedUrl.hostname}`
  };
}

module.exports = async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method === 'GET') {
    return res.status(200).json({
      ok: true,
      service: 'Tiberius Smart Sites 2-Minute Build Kickoff & Auto-Scanner API',
      status: 'active'
    });
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ ok: false, error: 'Method not allowed' });
  }

  const body = req.body || {};

  if (body.action === 'scan_website') {
    const scanResult = await scanBusinessWebsite({
      websiteUrl: body.websiteUrl,
      industry: body.industry,
      businessName: body.businessName
    });
    return res.status(scanResult.ok ? 200 : 400).json(scanResult);
  }

  const name = String(body.name || body.ownerName || '').trim();
  const businessName = String(body.businessName || body.companyName || '').trim();
  const phone = String(body.phone || body.mobilePhone || '').trim();
  const cleanEmail = parseCleanEmail(body.email || body.workEmail || '');

  if (!name || !businessName || !phone || !cleanEmail) {
    return res.status(400).json({
      ok: false,
      error: 'Please fill in your Name, Business Name, Mobile Phone, and Email Address.'
    });
  }

  const ticketId = `SS-${Date.now().toString().slice(-6)}`;
  const launchDateLabel = getTargetLaunchDateLabel(7);

  const buildSpec = {
    ticketId,
    launchDateLabel,
    source: 'smartsites-post-checkout-kickoff',
    eventCategory: 'SALE',
    name,
    businessName,
    phone,
    email: cleanEmail,
    cleanEmail,
    planLabel: String(body.planLabel || body.ownershipPreference || '12-Month Rent-to-Own ($297/mo)').trim(),
    ownershipPreference: String(
      body.planLabel || body.ownershipPreference || '12-Month Rent-to-Own ($297/mo)'
    ).trim(),
    industry: String(
      body.industry || 'Home Services & Contracting (Remodel, Roof, Trades)'
    ).trim(),
    websiteOrGbp: String(body.websiteOrGbp || 'No current website — build from scratch').trim(),
    brandNotes: String(body.brandNotes || '').trim(),
    serviceArea: String(body.serviceArea || '').trim(),
    businessPhonePreference: String(body.businessPhonePreference || '').trim(),
    topServices: String(body.topServices || '').trim(),
    pricingMode: String(body.pricingMode || 'Collect project photos & scope first').trim(),
    pricingNotes: String(body.pricingNotes || '').trim(),
    calendarPreference: String(body.calendarPreference || '').trim(),
    extraNotes: String(body.extraNotes || '').trim(),
    timestamp: new Date().toISOString()
  };

  const adminFormattedPricing = [
    buildSpec.pricingMode,
    buildSpec.pricingNotes,
    buildSpec.calendarPreference ? `Scheduling: ${buildSpec.calendarPreference}` : '',
    buildSpec.brandNotes ? `Brand/Logo: ${buildSpec.brandNotes}` : '',
    buildSpec.extraNotes ? `Notes: ${buildSpec.extraNotes}` : ''
  ]
    .filter(Boolean)
    .join(' • ');

  const [buyerConfirmRes, adminAlertRes] = await Promise.allSettled([
    dispatchSmartSiteKickoffConfirmation({ spec: buildSpec }),
    dispatchAdminLeadAndSaleNotification({
      eventCategory: 'SALE',
      lead: {
        ...buildSpec,
        id: ticketId,
        typicalPricing: adminFormattedPricing,
        missedCallHandling: buildSpec.businessPhonePreference,
        primaryGoal: `Target Day-7 Preview & Login Ready By ${launchDateLabel}`
      }
    })
  ]);

  const buyerConfirmVal =
    buyerConfirmRes.status === 'fulfilled' ? buyerConfirmRes.value : null;
  const adminNotificationReceipt =
    adminAlertRes.status === 'fulfilled' ? adminAlertRes.value : null;

  try {
    ingestInboundWebhookReply({
      provider: 'TWILIO',
      fromPhone: buildSpec.phone,
      fromEmail: buildSpec.cleanEmail,
      fromName: `${buildSpec.name} (${buildSpec.businessName})`,
      rawBody: `[🛠️ SMART SITE 7-DAY BUILD SPEC #${ticketId}] ${buildSpec.name} @ ${buildSpec.businessName} • Plan: ${buildSpec.planLabel} • Site/GBP: ${buildSpec.websiteOrGbp} • Area: ${buildSpec.serviceArea} • Services: ${buildSpec.topServices} • Calculator: ${buildSpec.pricingMode} • Preview Due: ${launchDateLabel}`
    });
  } catch (_storeErr) {
    // Non-blocking store sync
  }

  let webhookForwarded = false;
  if (process.env.LEAD_WEBHOOK_URL) {
    try {
      const resp = await fetch(process.env.LEAD_WEBHOOK_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(buildSpec)
      });
      webhookForwarded = resp.ok;
    } catch (_err) {
      webhookForwarded = false;
    }
  }

  return res.status(200).json({
    ok: true,
    ticketId,
    launchDateLabel,
    webhookForwarded,
    spec: buildSpec,
    buyerSmsReceipt: buyerConfirmVal ? buyerConfirmVal.buyerSmsReceipt : null,
    buyerEmailReceipt: buyerConfirmVal ? buyerConfirmVal.buyerEmailReceipt : null,
    adminNotificationReceipt,
    smsPreview: buyerConfirmVal ? buyerConfirmVal.smsPreview : ''
  });
};
