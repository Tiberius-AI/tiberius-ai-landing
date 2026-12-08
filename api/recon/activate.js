/**
 * POST /api/recon/activate
 * Activates a Contractor's 7-Day Territory Test Drive, registers the Zip Code Lock,
 * generates their tailored 7:00 AM Morning Briefing (3 Unlocked + 9 Locked Overflow Cards),
 * and optionally forwards the activation event to LEAD_WEBHOOK_URL.
 */

const {
  activateTerritory,
  updateContractorKnowledgeBase,
  processBriefingAction
} = require('../../db/store');
const { setSessionCookie } = require('../../db/auth');
const {
  dispatchViaResendEmail,
  sendMasterTwilioSmsToContractor,
  dispatchAdminLeadAndSaleNotification
} = require('../../workers/comms-dispatcher');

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
      service: 'Tiberius Recon Territory Activation & Post-Pay Onboarding Endpoint',
      status: 'online'
    });
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ ok: false, error: 'Method not allowed' });
  }

  const body = req.body || {};
  const isSmartSiteOnboarding = Boolean(
    body.isSmartSiteOnboarding ||
      body.smartSiteMode ||
      body.productMode === 'smart_site'
  );
  const rawPassword =
    (body.password && String(body.password).trim()) ||
    (body.accountPassword && String(body.accountPassword).trim()) ||
    String(body.territoryZip || body.zipCode || '78130').trim();

  const activation = activateTerritory({
    primaryTrade: body.primaryTrade || body.trade || 'Commercial Concrete',
    businessCategory: body.businessCategory || body.primaryTrade || body.trade || '',
    tierLevel: body.tierLevel || body.tier || 'Tier 2: Commercial Permits',
    smartSitePlan: isSmartSiteOnboarding
      ? body.smartSitePlan || body.planLabel || body.tierLevel || '12-Month Rent-to-Own ($297/mo)'
      : undefined,
    productMode: isSmartSiteOnboarding ? 'smart_site' : 'recon',
    calendarPreference: body.calendarPreference || '',
    includeSmartSiteBundle: isSmartSiteOnboarding
      ? true
      : Boolean(
          body.includeSmartSiteBundle !== undefined
            ? body.includeSmartSiteBundle
            : body.smartSiteBundle
        ),
    territoryZip: body.territoryZip || body.zipCode || '75024',
    mobilePhone: body.mobilePhone || body.phone || '(555) 234-5678',
    bestEmail: body.workEmail || body.bestEmail || body.email || 'you@company.com',
    companyName: body.companyName || '',
    ownerName: body.ownerName || '',
    websiteUrl: body.websiteUrl || '',
    minPermitValuation: Number(body.minPermitValuation || body.minValuation || 100000),
    accountPassword: rawPassword,
    isRealClient: Boolean(
      isSmartSiteOnboarding || body.isPaidOnboarding || body.unlockAllCards || body.stripeTrialCheckout
    )
  });

  const magicToken = activation.briefing.magicToken;

  // Apply custom Shop Knowledge Base fields if provided during onboarding
  if (body.knowledgeBase && typeof body.knowledgeBase === 'object') {
    const kbIn = body.knowledgeBase;
    const normalizedKb = {
      ...kbIn,
      tradeCategory: kbIn.tradeCategory || body.primaryTrade || undefined,
      crewAndLicenseBadge: kbIn.crewAndLicenseBadge || undefined,
      coreCapabilities: kbIn.coreCapabilities || kbIn.coreServices || undefined,
      coreServices: kbIn.coreServices || kbIn.coreCapabilities || undefined,
      proofByArchetype:
        kbIn.proofByArchetype && typeof kbIn.proofByArchetype === 'object'
          ? kbIn.proofByArchetype
          : undefined,
      proofAngles: Array.isArray(kbIn.proofAngles) ? kbIn.proofAngles : undefined,
      certificationsAndBonding:
        kbIn.certificationsAndBonding || kbIn.certsAndBonding || undefined,
      proofProjects:
        kbIn.proofProjects || kbIn.recentCompletedProof || undefined,
      signatureGuarantee:
        kbIn.signatureGuarantee || kbIn.warrantyAndGuarantee || kbIn.uniqueGuarantee || undefined,
      warrantyAndGuarantee:
        kbIn.warrantyAndGuarantee || kbIn.signatureGuarantee || kbIn.uniqueGuarantee || undefined,
      idealJobProfile:
        kbIn.idealJobProfile || kbIn.idealProjectTypes || undefined
    };
    const kbResult = updateContractorKnowledgeBase({
      token: magicToken,
      knowledgeBase: normalizedKb
    });
    if (kbResult && kbResult.ok && kbResult.contractor) {
      activation.contractor = kbResult.contractor;
    }
  }

  // If this is a post-checkout / 7-day free trial onboarding activation, unlock full daily queue immediately
  if (body.isPaidOnboarding || body.unlockAllCards || body.stripeTrialCheckout) {
    const unlockedRes = processBriefingAction({
      token: magicToken,
      action: 'unlock-full-queue',
      upgradeTier: body.tierLevel || activation.contractor.tierLevel
    });
    if (unlockedRes && unlockedRes.briefing && Array.isArray(unlockedRes.briefing.cards)) {
      activation.briefing.unlockedCount = unlockedRes.briefing.cards.filter((c) => !c.isLockedOverflow).length;
      activation.briefing.lockedOverflowCount = unlockedRes.briefing.cards.filter((c) => c.isLockedOverflow).length;
    }
  }

  if (activation.sessionToken) {
    setSessionCookie(res, activation.sessionToken);
  }

  let welcomeEmailReceipt = null;
  let welcomeSmsReceipt = null;

  if (body.sendWelcomeCredentials) {
    const loginUrl = isSmartSiteOnboarding
      ? 'https://www.tiberius.ai/login?smart_site=1'
      : 'https://www.tiberius.ai/recon/login';
    const briefingUrl = isSmartSiteOnboarding
      ? `https://www.tiberius.ai/briefing?token=${encodeURIComponent(magicToken)}`
      : `https://www.tiberius.ai/recon/briefing?token=${encodeURIComponent(magicToken)}`;
    const inboxUrl = isSmartSiteOnboarding
      ? `https://www.tiberius.ai/inbox?token=${encodeURIComponent(magicToken)}`
      : `https://www.tiberius.ai/recon/inbox?token=${encodeURIComponent(magicToken)}`;
    const commandUrl = isSmartSiteOnboarding
      ? `https://www.tiberius.ai/command?token=${encodeURIComponent(magicToken)}`
      : `https://www.tiberius.ai/recon/command?token=${encodeURIComponent(magicToken)}`;

    const onboardSnapshotB64 = Buffer.from(
      JSON.stringify({
        contractor: {
          ...activation.contractor,
          magicToken,
          isRealClient: true
        },
        rawPassword
      }),
      'utf8'
    ).toString('base64');

    const escapeHtml = (str) =>
      String(str || '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');

    if (isSmartSiteOnboarding) {
      const planSummary =
        activation.contractor.smartSitePlan ||
        activation.contractor.tierLevel ||
        '12-Month Rent-to-Own ($297/mo)';
      const cityLabel = `${activation.availability.city}, ${activation.availability.state || 'TX'}`;
      const emailBody = [
        `Welcome to Tiberius Smart Sites™, ${activation.contractor.ownerName}!`,
        ``,
        `Your 60-second business dossier and service area (${activation.briefing.territoryZip} • ${cityLabel}) for ${activation.contractor.companyName} are locked in for our Texas 7-day build team.`,
        `Confirmed Ownership Plan: ${planSummary}`,
        ``,
        `=========================================`,
        `YOUR CLIENT LOGIN CREDENTIALS`,
        `=========================================`,
        `• Client Login Portal: ${loginUrl}`,
        `• Login Email / Phone: ${activation.contractor.workEmail} (or ${activation.contractor.mobilePhone})`,
        `• Password: ${rawPassword}`,
        `• Backup Territory PIN: ${activation.contractor.accessPin}`,
        ``,
        `=========================================`,
        `YOUR DIRECT SMART SITE WORKSPACE LINKS`,
        `=========================================`,
        `• Lead & Review Conversation Room: ${inboxUrl}`,
        `• Business & AI Knowledge Base: ${commandUrl}`,
        `• Local Opportunity Queue (Bonus): ${briefingUrl}`,
        ``,
        `WHAT HAPPENS OVER THE NEXT 7 DAYS:`,
        `• Days 2–5: We build your custom Smart Site, photo/ballpark quote calculator, 3-second missed-call text rescue, and automated 5-star Google review engine.`,
        `• Day 7 Go-Live: We text a private live preview link straight to ${activation.contractor.mobilePhone} so you can review, request tweaks by text, and launch — backed by our 30-Day 100% Money-Back Guarantee.`,
        ``,
        `— Tiberius Smart Sites™ Build Team`
      ].join('\n');

      const htmlBody = `
      <div style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;max-width:640px;margin:0 auto;padding:26px 22px;background:#0F172A;border:1px solid #1E293B;border-radius:16px;color:#F8FAFC;">
        <span style="display:inline-block;padding:5px 12px;border-radius:999px;background:rgba(34,197,94,0.18);border:1px solid #4ADE80;color:#86EFAC;font-family:monospace;font-size:11px;font-weight:800;">
          ✓ SMART SITE DOSSIER SAVED • CLIENT LOGIN ACTIVE
        </span>
        <h2 style="margin:14px 0 6px;font-size:22px;color:#FFFFFF;">
          Welcome to Tiberius Smart Sites™, ${escapeHtml(activation.contractor.ownerName)}!
        </h2>
        <p style="margin:0 0 18px;font-size:14px;line-height:1.55;color:#CBD5E1;">
          Your build profile for <strong style="color:#FBBF24;">${escapeHtml(
            activation.contractor.companyName
          )}</strong> (${escapeHtml(activation.briefing.territoryZip)} • ${escapeHtml(
        cityLabel
      )}) is locked in under <strong style="color:#FFFFFF;">${escapeHtml(planSummary)}</strong>.
        </p>
        <div style="padding:16px;border-radius:12px;background:#1E293B;border:1px solid #334155;margin-bottom:18px;font-size:13.5px;line-height:1.7;color:#E2E8F0;">
          <div style="font-family:monospace;font-size:11px;font-weight:800;color:#FBBF24;margin-bottom:6px;">🔐 YOUR CLIENT LOGIN CREDENTIALS</div>
          <div><strong>Login Portal:</strong> <a href="${escapeHtml(
            loginUrl
          )}" style="color:#60A5FA;">${escapeHtml(loginUrl)}</a></div>
          <div><strong>Login Email / Phone:</strong> ${escapeHtml(
            activation.contractor.workEmail
          )} (or ${escapeHtml(activation.contractor.mobilePhone)})</div>
          <div><strong>Password:</strong> <code style="background:#0F172A;padding:2px 6px;border-radius:4px;color:#4ADE80;font-weight:700;">${escapeHtml(
            rawPassword
          )}</code></div>
          <div><strong>Backup PIN:</strong> <code style="background:#0F172A;padding:2px 6px;border-radius:4px;color:#FBBF24;font-weight:700;">${escapeHtml(
            activation.contractor.accessPin
          )}</code></div>
        </div>
        <div style="margin-bottom:18px;">
          <a href="${escapeHtml(
            inboxUrl
          )}" style="display:inline-block;margin-right:10px;margin-bottom:8px;padding:12px 18px;border-radius:10px;background:#16A34A;color:#FFFFFF;font-size:13.5px;font-weight:800;text-decoration:none;">
            💬 Open Lead &amp; Review Inbox →
          </a>
          <a href="${escapeHtml(
            commandUrl
          )}" style="display:inline-block;margin-bottom:8px;padding:12px 18px;border-radius:10px;background:#2563EB;color:#FFFFFF;font-size:13.5px;font-weight:800;text-decoration:none;">
            🧠 View Business &amp; AI Dossier →
          </a>
        </div>
        <p style="margin:0;font-size:12.5px;line-height:1.55;color:#94A3B8;">
          Our Texas build team is now constructing your custom Smart Site &amp; 3-second AI text agent (Days 2–5) and will text your private live preview link to <strong>${escapeHtml(
            activation.contractor.mobilePhone
          )}</strong> by Day 7. Reply anytime with questions!
        </p>
      </div><!-- TIBERIUS_ONBOARD_JSON:${onboardSnapshotB64} -->`;

      welcomeEmailReceipt = await dispatchViaResendEmail({
        contractor: {
          ownerName: 'Tiberius Smart Sites Onboarding',
          companyName: 'Tiberius AI',
          workEmail: 'admin@tiberius.ai'
        },
        recipientEmail: activation.contractor.workEmail,
        recipientName: activation.contractor.ownerName,
        subject: `Welcome to Tiberius Smart Sites™: Your Login Credentials & Client Inbox (${activation.contractor.companyName})`,
        bodyText: emailBody,
        htmlBody,
        token: magicToken,
        threadId: 'onboarding-welcome'
      });

      const smsBody = `🎉 Welcome to Tiberius Smart Sites, ${
        (activation.contractor.ownerName || 'Partner').split(' ')[0]
      }! Your login for ${
        activation.contractor.companyName
      } is live & our Texas team has your 7-day build dossier. Sign in at https://www.tiberius.ai/login (Email: ${
        activation.contractor.workEmail
      } | Pass: ${rawPassword}) or open your Lead & Review Inbox: ${inboxUrl}`;

      welcomeSmsReceipt = await sendMasterTwilioSmsToContractor({
        toPhone: activation.contractor.mobilePhone,
        bodyText: smsBody
      });
    } else {
      const emailBody = [
        `Welcome to Tiberius Recon™, ${activation.contractor.ownerName}!`,
        ``,
        `Your territory (${activation.briefing.territoryZip} • ${activation.briefing.metroCity}) and Shop Knowledge Base for ${activation.contractor.companyName} are now locked and active.`,
        ``,
        `=========================================`,
        `YOUR LOGIN CREDENTIALS`,
        `=========================================`,
        `• Login Portal: ${loginUrl}`,
        `• Login Email / Phone: ${activation.contractor.workEmail} (or ${activation.contractor.mobilePhone})`,
        `• Password: ${rawPassword}`,
        `• Backup Territory PIN: ${activation.contractor.accessPin}`,
        ``,
        `=========================================`,
        `YOUR DIRECT WORKSPACE LINKS`,
        `=========================================`,
        `• 07:00 AM Morning Briefing Cards: ${briefingUrl}`,
        `• 3-Pane Reply & Follow-Up Room: ${inboxUrl}`,
        `• Shop Knowledge Base & Territory Command: ${commandUrl}`,
        ``,
        `Your Digital Scout will sweep ${activation.briefing.portalName} and ${activation.briefing.countyCad} tonight at 2:00 AM and text your cell (${activation.contractor.mobilePhone}) at 6:45 AM.`,
        ``,
        `Tiberius AI Command`
      ].join('\n');

      const htmlBody = `<pre style="font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace; font-size: 13px; line-height: 1.55; white-space: pre-wrap;">${escapeHtml(
        emailBody
      )}</pre><!-- TIBERIUS_ONBOARD_JSON:${onboardSnapshotB64} -->`;

      welcomeEmailReceipt = await dispatchViaResendEmail({
        contractor: {
          ownerName: 'Tiberius Recon Onboarding',
          companyName: 'Tiberius AI',
          workEmail: 'admin@tiberius.ai'
        },
        recipientEmail: activation.contractor.workEmail,
        recipientName: activation.contractor.ownerName,
        subject: `Welcome to Tiberius Recon™: Your Login Credentials & ${activation.briefing.territoryZip} Territory Links`,
        bodyText: emailBody,
        htmlBody,
        token: magicToken,
        threadId: 'onboarding-welcome'
      });

      const smsBody = `☕ Welcome to Tiberius Recon, ${
        (activation.contractor.ownerName || 'Partner').split(' ')[0]
      }! Your ${activation.briefing.territoryZip} territory for ${
        activation.contractor.companyName
      } is live. Login at ${loginUrl} (Email: ${
        activation.contractor.workEmail
      } | Pass: ${rawPassword}) or open your 7:00 AM Briefing directly: ${briefingUrl}`;

      welcomeSmsReceipt = await sendMasterTwilioSmsToContractor({
        toPhone: activation.contractor.mobilePhone,
        bodyText: smsBody
      });
    }
  }

  const isSaleOnboarding = Boolean(
    body.isPaidOnboarding || body.unlockAllCards || body.stripeTrialCheckout
  );
  let adminNotificationReceipt = null;
  try {
    const kb = activation.contractor.knowledgeBase || {};
    adminNotificationReceipt = await dispatchAdminLeadAndSaleNotification({
      eventCategory: isSaleOnboarding ? 'SALE' : 'TRIAL',
      lead: {
        id: activation.contractor.id || `recon_${Date.now()}`,
        source: isSmartSiteOnboarding
          ? 'smart-site-paid-onboarding'
          : isSaleOnboarding
          ? 'recon-paid-onboarding'
          : 'recon-trial-activation',
        name: activation.contractor.ownerName || '',
        businessName: activation.contractor.companyName || '',
        phone: activation.contractor.mobilePhone || '',
        email: activation.contractor.workEmail || '',
        cleanEmail: activation.contractor.workEmail || '',
        industry:
          activation.contractor.businessCategory || activation.contractor.primaryTrade || '',
        ownershipPreference: `${
          activation.contractor.smartSitePlan || activation.contractor.tierLevel || 'Tier 2'
        }`,
        websiteOrGbp: activation.contractor.websiteUrl || kb.websiteUrl || '',
        serviceArea: `${activation.briefing.territoryZip} (${activation.briefing.metroCity})`,
        yearsInBusiness: kb.yearsInBusiness || '',
        topServices: Array.isArray(kb.coreServices)
          ? kb.coreServices.join(', ')
          : kb.coreServices || '',
        timestamp: new Date().toISOString()
      }
    });
  } catch (_adminErr) {
    adminNotificationReceipt = null;
  }

  let webhookForwarded = false;
  if (process.env.LEAD_WEBHOOK_URL) {
    try {
      const resp = await fetch(process.env.LEAD_WEBHOOK_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          event: 'TIBERIUS_RECON_TERRITORY_ACTIVATED',
          contractor: activation.contractor,
          briefing: activation.briefing,
          availability: activation.availability,
          timestamp: new Date().toISOString()
        })
      });
      webhookForwarded = resp.ok;
    } catch (_err) {
      webhookForwarded = false;
    }
  }

  return res.status(200).json({
    ...activation,
    isSmartSiteOnboarding,
    magicToken,
    briefingUrl: isSmartSiteOnboarding
      ? `/briefing?token=${encodeURIComponent(magicToken)}`
      : activation.briefing.briefingUrl,
    inboxUrl: isSmartSiteOnboarding
      ? `/inbox?token=${encodeURIComponent(magicToken)}`
      : `/recon/inbox?token=${encodeURIComponent(magicToken)}`,
    commandUrl: isSmartSiteOnboarding
      ? `/command?token=${encodeURIComponent(magicToken)}`
      : `/recon/command?token=${encodeURIComponent(magicToken)}`,
    territorySummary: {
      zip: activation.briefing.territoryZip,
      city: activation.availability.city,
      state: activation.availability.state || 'TX',
      municipalPortal: activation.briefing.portalName,
      appraisalDistrict: activation.briefing.countyCad
    },
    issuedCredentials: {
      loginUrl: isSmartSiteOnboarding
        ? 'https://www.tiberius.ai/login'
        : 'https://www.tiberius.ai/recon/login',
      loginEmail: activation.contractor.workEmail,
      loginPhone: activation.contractor.mobilePhone,
      password: rawPassword,
      territoryPin: activation.contractor.accessPin,
      accessPin: activation.contractor.accessPin,
      magicToken
    },
    welcomeEmailReceipt,
    welcomeSmsReceipt,
    adminNotificationReceipt,
    webhookForwarded,
    smsPreview: isSmartSiteOnboarding
      ? `🎉 Tiberius Smart Sites Live for ${activation.contractor.companyName} (${activation.briefing.territoryZip}): Open your Lead & Review Inbox at /inbox?token=${encodeURIComponent(magicToken)}`
      : `☕ Tiberius Recon Armed for ${activation.briefing.territoryZip} (${activation.briefing.metroCity}): Your Tiberius Scout will sweep ${activation.briefing.portalName} & ${activation.briefing.countyCad} at 2:00 AM. Preview your live 7:00 AM Briefing now: ${activation.briefing.briefingUrl}`
  });
};
