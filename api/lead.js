/**
 * Vercel Serverless Endpoint: /api/lead
 * Captures 2-Step "50% Progress" Popup Modal leads, Booking requests, and Instant AI SMS Demo triggers.
 * Dispatches the live 3-second Welcome SMS (matching the watch.html marquee & walkthrough video +
 * queuing their custom mock-up site to try soon) and supports downstream webhook forwarding.
 */

function parseEmailAndBusinessName(rawEmailInput = '', explicitBusinessName = '', fallbackNameInput = '') {
  const combinedForEmail = [rawEmailInput, fallbackNameInput, explicitBusinessName].filter(Boolean).join(' ');
  const emailMatch = combinedForEmail.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/);
  const cleanEmail = emailMatch ? emailMatch[0] : '';

  const explicitBiz = String(explicitBusinessName || '').replace(cleanEmail, '').trim();
  if (explicitBiz) {
    return { cleanEmail, businessName: explicitBiz };
  }

  // Extract business name if user entered "john@miller.com (Miller Remodeling)" or "john@gmail.com - Sweet Tooth Bakery"
  const raw = String(rawEmailInput || '').trim();
  let remainder = raw
    .replace(cleanEmail, '')
    .replace(/^[\s\-–—•|/(),:]+|[\s\-–—•|/(),:]+$/g, '')
    .replace(/^\((.*)\)$/, '$1')
    .trim();

  if (remainder.length >= 2) {
    return { cleanEmail, businessName: remainder };
  }

  return { cleanEmail, businessName: '' };
}

