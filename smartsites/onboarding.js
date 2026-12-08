/**
 * TIBERIUS SMART SITES™ — STANDALONE 2-MINUTE POST-CHECKOUT BUILD KICKOFF CONTROLLER
 * (smartsites/onboarding.js)
 */
(function () {
  if (window.__TIBERIUS_SMARTSITES_KICKOFF_BOOTED__) return;
  window.__TIBERIUS_SMARTSITES_KICKOFF_BOOTED__ = true;

  const INDUSTRY_DEFAULTS = {
    'Home Services & Contracting (Remodel, Roof, Trades)':
      'Kitchen & Master Bath Remodeling, Custom Covered Patios & Outdoor Living, Whole-Home Renovations & Additions',
    'Roofing, Tree Service & Exterior Trades':
      'Full Roof Replacement & Storm Damage Repair, Emergency Leak & Tree Removal, Gutters & Exterior Siding',
    'HVAC, Plumbing & Electrical':
      '24/7 Emergency AC/Heating & Plumbing Repair, New System Installations & Panel Upgrades, Seasonal Maintenance Plans',
    'Professional Services (Mortgage, CPA, Legal, Real Estate)':
      '15-Minute Pre-Qualification & Strategy Consultations, Custom Purchase/Refi & Tax Scenarios, Same-Day Client Reviews',
    'Local Storefront, Cafe, Bakery or Restaurant':
      'Corporate & Event Catering Orders, Custom Pre-Orders & Specialty Items, Fast Counter Pickup & VIP Text Specials',
    'Medical, Salon, Fitness or Other Local Business':
      'New-Client Consultations & Appointments, Customized Treatment & Membership Plans, 24/7 Text-to-Book Scheduling'
  };

  let userEditedServices = false;

  function $(id) {
    return document.getElementById(id);
  }

  function computeTargetDateLabel(daysOut = 7) {
    const d = new Date(Date.now() + daysOut * 86400000);
    try {
      return new Intl.DateTimeFormat('en-US', {
        timeZone: 'America/Chicago',
        weekday: 'long',
        month: 'short',
        day: 'numeric'
      }).format(d);
    } catch (_e) {
      return 'within 7 days';
    }
  }

  function parseEmailAndCompany(rawEmailInput = '', explicitCompany = '') {
    const raw = String(rawEmailInput || '').trim();
    const explicit = String(explicitCompany || '').trim();
    const emailMatch = raw.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/);
    const cleanEmail = emailMatch ? emailMatch[0] : '';
    if (explicit) return { cleanEmail: cleanEmail || raw, company: explicit };
    const remainder = raw
      .replace(cleanEmail, '')
      .replace(/^[\s\-–—•|/(),:]+|[\s\-–—•|/(),:]+$/g, '')
      .replace(/^\((.*)\)$/, '$1')
      .trim();
    return {
      cleanEmail: cleanEmail || raw,
      company: remainder.length >= 2 ? remainder : ''
    };
  }

  function mapIndustrySelectValue(raw = '') {
    const lower = String(raw || '').toLowerCase();
    if (lower.includes('mortgage') || lower.includes('cpa') || lower.includes('legal') || lower.includes('professional')) {
      return 'Professional Services (Mortgage, CPA, Legal, Real Estate)';
    }
    if (lower.includes('cafe') || lower.includes('bakery') || lower.includes('restaurant') || lower.includes('storefront') || lower.includes('shop')) {
      return 'Local Storefront, Cafe, Bakery or Restaurant';
    }
    if (lower.includes('medical') || lower.includes('salon') || lower.includes('fitness') || lower.includes('medspa')) {
      return 'Medical, Salon, Fitness or Other Local Business';
    }
    if ((lower.includes('roof') || lower.includes('tree')) && !lower.includes('remodel')) {
      return 'Roofing, Tree Service & Exterior Trades';
    }
    if (lower.includes('hvac') || lower.includes('plumb') || lower.includes('electr')) {
      return 'HVAC, Plumbing & Electrical';
    }
    return 'Home Services & Contracting (Remodel, Roof, Trades)';
  }

  function mapPlanSelectValue(raw = '') {
    const lower = String(raw || '').toLowerCase();
    if (lower.includes('1,600') || lower.includes('1600')) {
      return 'Buy It Outright ($1,600 New Braunfels Neighbor Rate • 100% Day-1 Ownership)';
    }
    if (lower.includes('197')) {
      return '12-Month Rent-to-Own ($197/mo New Braunfels Neighbor Rate)';
    }
    if ((lower.includes('2,400') || lower.includes('2400') || lower.includes('outright')) && lower.includes('care')) {
      return 'Buy It Outright ($2,400) + $100/mo Web & AI Care Plan';
    }
    if (lower.includes('2,400') || lower.includes('2400') || lower.includes('outright')) {
      return 'Buy It Outright ($2,400 • 100% Day-1 Ownership)';
    }
    return '12-Month Rent-to-Own ($297/mo)';
  }

  function applyIndustryServiceSeed(industryVal) {
    if (userEditedServices) return;
    const servicesEl = $('ss-services');
    if (servicesEl) {
      servicesEl.value =
        INDUSTRY_DEFAULTS[industryVal] ||
        INDUSTRY_DEFAULTS['Home Services & Contracting (Remodel, Roof, Trades)'];
    }
  }

  function hydrateKickoffContext() {
    const targetDate = computeTargetDateLabel(7);
    if ($('ss-hero-target-date')) $('ss-hero-target-date').textContent = targetDate;

    const params = new URLSearchParams(window.location.search);
    let savedLead = {};
    try {
      const raw = localStorage.getItem('tiberius_latest_lead');
      if (raw) savedLead = JSON.parse(raw) || {};
    } catch (_e) {
      savedLead = {};
    }

    const parsed = parseEmailAndCompany(
      params.get('email') || savedLead.email || '',
      params.get('company') || params.get('business') || savedLead.businessName || ''
    );

    const ownerName = params.get('owner') || params.get('name') || savedLead.name || '';
    const companyName = parsed.company || '';
    const email = parsed.cleanEmail || '';
    const phone = params.get('phone') || savedLead.phone || '';
    const website = params.get('website') || savedLead.websiteOrGbp || '';
    const rawIndustry = params.get('industry') || savedLead.industry || '';
    const rawPlan = params.get('plan') || savedLead.ownershipPreference || '';

    if (ownerName && $('ss-name')) $('ss-name').value = ownerName;
    if (companyName) {
      if ($('ss-business')) $('ss-business').value = companyName;
      if ($('ss-header-biz-name')) $('ss-header-biz-name').textContent = companyName;
    }
    if (email && $('ss-email')) $('ss-email').value = email;
    if (phone) {
      if ($('ss-phone')) $('ss-phone').value = phone;
      if ($('text-support-phone-input')) $('text-support-phone-input').value = phone;
    }
    if (website && !website.includes('buy.stripe.com')) {
      if ($('ss-website')) $('ss-website').value = website;
      if ($('ss-autoscan-url')) $('ss-autoscan-url').value = website;
    }

    const mappedIndustry = mapIndustrySelectValue(rawIndustry);
    if ($('ss-industry')) {
      $('ss-industry').value = mappedIndustry;
    }
    applyIndustryServiceSeed(mappedIndustry);

    const mappedPlan = mapPlanSelectValue(rawPlan);
    if ($('ss-plan')) {
      $('ss-plan').value = mappedPlan;
    }
    if ($('ss-confirmed-plan-badge')) {
      $('ss-confirmed-plan-badge').textContent = `${mappedPlan.toUpperCase()} CONFIRMED • 7-DAY SMART SITE BUILD`;
    }
  }

  async function handleWebsiteAutoScan() {
    const scanInput = $('ss-autoscan-url');
    const websiteInput = $('ss-website');
    const scanBtn = $('btn-ss-autoscan');
    const scanPill = $('ss-scan-status-pill');
    const rawUrl = (scanInput && scanInput.value.trim()) || (websiteInput && websiteInput.value.trim()) || '';

    if (!rawUrl) {
      if (scanPill) {
        scanPill.textContent = '⚠ Enter your website URL first';
        scanPill.classList.remove('is-done');
      }
      if (scanInput) scanInput.focus();
      return;
    }

    if (scanBtn) {
      scanBtn.disabled = true;
      scanBtn.textContent = '⏳ Scanning Website...';
    }
    if (scanPill) {
      scanPill.textContent = '🔍 Extracting services & brand details...';
      scanPill.classList.remove('is-done');
    }

    try {
      const resp = await fetch('/api/smartsites-kickoff', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'scan_website',
          websiteUrl: rawUrl,
          industry: $('ss-industry') ? $('ss-industry').value : '',
          businessName: $('ss-business') ? $('ss-business').value.trim() : ''
        })
      });
      const data = await resp.json();
      if (!resp.ok || !data.ok) {
        throw new Error((data && data.error) || 'Could not scan URL');
      }

      if (websiteInput) websiteInput.value = data.scannedUrl || rawUrl;
      if (data.inferredBusinessName && $('ss-business') && !$('ss-business').value.trim()) {
        $('ss-business').value = data.inferredBusinessName;
        if ($('ss-header-biz-name')) $('ss-header-biz-name').textContent = data.inferredBusinessName;
      }
      if (data.topServices && $('ss-services')) {
        $('ss-services').value = data.topServices;
        userEditedServices = true;
      }
      if (data.brandSummary && $('ss-brand-notes') && !$('ss-brand-notes').value.trim()) {
        $('ss-brand-notes').value = data.brandSummary;
      }
      if (data.metaDescription && $('ss-notes') && !$('ss-notes').value.trim()) {
        $('ss-notes').value = data.metaDescription.slice(0, 180);
      }

      if (scanPill) {
        scanPill.textContent = data.liveFetched
          ? '✓ Website Scanned & Fields Populated!'
          : '✓ Applied Industry Benchmark Services!';
        scanPill.classList.add('is-done');
      }
    } catch (err) {
      if (scanPill) {
        scanPill.textContent = `⚠ ${err.message || 'Enter details manually below'}`;
      }
    } finally {
      if (scanBtn) {
        scanBtn.disabled = false;
        scanBtn.textContent = '🔍 Auto-Scan My Website →';
      }
    }
  }

  async function handleKickoffSubmit(e) {
    e.preventDefault();
    const submitBtn = $('ss-kickoff-submit-btn');

    const payload = {
      name: ($('ss-name')?.value || '').trim(),
      businessName: ($('ss-business')?.value || '').trim(),
      phone: ($('ss-phone')?.value || '').trim(),
      email: ($('ss-email')?.value || '').trim(),
      industry: $('ss-industry')?.value || '',
      planLabel: $('ss-plan')?.value || '12-Month Rent-to-Own ($297/mo)',
      websiteOrGbp: ($('ss-website')?.value || '').trim(),
      brandNotes: ($('ss-brand-notes')?.value || '').trim(),
      serviceArea: ($('ss-service-area')?.value || '').trim(),
      businessPhonePreference: $('ss-business-phone')?.value || '',
      topServices: ($('ss-services')?.value || '').trim(),
      pricingMode: $('ss-pricing-mode')?.value || '',
      pricingNotes: ($('ss-pricing-notes')?.value || '').trim(),
      calendarPreference: ($('ss-calendar')?.value || '').trim(),
      extraNotes: ($('ss-notes')?.value || '').trim()
    };

    if (!payload.name || !payload.businessName || !payload.phone || !payload.email) {
      return;
    }

    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.textContent = '⚡ Sending Your Build Brief to Our Texas Team...';
    }

    try {
      const resp = await fetch('/api/smartsites-kickoff', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await resp.json();
      if (!resp.ok || !data.ok) {
        throw new Error((data && data.error) || 'Submission failed. Please check your inputs.');
      }

      try {
        localStorage.setItem('tiberius_smartsite_kickoff', JSON.stringify(data.spec || payload));
      } catch (_e) {
        // Ignore storage errors
      }

      const launchDate = data.launchDateLabel || computeTargetDateLabel(7);
      if ($('ss-success-ticket-badge')) {
        $('ss-success-ticket-badge').textContent = `✓ BUILD BRIEF #${data.ticketId} RECEIVED • 7-DAY BUILD IN PROGRESS`;
      }
      if ($('ss-success-headline')) {
        $('ss-success-headline').textContent = `Awesome, ${payload.name.split(/\s+/)[0]}! We’re Building ${payload.businessName}’s Smart Site.`;
      }
      if ($('ss-success-email')) $('ss-success-email').textContent = payload.email;
      if ($('ss-success-phone')) $('ss-success-phone').textContent = payload.phone;
      if ($('ss-success-plan-summary')) {
        $('ss-success-plan-summary').textContent = `${payload.businessName} • ${payload.planLabel}`;
      }
      if ($('ss-success-launch-date')) {
        $('ss-success-launch-date').textContent = `By ${launchDate}`;
      }
      if ($('ss-success-login-date')) {
        $('ss-success-login-date').textContent = launchDate;
      }
      if ($('ss-success-area')) {
        $('ss-success-area').textContent = payload.serviceArea || 'Local Service Area';
      }
      if ($('ss-success-services')) {
        $('ss-success-services').textContent = payload.topServices;
      }

      const er = data.buyerEmailReceipt;
      if ($('ss-email-receipt-pill')) {
        $('ss-email-receipt-pill').textContent =
          er && er.provider === 'RESEND_LIVE'
            ? `✓ Live Summary Email Sent to ${payload.email}`
            : `✓ Build Summary Queued for ${payload.email}`;
      }
      const sr = data.buyerSmsReceipt;
      if ($('ss-sms-receipt-pill')) {
        $('ss-sms-receipt-pill').textContent =
          sr && sr.provider === 'TWILIO_MASTER_A2P_LIVE'
            ? `✓ Live Confirmation SMS Sent to ${payload.phone}`
            : `✓ Confirmation SMS Queued for ${payload.phone}`;
      }

      if ($('ss-kickoff-form-wrap')) $('ss-kickoff-form-wrap').hidden = true;
      const successPanel = $('ss-kickoff-success-panel');
      if (successPanel) {
        successPanel.hidden = false;
        successPanel.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    } catch (err) {
      alert(err.message || 'Could not submit kickoff form. Please try again.');
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.textContent = '🚀 Submit My 2-Minute Build Kickoff & Lock In 7-Day Launch →';
      }
    }
  }

  function initKickoffPage() {
    hydrateKickoffContext();

    const industryEl = $('ss-industry');
    if (industryEl) {
      industryEl.addEventListener('change', () => {
        applyIndustryServiceSeed(industryEl.value);
      });
    }

    const planEl = $('ss-plan');
    if (planEl) {
      planEl.addEventListener('change', () => {
        if ($('ss-confirmed-plan-badge')) {
          $('ss-confirmed-plan-badge').textContent = `${planEl.value.toUpperCase()} CONFIRMED • 7-DAY SMART SITE BUILD`;
        }
      });
    }

    const bizEl = $('ss-business');
    if (bizEl) {
      bizEl.addEventListener('input', () => {
        if ($('ss-header-biz-name')) {
          $('ss-header-biz-name').textContent = bizEl.value.trim() || 'Your Business';
        }
      });
    }

    const servicesEl = $('ss-services');
    if (servicesEl) {
      servicesEl.addEventListener('input', () => {
        userEditedServices = true;
      });
    }

    const scanBtn = $('btn-ss-autoscan');
    if (scanBtn) {
      scanBtn.addEventListener('click', handleWebsiteAutoScan);
    }

    const scanInput = $('ss-autoscan-url');
    if (scanInput) {
      scanInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && !e.isComposing) {
          e.preventDefault();
          handleWebsiteAutoScan();
        }
      });
    }

    const noWebBtn = $('btn-ss-no-website');
    if (noWebBtn) {
      noWebBtn.addEventListener('click', () => {
        const webEl = $('ss-website');
        if (webEl) {
          webEl.value = 'No current website yet — build our new Smart Site from scratch';
        }
        const brandEl = $('ss-brand-notes');
        if (brandEl && !brandEl.value.trim()) {
          brandEl.value = 'We will text/email our logo & job photos (or create clean brand colors for us)';
        }
        if ($('ss-scan-status-pill')) {
          $('ss-scan-status-pill').textContent = '✓ Marked as Brand-New Website Build';
          $('ss-scan-status-pill').classList.add('is-done');
        }
        if ($('ss-service-area')) $('ss-service-area').focus();
      });
    }

    const form = $('smartsites-kickoff-form');
    if (form) {
      form.addEventListener('submit', handleKickoffSubmit);
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initKickoffPage);
  } else {
    initKickoffPage();
  }
})();