function buildWelcomeSmsBody(lead, mockupUrl = '') {
  const firstName = String(lead.name || 'there').trim().split(/\s+/)[0] || 'there';
  const bizLabel = lead.businessName ? lead.businessName : 'your business';

  if (lead.source === 'nb-guinea-pig-survey') {
    return `⚡ Howdy ${firstName}! We received your New Braunfels 30-Day "Guinea Pig" Smart Site application & build survey for ${bizLabel}. We're manually reviewing the 10 local NB slots right now and will text you here as soon as your 7-day build is approved! Reply anytime with questions.`;
  }

  if (lead.source === 'nb-runner-up-special') {
    return `⚡ Howdy ${firstName}! Your New Braunfels Runner-Up Discount slot (${lead.ownershipPreference || '$197/mo Rent-to-Own'}) for ${bizLabel} is reserved! Reply READY here (or with any questions) and we'll text over your private checkout link to kick off your 7-day build.`;
  }

  if (lead.source === 'stripe-checkout-completed') {
    return `🎉 Welcome to Tiberius Smart Sites, ${firstName}! Your Stripe checkout (${lead.planLabel || lead.ownershipPreference}) is confirmed and your 7-day custom build slot for ${bizLabel} is locked in. Complete your 2-minute Build Kickoff at https://www.tiberius.ai/smartsites/onboarding (we also emailed your pre-filled link — reply here anytime!)`;
  }

  if (lead.question) {
    return `⚡ Tiberius 24/7 AI Concierge: Thanks for asking "${lead.question.slice(
      0,
      75
    )}"! Our team will also be making a custom Smart Site mock-up for ${bizLabel} for you to try soon. Reply here anytime with your business type + city or follow-up questions!`;
  }

  if (lead.source === 'alfred-crimson-live-demo' || lead.source === 'vesper-live-demo') {
    return `Vesper here at Tiberius AI (+1 830-360-8517): catching your ${lead.industry || 'business'} missed-call test right away! In your business, I greet missed callers, qualify their request, and alert Alfred so you can tap OK before booking. Reply anytime or start your $0.00 7-day trial at https://www.tiberius.ai/signup`;
  }

  if (lead.source === 'ai-employee-trial-started' || lead.source === 'ai-employee-handoff') {
    const rawFirst = String(lead.name || '').trim().split(/\s+/)[0];
    const greetName = rawFirst ? `Hi ${rawFirst}, we` : 'We';
    const planText = String(lead.planLabel || lead.ownershipPreference || '');
    const isStage2 = /stage\s*2|vesper|office-manager/i.test(planText);
    if (isStage2) {
      return `Tiberius AI: ${greetName} received your Alfred and Vesper setup request for ${bizLabel}. $0 charged. No card required. To help us set up Vesper, reply with the business number you want to forward missed calls from and where you'd like the call summaries sent. We'll send your portal invite once it's ready.`;
    }
    return `Tiberius AI: ${greetName} received your Alfred setup request for ${bizLabel}. $0 charged. No card required. We'll send your portal invite once it's ready. Reply here with any questions.`;
  }

  if (
    lead.source === 'ai-employee-pre-trial-signup' ||
    lead.source === 'ai-employee-quick-trial-form' ||
    lead.source === 'ai-employee-duo-quick-trial'
  ) {
    return `Tiberius AI: Hi ${firstName}, finish requesting setup for your 7-day free trial ($0 today, no card required) for ${bizLabel} at https://www.tiberius.ai/signup or reply here with any questions.`;
  }

  if (lead.source === 'home-3-sec-sms-simulator') {
    return `⚡ Tiberius 3-Second AI Text Demo (${lead.industry}): Delivered in under 3 seconds! This is how fast your Smart Site texts back missed calls and new leads. Reply with your business name + city if you want us to build a free custom Smart Site mock-up ($0, no card) for your shop!`;
  }

  if (lead.source === 'free-custom-mockup-request') {
    const greeting = lead.name ? `Howdy ${firstName}!` : 'Howdy!';
    const previewPart = mockupUrl
      ? `Your FREE custom Smart Site mock-up + 3-benefit breakdown for ${bizLabel} ($0, no credit card) is ready: ${mockupUrl}`
      : `Your FREE custom Smart Site mock-up + 3-benefit breakdown for ${bizLabel} is ready ($0, no credit card).`;
    return `⚡ ${greeting} It's Alfred at Tiberius AI—here's your 3-sec AI text demo! ${previewPart}${lead.cleanEmail ? ' (Desktop copy emailed too!)' : ''} Reply anytime with questions!`;
  }

  if (mockupUrl) {
    return `⚡ Hey ${firstName}! It's Alfred from Tiberius Smart Sites. Here is your live 3-sec AI text demo + interactive Smart Site mock-up for ${bizLabel}: ${mockupUrl} — Reply anytime to test how fast our AI texts back!`;
  }

  return `⚡ Hey ${firstName}! It's Alfred from Tiberius Smart Sites. Here is your live 3-second AI text demo! Our Texas team has queued your free custom Smart Site mock-up + 3-benefit breakdown for ${bizLabel} ($0, no card). Reply with your main service + city or ask any question to test how fast our AI texts back!`;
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
      service: 'Tiberius Smart Sites Lead & SMS Demo Webhook',
      status: 'active'
    });
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ ok: false, error: 'Method not allowed' });
  }

  const payload = req.body || {};
  const { cleanEmail, businessName } = parseEmailAndBusinessName(
    payload.email || '',
    payload.businessName || '',
    payload.name || ''
  );
  const cleanedPersonName = String(payload.name || '').replace(cleanEmail, '').trim();

  // Extract city if businessName includes ", City" (e.g. "Callahan Remodeling, New Braunfels")
  let parsedBizName = businessName;
  let inferredCity = payload.serviceArea || '';
  if (businessName.includes(',') && !inferredCity) {
    const parts = businessName.split(',').map((s) => s.trim()).filter(Boolean);
    if (parts.length >= 2) {
      parsedBizName = parts[0];
      inferredCity = parts.slice(1).join(', ');
    }
  }

  const enrichedLead = {
    id: `lead_${Date.now()}`,
    industry: payload.industry || 'Home Services & Contracting (Remodel, Roof, Trades)',
    name: cleanedPersonName,
    role: payload.role || '',
    businessName: parsedBizName,
    phone: payload.phone || '',
    email: payload.email || cleanEmail || '',
    cleanEmail,
    websiteOrGbp: payload.websiteOrGbp || '',
    serviceArea: inferredCity,
    yearsInBusiness: payload.yearsInBusiness || '',
    topServices: payload.topServices || '',
    typicalPricing: payload.typicalPricing || '',
    missedCallHandling: payload.missedCallHandling || '',
    primaryGoal: payload.primaryGoal || '',
    confirmedNbLegit: Boolean(payload.confirmedNbLegit),
    question: payload.question || '',
    ownershipPreference:
      payload.planLabel || payload.ownershipPreference || '$297/mo 12-Month Rent-to-Own',
    planLabel: payload.planLabel || payload.ownershipPreference || '',
    amountPaid: payload.amountPaid || '',
    locationTag: payload.locationTag || 'default',
    selectedDemo: payload.selectedDemo || null,
    source: payload.source || '2-step-50-progress-modal',
    eventCategory: payload.eventCategory || '',
    timestamp: new Date().toISOString()
  };

  let smsReceipt = null;
  let buyerEmailReceipt = null;
  let mockupEmailReceipt = null;
  let mockupUrl = null;
  let onboardingUrl = null;
  let adminNotificationReceipt = null;
  const cleanPhoneDigits = String(enrichedLead.phone || '').replace(/\D/g, '');
  const isPostCheckoutSale = enrichedLead.source === 'stripe-checkout-completed';
  const isAiEmployeeOrRecon = /^(ai-employee|alfred-crimson|recon)/i.test(enrichedLead.source);
  const shouldSmsProspect =
    !payload.skipSms &&
    cleanPhoneDigits.length >= 10 &&
    enrichedLead.source !== 'stripe-checkout-initiated';

  // Fast live website enrichment & 3-leak X-Ray when generating a Smart Site preview
  let leakReport = null;
  if (!isPostCheckoutSale && !isAiEmployeeOrRecon) {
    try {
      const { runSiteLeakXRay } = require('../workers/enrichment/site-leak-xray');
      const rawSiteCandidate = enrichedLead.websiteOrGbp ||
        (/\.[a-z]{2,}/i.test(enrichedLead.businessName) && !enrichedLead.businessName.includes(' ')
          ? enrichedLead.businessName
          : '');
      const normalizedSiteUrl = rawSiteCandidate
        ? /^https?:\/\//i.test(rawSiteCandidate)
          ? rawSiteCandidate
          : `https://${rawSiteCandidate}`
        : '';

      if (normalizedSiteUrl && !enrichedLead.websiteOrGbp) {
        enrichedLead.websiteOrGbp = normalizedSiteUrl;
      }

      leakReport = await runSiteLeakXRay(
        {
          companyName: enrichedLead.businessName || 'Your Business',
          primaryTrade: enrichedLead.industry,
          city: enrichedLead.serviceArea || 'New Braunfels',
          websiteUrl: normalizedSiteUrl
        },
        { fetchLiveDom: Boolean(normalizedSiteUrl), timeoutMs: 2000 }
      );

      if (
        leakReport &&
        leakReport.domTelemetry &&
        leakReport.domTelemetry.pageTitle &&
        (!enrichedLead.businessName || /\.[a-z]{2,}/i.test(enrichedLead.businessName))
      ) {
        const cleanTitle = leakReport.domTelemetry.pageTitle.split(/[|–—•-]/)[0].trim();
        if (cleanTitle.length >= 2 && cleanTitle.length <= 55) {
          enrichedLead.businessName = cleanTitle;
        }
      }
    } catch (_xrayErr) {
      leakReport = null;
    }
  }

  try {
    const {
      sendMasterTwilioSmsToContractor,
      dispatchAdminLeadAndSaleNotification,
      dispatchSmartSitePostCheckoutBuyerWelcome,
      buildSmartSiteMockupPreviewUrl,
      dispatchSmartSiteCustomMockupEmail
    } = require('../workers/comms-dispatcher');

    if (!isPostCheckoutSale && !isAiEmployeeOrRecon && (enrichedLead.businessName || enrichedLead.cleanEmail || enrichedLead.source === 'free-custom-mockup-request')) {
      mockupUrl = buildSmartSiteMockupPreviewUrl(enrichedLead, 'https://www.tiberius.ai');
      if (!enrichedLead.primaryGoal) {
        enrichedLead.primaryGoal = `Generated Preview: ${mockupUrl}`;
      }
    }

    const smsBody = buildWelcomeSmsBody(enrichedLead, mockupUrl || '');

    const resolvedCategory =
      enrichedLead.eventCategory ||
      (isPostCheckoutSale
        ? 'SALE'
        : enrichedLead.source === 'stripe-checkout-initiated'
        ? 'CHECKOUT_INITIATED'
        : enrichedLead.source === 'nb-guinea-pig-survey'
        ? 'TRIAL'
        : 'LEAD');

    if (isPostCheckoutSale) {
      const [buyerWelcomeRes, adminAlertRes] = await Promise.allSettled([
        dispatchSmartSitePostCheckoutBuyerWelcome({
          lead: enrichedLead,
          sendSms: shouldSmsProspect,
          sendEmail: Boolean(enrichedLead.cleanEmail)
        }),
        dispatchAdminLeadAndSaleNotification({
          lead: enrichedLead,
          eventCategory: resolvedCategory
        })
      ]);

      const welcomeVal =
        buyerWelcomeRes.status === 'fulfilled' ? buyerWelcomeRes.value : null;
      smsReceipt = welcomeVal ? welcomeVal.buyerSmsReceipt : null;
      buyerEmailReceipt = welcomeVal ? welcomeVal.buyerEmailReceipt : null;
      onboardingUrl = welcomeVal ? welcomeVal.onboardingUrl : null;
      adminNotificationReceipt =
        adminAlertRes.status === 'fulfilled' ? adminAlertRes.value : null;
    } else {
      const shouldEmailMockup =
        Boolean(enrichedLead.cleanEmail) && !isAiEmployeeOrRecon && Boolean(mockupUrl);

      const [prospectSmsRes, prospectMockupEmailRes, adminAlertRes] = await Promise.allSettled([
        shouldSmsProspect
          ? sendMasterTwilioSmsToContractor({
              toPhone: enrichedLead.phone,
              bodyText: smsBody
            })
          : Promise.resolve(null),
        shouldEmailMockup
          ? dispatchSmartSiteCustomMockupEmail({
              lead: enrichedLead,
              mockupUrl,
              leakReport
            })
          : Promise.resolve(null),
        dispatchAdminLeadAndSaleNotification({
          lead: enrichedLead,
          eventCategory: resolvedCategory
        })
      ]);

      smsReceipt = prospectSmsRes.status === 'fulfilled' ? prospectSmsRes.value : null;
      mockupEmailReceipt =
        prospectMockupEmailRes.status === 'fulfilled' ? prospectMockupEmailRes.value : null;
      buyerEmailReceipt = mockupEmailReceipt;
      adminNotificationReceipt =
        adminAlertRes.status === 'fulfilled' ? adminAlertRes.value : null;
    }
    enrichedLead._smsPreview = smsBody;
  } catch (_err) {
    smsReceipt = null;
  }
  const smsBody = enrichedLead._smsPreview || buildWelcomeSmsBody(enrichedLead, mockupUrl || '');
  delete enrichedLead._smsPreview;

  if (cleanPhoneDigits.length >= 10 || enrichedLead.cleanEmail || enrichedLead.name) {
    // Record the Smart Site lead, trial, or sale in the Conversation Room so replies thread cleanly
    try {
      const { ingestInboundWebhookReply } = require('../db/store');
      let leadSummary = `[🎯 FREE SMART SITE MOCK-UP QUEUED] ${
        enrichedLead.name || 'Owner'
      } (${enrichedLead.businessName || enrichedLead.industry}) • Phone: ${
        enrichedLead.phone || 'N/A'
      } • Web/Email: ${enrichedLead.websiteOrGbp || enrichedLead.email || 'N/A'} • Offer: ${
        enrichedLead.ownershipPreference
      }`;

      if (enrichedLead.source === 'nb-guinea-pig-survey') {
        leadSummary = `[NB 30-DAY GUINEA PIG APPLICATION] ${enrichedLead.name || 'Owner'} (${
          enrichedLead.role || 'Owner'
        }) @ ${enrichedLead.businessName || 'NB Business'} • Industry: ${
          enrichedLead.industry
        } • Phone: ${enrichedLead.phone} • Email: ${
          enrichedLead.cleanEmail || enrichedLead.email || 'N/A'
        } • Web/GBP: ${enrichedLead.websiteOrGbp || 'None'} • Area: ${
          enrichedLead.serviceArea || 'New Braunfels'
        } (${enrichedLead.yearsInBusiness || 'N/A'}) • Top Services: ${
          enrichedLead.topServices || 'N/A'
        } • Pricing: ${enrichedLead.typicalPricing || 'N/A'} • Missed Calls: ${
          enrichedLead.missedCallHandling || 'N/A'
        } • #1 Goal: ${enrichedLead.primaryGoal || 'N/A'}`;
      } else if (enrichedLead.source === 'nb-runner-up-special') {
        leadSummary = `[NB RUNNER-UP DISCOUNT CLAIMED] ${enrichedLead.name || 'Owner'} @ ${
          enrichedLead.businessName || enrichedLead.industry
        } • Selected Discount Plan: ${enrichedLead.ownershipPreference} • Phone: ${
          enrichedLead.phone
        } • Email: ${enrichedLead.cleanEmail || enrichedLead.email || 'N/A'} • Web/Notes: ${
          enrichedLead.websiteOrGbp || 'N/A'
        }`;
      } else if (enrichedLead.source === 'stripe-checkout-completed') {
        leadSummary = `[💸 STRIPE SALE CONFIRMED] ${enrichedLead.name || 'Customer'} (${
          enrichedLead.businessName || enrichedLead.industry
        }) • Plan: ${enrichedLead.ownershipPreference} • Phone: ${
          enrichedLead.phone || 'N/A'
        } • Email: ${enrichedLead.cleanEmail || enrichedLead.email || 'N/A'}`;
      } else if (enrichedLead.source === 'stripe-checkout-initiated') {
        leadSummary = `[💳 STRIPE CHECKOUT CLICKED] ${enrichedLead.name || 'Prospect'} (${
          enrichedLead.businessName || enrichedLead.industry
        }) • Plan: ${enrichedLead.ownershipPreference} • Phone: ${
          enrichedLead.phone || 'N/A'
        } • Email: ${enrichedLead.cleanEmail || enrichedLead.email || 'N/A'}`;
      }

      ingestInboundWebhookReply({
        provider: 'TWILIO',
        fromPhone: enrichedLead.phone || undefined,
        fromEmail: enrichedLead.cleanEmail || undefined,
        fromName: enrichedLead.businessName
          ? `${enrichedLead.name || 'Lead'} (${enrichedLead.businessName})`
          : enrichedLead.name || 'Smart Site Lead',
        rawBody: enrichedLead.question
          ? `${leadSummary} • Question: "${enrichedLead.question}"`
          : leadSummary
      });
    } catch (_storeErr) {
      // Non-blocking store sync
    }
  }

  let webhookForwarded = false;
  if (process.env.LEAD_WEBHOOK_URL) {
    try {
      const resp = await fetch(process.env.LEAD_WEBHOOK_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(enrichedLead)
      });
      webhookForwarded = resp.ok;
    } catch (_err) {
      webhookForwarded = false;
    }
  }

  return res.status(200).json({
    ok: true,
    webhookForwarded,
    smsDispatched: shouldSmsProspect,
    smsReceipt,
    buyerEmailReceipt,
    mockupEmailReceipt,
    mockupUrl,
    onboardingUrl,
    adminNotificationReceipt,
    lead: enrichedLead,
    smsPreview: smsBody
  });
};
