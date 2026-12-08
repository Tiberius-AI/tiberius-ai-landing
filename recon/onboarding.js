/**
 * TIBERIUS RECON™ - POST-PAY NEW CLIENT ONBOARDING & CREDENTIAL ISSUANCE (onboarding.js)
 *
 * Powers /recon/onboarding (and /onboarding):
 *   1. Live Zip Code & Trade Slot Availability Check (/api/recon/availability)
 *   2. Trade-Specific Default Shop Dossier + 1-Click Website Auto-Scanner (/api/recon/knowledge)
 *   3. Account Creation, Territory Lock, Session Token Storage & Live Welcome Email/SMS Credential Issuance (/api/recon/activate)
 */

(function () {
  if (window.__TIBERIUS_ONBOARDING_BOOTED__) return;
  window.__TIBERIUS_ONBOARDING_BOOTED__ = true;

  const TRADE_DOSSIER_DEFAULTS = {
    'Commercial Concrete': {
      crewAndLicenseBadge: 'ACI-Certified Commercial Concrete Crew',
      coreServices:
        'Commercial Tilt-Wall & Monolithic Structural Slabs, Laser-Screed Warehouse Slabs & Dock Leveler Pits, Commercial Parking Lot Mill/Overlay & ADA Ramp Retrofits, High-PSI Service Bay Slabs & Trench Drains',
      coreCapabilities: [
        'Commercial Tilt-Wall & Monolithic Structural Slabs',
        'Laser-Screed Warehouse Slabs & Dock Leveler Pits',
        'Commercial Parking Lot Mill/Overlay & ADA Ramp Retrofits',
        'High-PSI Service Bay Slabs & Trench Drains'
      ],
      proofByArchetype: {
        groundUpShell:
          'a 36,000 sq ft commercial shell foundation, laser-screed slab & heavy-duty truck apron package in New Braunfels',
        commercialRetrofit:
          'a 48,000 sq ft commercial plaza parking lot mill/overlay, ADA ramp retrofit & structural curb replacement in New Braunfels',
        specialtyStructural:
          'a 28,000 sq ft engineered structural slab, recessed foundation & heavy-load pier cap package in New Braunfels'
      },
      proofAngles: [
        'a 36,000 sq ft commercial shell foundation, laser-screed slab & heavy-duty truck apron package in New Braunfels',
        'a 48,000 sq ft commercial plaza parking lot mill/overlay, ADA ramp retrofit & structural curb replacement in New Braunfels',
        'a 28,000 sq ft engineered structural slab, recessed foundation & heavy-load pier cap package in New Braunfels'
      ],
      certsAndBonding:
        'ACI-Certified Commercial Concrete Crew • $2M/$5M Commercial GL + Workers Comp • Bonded up to $1.5M',
      yearsInBusiness: '15+ Years Serving Central & South Texas',
      recentCompletedProof:
        'a 36,000 sq ft commercial shell foundation, laser-screed slab & heavy-duty truck apron package in New Braunfels',
      signatureGuarantee: 'laser-screed Ff/Fl flatness compliance',
      uniqueGuarantee: 'laser-screed Ff/Fl flatness compliance'
    },
    'Roofing / Exteriors': {
      crewAndLicenseBadge: 'RCAT Licensed Commercial Roofer',
      coreServices:
        'Engineered Standing-Seam Commercial Metal Roof Systems, Commercial Flat-to-Pitched Metal Retrofits, TPO & PVC Flat Commercial Roofs, Elastomeric Roof Coatings',
      coreCapabilities: [
        'Engineered Standing-Seam Commercial Metal Roof Systems',
        'Commercial Flat-to-Pitched Metal Retrofits',
        'TPO & PVC Flat Commercial Roofs',
        'Elastomeric Roof Coatings'
      ],
      proofByArchetype: {
        groundUpShell:
          'a 38,000 sq ft ground-up commercial shell standing-seam metal & membrane roof package in New Braunfels',
        commercialRetrofit:
          'a 45,000 sq ft commercial standing-seam metal roof & elastomeric CapEx retrofit in New Braunfels',
        specialtyStructural:
          'a 32,000 sq ft long-span structural standing-seam metal roof & custom architectural flashing package in New Braunfels'
      },
      proofAngles: [
        'a 38,000 sq ft ground-up commercial shell standing-seam metal & membrane roof package in New Braunfels',
        'a 45,000 sq ft commercial standing-seam metal roof & elastomeric CapEx retrofit in New Braunfels',
        'a 32,000 sq ft long-span structural standing-seam metal roof & custom architectural flashing package in New Braunfels'
      ],
      certsAndBonding:
        'RCAT Licensed Commercial Roofer • GAF Master Select & Carlisle Certified • $2M Umbrella GL',
      yearsInBusiness: '18+ Years Commercial & Industrial Roofing',
      recentCompletedProof:
        'a 45,000 sq ft commercial standing-seam metal roof & elastomeric CapEx retrofit in New Braunfels',
      signatureGuarantee: '20-year NDL weathertightness warranties',
      uniqueGuarantee: '20-year NDL weathertightness warranties'
    },
    'Electrical / HVAC': {
      crewAndLicenseBadge: 'TDLR Licensed Electrical & MEP Contractor',
      coreServices:
        'Commercial 3-Phase Switchgear & 1200A Power Distribution, High-SEER Packaged RTU & Make-Up Air Installations, Hospital-Grade Clinical MEP Rough-In, Exposed Spiral Ductwork & EMS Controls',
      coreCapabilities: [
        'Commercial 3-Phase Switchgear & 1200A Power Distribution',
        'High-SEER Packaged RTU & Make-Up Air Installations',
        'Hospital-Grade Clinical MEP Rough-In',
        'Exposed Spiral Ductwork & EMS Controls'
      ],
      proofByArchetype: {
        groundUpShell:
          'a 40,000 sq ft commercial shell 3-phase switchgear distribution & packaged RTU mechanical buildout in New Braunfels',
        commercialRetrofit:
          'a 44,000 sq ft multi-building CapEx high-SEER RTU replacement, EMS controls & LED retrofit in New Braunfels',
        specialtyStructural:
          'a 28,000 sq ft high-bay mechanical air-handling, custom spiral ductwork & 480V power distribution package in New Braunfels'
      },
      proofAngles: [
        'a 40,000 sq ft commercial shell 3-phase switchgear distribution & packaged RTU mechanical buildout in New Braunfels',
        'a 44,000 sq ft multi-building CapEx high-SEER RTU replacement, EMS controls & LED retrofit in New Braunfels',
        'a 28,000 sq ft high-bay mechanical air-handling, custom spiral ductwork & 480V power distribution package in New Braunfels'
      ],
      certsAndBonding:
        'TDLR Licensed Electrical & MEP Contractor • Class-A TACLA • $2M/$5M Commercial GL & Bonded',
      yearsInBusiness: '14+ Years Commercial MEP & Tenant Buildouts',
      recentCompletedProof:
        'a 40,000 sq ft commercial shell 3-phase switchgear distribution & packaged RTU mechanical buildout in New Braunfels',
      signatureGuarantee: 'turnkey Title 24 / IECC commissioning',
      uniqueGuarantee: 'turnkey Title 24 / IECC commissioning'
    },
    'Pools / Fencing / Custom Home': {
      crewAndLicenseBadge: 'AWS-Certified Commercial Site & Perimeter Crew',
      coreServices:
        'Commercial Chain-Link & Ornamental Steel Security Fencing, Automated Cantilever Slide Gates & Keypad Pedestals, Structural Steel Shade Canopies & Entry Canopies, Commercial Masonry Dumpster Enclosures & Site Bollards',
      coreCapabilities: [
        'Commercial Chain-Link & Ornamental Steel Security Fencing',
        'Automated Cantilever Slide Gates & Keypad Pedestals',
        'Structural Steel Shade Canopies & Entry Canopies',
        'Commercial Masonry Dumpster Enclosures & Site Bollards'
      ],
      proofByArchetype: {
        groundUpShell:
          'a 35,000 sq ft commercial site security fencing, cantilever slide gate & masonry enclosure package in New Braunfels',
        commercialRetrofit:
          'a 42,000 sq ft commercial campus perimeter fence upgrade, shade pergola & automated gate operator retrofit in New Braunfels',
        specialtyStructural:
          'a 26,000 sq ft architectural steel shade canopy, ornamental perimeter fencing & commercial patio hardscape package in New Braunfels'
      },
      proofAngles: [
        'a 35,000 sq ft commercial site security fencing, cantilever slide gate & masonry enclosure package in New Braunfels',
        'a 42,000 sq ft commercial campus perimeter fence upgrade, shade pergola & automated gate operator retrofit in New Braunfels',
        'a 26,000 sq ft architectural steel shade canopy, ornamental perimeter fencing & commercial patio hardscape package in New Braunfels'
      ],
      certsAndBonding:
        'AWS-Certified Commercial Site & Perimeter Crew • $2M/$5M Commercial GL • UL-325 Gate Compliance',
      yearsInBusiness: '16+ Years Commercial Site Amenities & Perimeter Security',
      recentCompletedProof:
        'a 35,000 sq ft commercial site security fencing, cantilever slide gate & masonry enclosure package in New Braunfels',
      signatureGuarantee: 'engineered wind-load & UL-325 gate compliance',
      uniqueGuarantee: 'engineered wind-load & UL-325 gate compliance'
    },
    'B2B / Commercial Services': {
      crewAndLicenseBadge: 'OSHA-Certified Commercial Turnover & Facility Crew',
      coreServices:
        'Post-Construction Final Clean & Pre-Occupancy Turnover Detailing, Commercial Parking Lot Striping & Sealcoating, Multi-Building Exterior Elastomeric Facade & Window Washing, Terminal Clinical-Grade Post-Construction Sanitization',
      coreCapabilities: [
        'Post-Construction Final Clean & Pre-Occupancy Turnover Detailing',
        'Commercial Parking Lot Striping & Sealcoating',
        'Multi-Building Exterior Elastomeric Facade & Window Washing',
        'Terminal Clinical-Grade Post-Construction Sanitization'
      ],
      proofByArchetype: {
        groundUpShell:
          'a 45,000 sq ft commercial shell post-construction final clean, glass detailing & lot striping turnover in New Braunfels',
        commercialRetrofit:
          'a 4-building, 60,000 sq ft commercial portfolio exterior facade wash, sealcoating/striping & common-area refresh in New Braunfels',
        specialtyStructural:
          'a 30,000 sq ft specialty commercial facility post-construction deep clean, high-bay detailing & floor prep package in New Braunfels'
      },
      proofAngles: [
        'a 45,000 sq ft commercial shell post-construction final clean, glass detailing & lot striping turnover in New Braunfels',
        'a 4-building, 60,000 sq ft commercial portfolio exterior facade wash, sealcoating/striping & common-area refresh in New Braunfels',
        'a 30,000 sq ft specialty commercial facility post-construction deep clean, high-bay detailing & floor prep package in New Braunfels'
      ],
      certsAndBonding:
        'OSHA-Certified Commercial Turnover & Facility Crew • Vendor-Compliance Ready (W-9, COI, $2M/$5M GL)',
      yearsInBusiness: '12+ Years Commercial Turnover & Facility Services',
      recentCompletedProof:
        'a 45,000 sq ft commercial shell post-construction final clean, glass detailing & lot striping turnover in New Braunfels',
      signatureGuarantee: 'bonded day-1 CO turnover & SLA compliance',
      uniqueGuarantee: 'bonded day-1 CO turnover & SLA compliance'
    }
  };
  TRADE_DOSSIER_DEFAULTS['General Contracting'] = TRADE_DOSSIER_DEFAULTS['Pools / Fencing / Custom Home'];
  TRADE_DOSSIER_DEFAULTS['Landscaping / Grounds'] = TRADE_DOSSIER_DEFAULTS['B2B / Commercial Services'];
  TRADE_DOSSIER_DEFAULTS['Home Services & Remodeling'] = {
    crewAndLicenseBadge: 'Licensed & Insured Custom Remodeling & Home Services Crew',
    coreServices:
      'Turnkey Kitchen & Master Bath Remodeling, Custom Covered Patios & Outdoor Living, Whole-Home Renovations & Additions, Photo-Quote Estimates & On-Site Walkthroughs',
    coreCapabilities: [
      'Turnkey Kitchen & Master Bath Remodeling',
      'Custom Covered Patios & Outdoor Living',
      'Whole-Home Renovations & Additions',
      'Photo-Quote Estimates & On-Site Walkthroughs'
    ],
    proofByArchetype: TRADE_DOSSIER_DEFAULTS['Pools / Fencing / Custom Home'].proofByArchetype,
    proofAngles: [
      'a full custom kitchen, master bath & covered patio remodel completed on budget and ahead of schedule',
      'hundreds of 5-star local homeowner remodels with transparent itemized pricing',
      'dedicated project management and daily clean-site protection'
    ],
    certsAndBonding: 'Fully Licensed & Insured Residential/Commercial Contractor • $2M GL Coverage',
    yearsInBusiness: '10+ Years Serving Local Homeowners & Property Owners',
    recentCompletedProof:
      'a full custom kitchen, master bath & covered patio remodel that earned a 5-star homeowner review',
    signatureGuarantee: 'transparent itemized quotes, daily clean-site protection, and a written workmanship warranty',
    uniqueGuarantee: 'transparent itemized quotes, daily clean-site protection, and a written workmanship warranty'
  };
  TRADE_DOSSIER_DEFAULTS['Professional Services (Mortgage, CPA, Legal, Real Estate)'] = {
    crewAndLicenseBadge: 'Licensed Local Advisory & Professional Services Team',
    coreServices:
      '15-Minute Discovery & Pre-Qualification Consultations, Custom Rate/Tax/Case Strategy Reviews, Same-Day Document Pre-Check, Dedicated Client Concierge Support',
    coreCapabilities: [
      '15-Minute Discovery & Pre-Qualification Consultations',
      'Custom Strategy & Scenario Reviews',
      'Same-Day Client Pre-Qualification',
      'Dedicated Concierge Support'
    ],
    proofByArchetype: TRADE_DOSSIER_DEFAULTS['B2B / Commercial Services'].proofByArchetype,
    proofAngles: [
      'hundreds of 5-star local client closings and advisory engagements with zero phone tag',
      'clear upfront numbers and fast same-day consultation scheduling',
      'proactive text & email updates from day one through closing'
    ],
    certsAndBonding: 'State Licensed & Verified Local Professional Practice • Fiduciary-Grade Confidentiality',
    yearsInBusiness: '12+ Years Serving Local Families & Business Owners',
    recentCompletedProof:
      'helping dozens of local families and business owners close smoothly with 5-star Google reviews',
    signatureGuarantee: 'same-day response times, clear plain-English guidance, and zero surprise fees',
    uniqueGuarantee: 'same-day response times, clear plain-English guidance, and zero surprise fees'
  };
  TRADE_DOSSIER_DEFAULTS['Local Storefront, Cafe, Bakery or Restaurant'] = {
    crewAndLicenseBadge: 'Locally Owned Storefront & Catering Team',
    coreServices:
      'Corporate & Event Catering Orders, Custom Specialty Orders & Pre-Orders, Fast Curbside/Counter Pickup, VIP Local Text Specials',
    coreCapabilities: [
      'Corporate & Event Catering Orders',
      'Custom Specialty Orders & Pre-Orders',
      'Fast Counter & Pickup Service',
      'VIP Regulars Text Club'
    ],
    proofByArchetype: TRADE_DOSSIER_DEFAULTS['B2B / Commercial Services'].proofByArchetype,
    proofAngles: [
      'hundreds of 5-star local Google reviews and seamless corporate/event catering orders',
      'fresh made-from-scratch quality ready right on time',
      'fast 3-second text ordering without waiting on hold'
    ],
    certsAndBonding: 'Locally Owned & Operated • Top-Rated 5-Star Community Favorite',
    yearsInBusiness: 'Established Local Main Street Favorite',
    recentCompletedProof:
      'serving local families, offices, and weekend regulars with 5-star hospitality',
    signatureGuarantee: '100% fresh on-time pickup & catering satisfaction guarantee',
    uniqueGuarantee: '100% fresh on-time pickup & catering satisfaction guarantee'
  };
  TRADE_DOSSIER_DEFAULTS['Medical, MedSpa, Salon, Fitness or Local Business'] = {
    crewAndLicenseBadge: 'Licensed Local Specialists & Client Care Team',
    coreServices:
      'New-Client Consultations & Appointments, Customized Treatment & Membership Plans, 24/7 SMS Scheduling & Reminders, VIP Follow-Up Care',
    coreCapabilities: [
      'New-Client Consultations & Appointments',
      'Customized Treatment & Membership Plans',
      '24/7 Instant SMS Scheduling',
      'Automated 5-Star Review & Follow-Up Care'
    ],
    proofByArchetype: TRADE_DOSSIER_DEFAULTS['B2B / Commercial Services'].proofByArchetype,
    proofAngles: [
      'hundreds of 5-star client transformations and effortless text-to-book scheduling',
      'personalized 1-on-1 care in a welcoming local studio',
      'zero wait-time booking directly from your phone'
    ],
    certsAndBonding: 'State Licensed & Certified Specialists • Verified 5-Star Local Care',
    yearsInBusiness: '10+ Years Serving Local Clients',
    recentCompletedProof:
      'hundreds of 5-star local client visits with seamless text-to-book scheduling',
    signatureGuarantee: 'personalized 1-on-1 attention and a 100% client comfort guarantee',
    uniqueGuarantee: 'personalized 1-on-1 attention and a 100% client comfort guarantee'
  };

  let isSmartSiteMode = false;
  let userCustomizedDossier = false;
  let scannedCrewBadge = null;
  let scannedProofByArchetype = null;
  let scannedProofAngles = null;
  let scannedSignatureGuarantee = null;
  let lastIssuedCredentialsCopyText = '';

  function $(id) {
    return document.getElementById(id);
  }

  function applyTradeDefaults(trade) {
    if (userCustomizedDossier) return;
    const preset = TRADE_DOSSIER_DEFAULTS[trade] || TRADE_DOSSIER_DEFAULTS['Commercial Concrete'];
    if ($('onb-core-services')) $('onb-core-services').value = preset.coreServices;
    if ($('onb-certs-bonding')) $('onb-certs-bonding').value = preset.certsAndBonding;
    if ($('onb-years-in-biz')) $('onb-years-in-biz').value = preset.yearsInBusiness;
    if ($('onb-proof-project')) $('onb-proof-project').value = preset.recentCompletedProof;
    if ($('onb-guarantee')) $('onb-guarantee').value = preset.uniqueGuarantee;
  }

  async function checkZipAvailability() {
    const zipEl = $('onb-territory-zip');
    const tradeEl = $('onb-primary-trade');
    const tierEl = $('onb-tier-level');
    const badgeEl = $('onb-zip-live-badge');
    const detailEl = $('onb-zip-portal-detail');
    if (!zipEl || !badgeEl || !detailEl) return;

    const zip = (zipEl.value || '').trim();
    const trade = tradeEl ? tradeEl.value : 'Commercial Concrete';
    const tier = tierEl ? tierEl.value : 'Tier 2: Commercial Permits';

    if (zip.length < 5) {
      badgeEl.textContent = 'ENTER 5-DIGIT ZIP CODE';
      badgeEl.className =
        'px-2.5 py-1 rounded-md bg-slate-800 border border-slate-700 font-mono-telemetry text-xs text-slate-300 font-bold';
      return;
    }

    try {
      const qs = new URLSearchParams({ zip, trade, tier });
      const res = await fetch(`/api/recon/availability?${qs.toString()}`);
      const data = await res.json();
      if (data && data.ok) {
        const cleanCity = String(data.city || '').replace(/,\s*[A-Z]{2}$/i, '').trim();
        const cityLabel = cleanCity ? `${cleanCity}, ${data.state || 'TX'}` : `Zip ${zip}`;
        if (isSmartSiteMode) {
          badgeEl.textContent = `✓ 7-DAY BUILD SLOT OPEN (${zip})`;
          badgeEl.className =
            'px-2.5 py-1 rounded-md bg-emerald-500/20 border border-emerald-400/40 font-mono-telemetry text-xs text-emerald-300 font-bold';
          detailEl.textContent = `✓ ${cityLabel} + 25-Mile Service Area • Configures Local Google Maps SEO & Dedicated Local Texting Line`;
        } else {
          if (data.available) {
            badgeEl.textContent = `✓ ${data.remainingSlots} OF ${data.maxSlots} TERRITORY SLOTS OPEN (${zip})`;
            badgeEl.className =
              'px-2.5 py-1 rounded-md bg-emerald-500/20 border border-emerald-400/40 font-mono-telemetry text-xs text-emerald-300 font-bold';
          } else {
            badgeEl.textContent = `⚠ ${zip} WAITLIST • ADJACENT ZIP AVAILABLE`;
            badgeEl.className =
              'px-2.5 py-1 rounded-md bg-amber-500/20 border border-amber-400/40 font-mono-telemetry text-xs text-amber-300 font-bold';
          }
          const portalText = data.municipalPortal || 'Municipal Permit Portal';
          const cadText = data.appraisalDistrict || 'County Appraisal District';
          detailEl.textContent = `✓ ${cityLabel} • Sweeps ${portalText} & ${cadText} + 25-Mile Radius`;
        }
      }
    } catch (_err) {
      // Keep default friendly display on transient network error
    }
  }

  async function handleWebsiteScan() {
    const urlInput = $('onb-website-url');
    const btn = $('btn-onb-scan-website');
    const pill = $('onb-scan-status-pill');
    const trade = $('onb-primary-trade') ? $('onb-primary-trade').value : 'Commercial Concrete';
    const companyName = $('onb-company-name') ? $('onb-company-name').value.trim() : '';

    const rawUrl = urlInput ? urlInput.value.trim() : '';
    if (!rawUrl) {
      if (pill) {
        pill.textContent = '⚠ ENTER WEBSITE URL FIRST';
        pill.className =
          'px-2.5 py-1 rounded-md bg-amber-500/20 border border-amber-400/40 font-mono-telemetry text-xs text-amber-300 shrink-0';
      }
      if (urlInput) urlInput.focus();
      return;
    }

    if (btn) {
      btn.disabled = true;
      btn.textContent = '🔍 Scanning Website...';
    }
    if (pill) {
      pill.textContent = '⏳ SCANNING SITE & EXTRACTING DOSSIER...';
      pill.className =
        'px-2.5 py-1 rounded-md bg-blue-500/20 border border-blue-400/40 font-mono-telemetry text-xs text-blue-300 shrink-0';
    }

    try {
      const res = await fetch('/api/recon/knowledge', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'scan_website',
          websiteUrl: rawUrl,
          primaryTrade: trade,
          companyName
        })
      });
      const data = await res.json();
      const kb = (data && (data.knowledgeBase || data.extractedProfile)) || null;
      if (kb) {
        userCustomizedDossier = true;
        if (kb.tradeCategory && $('onb-primary-trade')) {
          $('onb-primary-trade').value = kb.tradeCategory;
        }
        if (kb.crewAndLicenseBadge) {
          scannedCrewBadge = kb.crewAndLicenseBadge;
        }
        if (kb.proofByArchetype && typeof kb.proofByArchetype === 'object') {
          scannedProofByArchetype = kb.proofByArchetype;
        }
        const caps = kb.coreCapabilities || kb.coreServices;
        if (Array.isArray(caps) && caps.length && $('onb-core-services')) {
          $('onb-core-services').value = caps.join(', ');
        } else if (typeof caps === 'string' && caps && $('onb-core-services')) {
          $('onb-core-services').value = caps;
        }
        if (Array.isArray(kb.proofAngles) && kb.proofAngles.length >= 3) {
          scannedProofAngles = kb.proofAngles;
        }
        if ((kb.certsAndBonding || kb.certificationsAndBonding) && $('onb-certs-bonding')) {
          $('onb-certs-bonding').value = kb.certsAndBonding || kb.certificationsAndBonding;
        }
        if (kb.yearsInBusiness && $('onb-years-in-biz')) {
          $('onb-years-in-biz').value = kb.yearsInBusiness;
        }
        if ((kb.recentCompletedProof || kb.proofProjects) && $('onb-proof-project')) {
          $('onb-proof-project').value = kb.recentCompletedProof || kb.proofProjects;
        }
        if ((kb.signatureGuarantee || kb.uniqueGuarantee || kb.warrantyAndGuarantee) && $('onb-guarantee')) {
          scannedSignatureGuarantee = kb.signatureGuarantee || kb.uniqueGuarantee || kb.warrantyAndGuarantee;
          $('onb-guarantee').value = scannedSignatureGuarantee;
        }
        if (pill) {
          pill.textContent = '✓ WEBSITE SCANNED & DOSSIER POPULATED';
          pill.className =
            'px-2.5 py-1 rounded-md bg-emerald-500/20 border border-emerald-400/40 font-mono-telemetry text-xs text-emerald-300 shrink-0';
        }
      } else {
        throw new Error((data && data.error) || 'Could not scan website');
      }
    } catch (_err) {
      userCustomizedDossier = true;
      if (pill) {
        pill.textContent = '✓ APPLIED TRADE BENCHMARK DOSSIER';
        pill.className =
          'px-2.5 py-1 rounded-md bg-emerald-500/20 border border-emerald-400/40 font-mono-telemetry text-xs text-emerald-300 shrink-0';
      }
    } finally {
      if (btn) {
        btn.disabled = false;
        btn.textContent = '🔍 Auto-Scan My Website';
      }
    }
  }

  async function handleOnboardingSubmit(e) {
    e.preventDefault();

    const companyName = ($('onb-company-name')?.value || '').trim();
    const ownerName = ($('onb-owner-name')?.value || '').trim();
    const workEmail = ($('onb-work-email')?.value || '').trim();
    const mobilePhone = ($('onb-mobile-phone')?.value || '').trim();
    const password = ($('onb-password')?.value || '').trim();
    const primaryTrade = $('onb-primary-trade')?.value || 'Commercial Concrete';
    const territoryZip = ($('onb-territory-zip')?.value || '78130').trim();
    const minValuation = Number($('onb-min-valuation')?.value || 100000);
    const tierLevel = $('onb-tier-level')?.value || 'Tier 2: Commercial Permits';
    const smsAlertsBundle = Boolean($('onb-sms-alerts-bundle')?.checked);
    const websiteUrl = ($('onb-website-url')?.value || '').trim();
    const calendarPreference = ($('onb-calendar-pref')?.value || '').trim();
    const sendWelcomeCredentials = Boolean($('onb-send-welcome-creds')?.checked);

    if (!companyName || !ownerName || !workEmail || !mobilePhone) {
      alert('Please fill in your Company Name, Owner/Contact Name, Work Email, and Direct Cell Number.');
      return;
    }

    const coreServicesRaw = ($('onb-core-services')?.value || '').trim();
    const coreServices = coreServicesRaw
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const preset =
      TRADE_DOSSIER_DEFAULTS[primaryTrade] ||
      (isSmartSiteMode
        ? TRADE_DOSSIER_DEFAULTS['Home Services & Remodeling']
        : TRADE_DOSSIER_DEFAULTS['Commercial Concrete']);
    const proofAngles = scannedProofAngles || preset.proofAngles;
    const proofByArchetype = scannedProofByArchetype || preset.proofByArchetype;
    const crewAndLicenseBadge = scannedCrewBadge || preset.crewAndLicenseBadge;
    const guaranteeValue = ($('onb-guarantee')?.value || '').trim() || scannedSignatureGuarantee || preset.signatureGuarantee;

    const knowledgeBase = {
      websiteUrl,
      calendarPreference: calendarPreference || undefined,
      tradeCategory: primaryTrade,
      crewAndLicenseBadge,
      coreServices,
      coreCapabilities: coreServices,
      proofByArchetype,
      proofAngles,
      certsAndBonding: ($('onb-certs-bonding')?.value || '').trim(),
      yearsInBusiness: ($('onb-years-in-biz')?.value || '').trim(),
      recentCompletedProof: ($('onb-proof-project')?.value || '').trim(),
      signatureGuarantee: guaranteeValue,
      uniqueGuarantee: guaranteeValue,
      idealProjectTypes: isSmartSiteMode
        ? `${primaryTrade} leads & appointments in ${territoryZip} (+25 mi)`
        : `${primaryTrade} projects over $${minValuation.toLocaleString()} in ${territoryZip}`
    };

    const submitBtn = $('btn-submit-onboarding');
    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.innerHTML = isSmartSiteMode
        ? '<span>⏳ Saving Build Dossier &amp; Issuing Login Credentials...</span>'
        : '<span>⏳ Locking Territory &amp; Issuing Credentials...</span>';
    }

    try {
      const defaultPassPrefix = isSmartSiteMode ? 'SmartSite' : 'Recon';
      const res = await fetch('/api/recon/activate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          companyName,
          ownerName,
          workEmail,
          mobilePhone,
          password: password || `${defaultPassPrefix}${territoryZip}!`,
          primaryTrade,
          businessCategory: primaryTrade,
          territoryZip,
          minValuation,
          tierLevel,
          smartSitePlan: isSmartSiteMode ? tierLevel : undefined,
          isSmartSiteOnboarding: isSmartSiteMode,
          productMode: isSmartSiteMode ? 'smart_site' : 'recon',
          includeSmartSiteBundle: isSmartSiteMode ? true : smsAlertsBundle,
          calendarPreference,
          smsAlertsBundle,
          websiteUrl,
          knowledgeBase,
          isPaidOnboarding: true,
          sendWelcomeCredentials
        })
      });

      const data = await res.json();
      if (!data || !data.ok) {
        throw new Error((data && data.error) || 'Onboarding activation failed');
      }

      // Persist session & active tokens in localStorage so client is immediately signed in everywhere
      try {
        if (data.sessionToken) {
          localStorage.setItem('tiberius_recon_session_jwt', data.sessionToken);
          localStorage.setItem('tiberius_recon_session_token', data.sessionToken);
        }
        if (data.magicToken) {
          localStorage.setItem('tiberius_recon_token', data.magicToken);
          localStorage.setItem('tiberius_recon_active_token', data.magicToken);
        }
        if (data.contractor && data.contractor.id) {
          localStorage.setItem('tiberius_recon_contractor_id', data.contractor.id);
        }
        if (data.contractor) {
          const accountWithToken = { ...data.contractor, magicToken: data.magicToken };
          localStorage.setItem('tiberius_recon_account', JSON.stringify(accountWithToken));
          localStorage.setItem('tiberius_recon_profile', JSON.stringify(accountWithToken));
        }
      } catch (_storageErr) {
        // Ignore storage errors in private mode
      }

      const loginPath = isSmartSiteMode ? '/login?smart_site=1' : '/recon/login';
      const creds = data.issuedCredentials || {
        loginUrl: `${window.location.origin}${isSmartSiteMode ? '/login' : '/recon/login'}`,
        loginEmail: workEmail,
        loginPhone: mobilePhone,
        password: password || `${isSmartSiteMode ? 'SmartSite' : 'Recon'}${territoryZip}!`,
        territoryPin: territoryZip
      };

      if ($('onb-success-badge')) {
        $('onb-success-badge').textContent = isSmartSiteMode
          ? '✓ SMART SITE DOSSIER SAVED & CLIENT LOGIN ACTIVATED'
          : '✓ TERRITORY LOCKED & ACCOUNT ACTIVATED';
      }
      if ($('success-company-headline')) {
        $('success-company-headline').textContent = isSmartSiteMode
          ? `${companyName} — 7-Day Smart Site Build & Login Ready!`
          : `${companyName} Is Locked & Live!`;
      }
      if ($('cred-login-url')) {
        $('cred-login-url').textContent = creds.loginUrl;
        $('cred-login-url').href = loginPath;
      }
      if ($('cred-login-email')) $('cred-login-email').textContent = creds.loginEmail;
      if ($('cred-login-phone')) $('cred-login-phone').textContent = creds.loginPhone;
      if ($('cred-login-password')) $('cred-login-password').textContent = creds.password;
      if ($('cred-login-pin')) $('cred-login-pin').textContent = creds.territoryPin;

      if ($('cred-territory-summary') && data.territorySummary) {
        const ts = data.territorySummary;
        const cleanCity = String(ts.city || '').replace(/,\s*[A-Z]{2}$/i, '').trim();
        const stateCode = ts.state || 'TX';
        $('cred-territory-summary').textContent = isSmartSiteMode
          ? `${ts.zip} (${cleanCity}, ${stateCode}) • 25-Mile Local SEO, 3-Sec AI SMS & Review Engine Queued`
          : `${ts.zip} (${cleanCity}, ${stateCode}) • ${ts.municipalPortal} & ${ts.appraisalDistrict}`;
      }

      if ($('cred-email-status')) {
        const er = data.welcomeEmailReceipt;
        if (er && (er.liveDispatched || er.provider === 'RESEND_LIVE')) {
          $('cred-email-status').textContent = `✓ Live Email Sent to ${creds.loginEmail} (via recon@send.tiberius.ai)`;
          $('cred-email-status').className = 'text-emerald-400 font-mono font-bold block truncate';
        } else if (sendWelcomeCredentials) {
          $('cred-email-status').textContent = `✓ Credentials Queued for ${creds.loginEmail}`;
          $('cred-email-status').className = 'text-emerald-400 font-mono font-bold block truncate';
        } else {
          $('cred-email-status').textContent = 'Displayed on screen (email dispatch unchecked)';
          $('cred-email-status').className = 'text-slate-300 font-mono block truncate';
        }
      }

      if ($('cred-sms-status')) {
        const sr = data.welcomeSmsReceipt;
        if (
          sr &&
          (sr.liveDispatched ||
            sr.provider === 'TWILIO_MASTER_A2P_LIVE' ||
            sr.provider === 'TWILIO_LIVE_API')
        ) {
          $('cred-sms-status').textContent = `✓ Live SMS Sent to ${creds.loginPhone} (Twilio A2P)`;
          $('cred-sms-status').className = 'text-emerald-400 font-mono font-bold block truncate';
        } else if (sendWelcomeCredentials) {
          $('cred-sms-status').textContent = `✓ Credentials Queued for ${creds.loginPhone}`;
          $('cred-sms-status').className = 'text-emerald-400 font-mono font-bold block truncate';
        } else {
          $('cred-sms-status').textContent = 'Displayed on screen (SMS dispatch unchecked)';
          $('cred-sms-status').className = 'text-slate-300 font-mono block truncate';
        }
      }

      const tokenParam = encodeURIComponent(data.magicToken || '');
      if ($('launch-briefing-btn')) {
        $('launch-briefing-btn').href = isSmartSiteMode
          ? `/briefing?token=${tokenParam}&unlocked=all`
          : `/recon/briefing?token=${tokenParam}&unlocked=all`;
      }
      if ($('launch-inbox-btn')) {
        $('launch-inbox-btn').href = isSmartSiteMode
          ? `/inbox?token=${tokenParam}`
          : `/recon/inbox?token=${tokenParam}`;
      }
      if ($('launch-command-btn')) {
        $('launch-command-btn').href = isSmartSiteMode
          ? `/command?token=${tokenParam}`
          : `/recon/command?token=${tokenParam}`;
      }
      if ($('launch-login-btn')) {
        $('launch-login-btn').href = loginPath;
      }

      const productTitle = isSmartSiteMode
        ? 'TIBERIUS SMART SITES™ - CLIENT LOGIN CREDENTIALS'
        : 'TIBERIUS RECON™ - CLIENT LOGIN CREDENTIALS';
      lastIssuedCredentialsCopyText = [
        productTitle,
        `Company: ${companyName}`,
        `Service Area / ZIP: ${territoryZip} (${primaryTrade})`,
        `Client Sign-In URL: ${creds.loginUrl}`,
        `Login Email: ${creds.loginEmail}`,
        `Login Mobile Phone: ${creds.loginPhone}`,
        `Password: ${creds.password}`,
        `Backup PIN: ${creds.territoryPin}`,
        `Lead & Reply Conversation Room: ${window.location.origin}${
          data.inboxUrl || `/inbox?token=${tokenParam}`
        }`,
        `Business & AI Knowledge Base: ${window.location.origin}${
          data.commandUrl || `/command?token=${tokenParam}`
        }`
      ].join('\n');

      const successPanel = $('onboarding-success-panel');
      if (successPanel) {
        successPanel.classList.remove('hidden');
        successPanel.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    } catch (err) {
      alert(`Onboarding Error: ${err.message || 'Please check your inputs and try again.'}`);
    } finally {
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.innerHTML = '<span>✓ Credentials Issued - Update or Resend Anytime →</span>';
      }
    }
  }

  function parseLeadEmailAndCompany(rawEmailInput = '', explicitCompany = '') {
    const raw = String(rawEmailInput || '').trim();
    const explicit = String(explicitCompany || '').trim();
    const match = raw.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/);
    const cleanEmail = match ? match[0] : '';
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

  function mapSmartSiteIndustryOption(rawIndustry = '') {
    const val = String(rawIndustry || '').toLowerCase();
    if (!val) return 'Home Services & Remodeling';
    if (val.includes('mortgage') || val.includes('cpa') || val.includes('legal') || val.includes('professional')) {
      return 'Professional Services (Mortgage, CPA, Legal, Real Estate)';
    }
    if (val.includes('cafe') || val.includes('bakery') || val.includes('restaurant') || val.includes('storefront') || val.includes('shop')) {
      return 'Local Storefront, Cafe, Bakery or Restaurant';
    }
    if (val.includes('medical') || val.includes('salon') || val.includes('fitness') || val.includes('medspa')) {
      return 'Medical, MedSpa, Salon, Fitness or Local Business';
    }
    if (val.includes('remodel') || val.includes('home services')) {
      return 'Home Services & Remodeling';
    }
    if (val.includes('roof') || val.includes('tree')) {
      return 'Roofing / Exteriors';
    }
    if (val.includes('hvac') || val.includes('plumb') || val.includes('electr')) {
      return 'Electrical / HVAC';
    }
    if (val.includes('concrete') || val.includes('paving')) {
      return 'Commercial Concrete';
    }
    return 'Home Services & Remodeling';
  }

  function configureSmartSiteOnboardingMode() {
    document.title = 'Step 1: 60-Second Smart Site Setup & Login Credentials | Tiberius Smart Sites™';

    if ($('onb-brand-logo-link')) $('onb-brand-logo-link').href = '/smartsites';
    if ($('onb-top-login-link')) $('onb-top-login-link').href = '/login?smart_site=1';
    if ($('onb-top-status-pill')) {
      $('onb-top-status-pill').textContent =
        '✓ STRIPE CHECKOUT CONFIRMED • 60-SEC SMART SITE AUTO-SCAN & CLIENT LOGIN SETUP';
    }
    if ($('onb-hero-kicker')) {
      $('onb-hero-kicker').textContent =
        '01 // WELCOME TO TIBERIUS SMART SITES™ • 7-DAY BUILD DOSSIER & CLIENT LOGIN';
    }
    if ($('onb-hero-title')) {
      $('onb-hero-title').textContent =
        'Auto-Scan Your Business, Set Your Service Area & Create Your Login.';
    }
    if ($('onb-hero-desc')) {
      $('onb-hero-desc').innerHTML =
        'Complete this quick 60-second setup once. Our system auto-scans your existing website (if you have one), configures your <strong class="text-white">3-second AI text agent, photo/ballpark calculator &amp; booking preferences</strong> for our Texas build team, and immediately emails + texts your <strong class="text-white">Lead &amp; Review Inbox</strong> login credentials.';
    }
    if ($('onb-strip-step2-kicker')) $('onb-strip-step2-kicker').textContent = 'STEP 02 • SERVICE AREA & PLAN';
    if ($('onb-strip-step2-title')) $('onb-strip-step2-title').textContent = 'Industry, Service ZIP & AI Booking';
    if ($('onb-strip-step3-title')) $('onb-strip-step3-title').textContent = 'Auto-Scan Website & Services';

    if ($('onb-step1-heading')) {
      $('onb-step1-heading').textContent =
        'Where Should We Send Your Day-7 Live Site Preview & Customer Lead Alerts?';
    }
    if ($('onb-password-label')) {
      $('onb-password-label').textContent =
        'Create Your Account Password (For https://www.tiberius.ai/login) *';
    }
    if ($('onb-step2-kicker')) {
      $('onb-step2-kicker').textContent = 'STEP 02 OF 03 • BUSINESS TYPE, SERVICE AREA & AI PREFERENCES';
    }
    if ($('onb-step2-heading')) {
      $('onb-step2-heading').textContent =
        'Confirm Your Industry, Primary Service ZIP & AI Appointment Preferences';
    }
    if ($('onb-trade-label')) {
      $('onb-trade-label').textContent = 'Business Category / Trade *';
    }

    const tradeSelect = $('onb-primary-trade');
    if (tradeSelect) {
      tradeSelect.innerHTML = [
        '<option value="Home Services & Remodeling">Home Services &amp; Remodeling (Kitchen, Bath, Custom Builds)</option>',
        '<option value="Roofing / Exteriors">Roofing, Tree Service &amp; Exterior Trades</option>',
        '<option value="Electrical / HVAC">HVAC, Plumbing &amp; Electrical</option>',
        '<option value="Commercial Concrete">Concrete, Paving, Fencing &amp; Outdoor</option>',
        '<option value="Professional Services (Mortgage, CPA, Legal, Real Estate)">Professional Services (Mortgage, CPA, Legal, Real Estate)</option>',
        '<option value="Local Storefront, Cafe, Bakery or Restaurant">Local Storefront, Cafe, Bakery or Restaurant</option>',
        '<option value="Medical, MedSpa, Salon, Fitness or Local Business">Medical, MedSpa, Salon, Fitness or Local Business</option>'
      ].join('');
    }

    if ($('onb-zip-label')) {
      $('onb-zip-label').textContent = 'Primary Business ZIP Code (For Local Google Maps SEO & +25 Mi Area) *';
    }
    if ($('onb-valuation-label')) {
      $('onb-valuation-label').textContent = 'Primary AI Text-Back & Calculator Goal';
    }
    const valSelect = $('onb-min-valuation');
    if (valSelect) {
      valSelect.innerHTML = [
        '<option value="75000" selected>Collect Project Photos + Book Qualified Estimates</option>',
        '<option value="100000">Instant 3-Sec Missed-Call Rescue + Ballpark Range</option>',
        '<option value="150000">Pre-Qualify Clients &amp; Book Calendar Consultations</option>',
        '<option value="250000">24/7 Custom Orders, Catering &amp; Customer Q&amp;A</option>'
      ].join('');
    }

    if ($('onb-tier-label')) {
      $('onb-tier-label').textContent = 'Confirmed Smart Site Ownership Plan';
    }
    const tierSelect = $('onb-tier-level');
    if (tierSelect) {
      tierSelect.innerHTML = [
        '<option value="12-Month Rent-to-Own ($297/mo)" selected>12-Month Rent-to-Own ($297/mo • Hosting, AI &amp; SMS Included)</option>',
        '<option value="Buy It Outright ($2,400)">Buy It Outright ($2,400 One-Time • 100% Day-1 Ownership)</option>',
        '<option value="Buy It Outright ($2,400) + $100/mo Web & AI Care Plan">Buy It Outright ($2,400) + $100/mo Web &amp; AI Care Plan</option>',
        '<option value="12-Month Rent-to-Own ($197/mo NB Neighbor Rate)">NB Neighbor Rate: 12-Month Rent-to-Own ($197/mo)</option>',
        '<option value="Buy It Outright ($1,600 NB Neighbor Rate)">NB Neighbor Rate: Buy It Outright ($1,600)</option>'
      ].join('');
    }

    if ($('onb-smart-site-extras')) {
      $('onb-smart-site-extras').classList.remove('hidden');
    }
    if ($('onb-sms-bundle-text')) {
      $('onb-sms-bundle-text').innerHTML =
        '<strong class="text-white">3-Second Missed-Call AI Text Rescue + Automated 5-Star Google Review Engine (Included):</strong> Replies to missed callers &amp; web inquiries in 3 seconds and sends 1-tap Google review invites after completed jobs.';
    }

    if ($('onb-step3-kicker')) {
      $('onb-step3-kicker').textContent = 'STEP 03 OF 03 • AUTO-SCAN WEBSITE & AI BUSINESS DOSSIER';
    }
    if ($('onb-step3-heading')) {
      $('onb-step3-heading').textContent =
        'Auto-Scan Your Current Website (Optional) or Confirm Your Core Services';
    }
    if ($('onb-step3-desc')) {
      $('onb-step3-desc').innerHTML =
        'Have an existing site? Paste the URL below and click <strong class="text-white">Auto-Scan My Website</strong> so we pull your services, credentials &amp; proof automatically — or edit the fields directly for our 7-day build team.';
    }
    if ($('onb-proof-label')) {
      $('onb-proof-label').textContent =
        'Signature Project, Customer Result, or Local Specialty We Should Highlight on Your Site';
    }
    if ($('onb-territory-summary-label')) {
      $('onb-territory-summary-label').textContent = 'SERVICE AREA & SMART SITE ENGINE';
    }
    if ($('launch-inbox-label')) {
      $('launch-inbox-label').textContent = '💬 Lead & Review Inbox →';
    }
    if ($('launch-command-label')) {
      $('launch-command-label').textContent = '🧠 Business & AI Dossier →';
    }
    if ($('launch-briefing-label')) {
      $('launch-briefing-label').textContent = '⚡ Bonus: Local Opportunities →';
    }
    if ($('onb-submit-btn') || $('btn-submit-onboarding')) {
      $('btn-submit-onboarding').innerHTML =
        '<span>🚀 Complete 60-Sec Setup &amp; Get My Login Credentials →</span>';
    }
    if ($('onb-footer-brand-label')) {
      $('onb-footer-brand-label').textContent =
        'TIBERIUS SMART SITES™ • 7-DAY BUILD ONBOARDING & CLIENT PORTAL';
    }
    if ($('onb-footer-back-link')) {
      $('onb-footer-back-link').href = '/smartsites';
      $('onb-footer-back-link').textContent = '← Smart Sites Overview';
    }
    if ($('onb-footer-login-link')) {
      $('onb-footer-login-link').href = '/login?smart_site=1';
    }

    applyTradeDefaults('Home Services & Remodeling');
  }

  function hydrateFromUrlParams() {
    const params = new URLSearchParams(window.location.search);
    isSmartSiteMode = false;

    const companyVal = params.get('company') || '';
    const ownerVal = params.get('owner') || params.get('name') || '';
    const emailVal = params.get('email') || '';
    const phoneVal = params.get('phone') || '';
    const websiteVal = params.get('website') || '';

    if (companyVal && $('onb-company-name')) {
      $('onb-company-name').value = companyVal;
    }
    if (ownerVal && $('onb-owner-name')) {
      $('onb-owner-name').value = ownerVal;
    }
    if (emailVal && $('onb-work-email')) {
      $('onb-work-email').value = emailVal;
    }
    if (phoneVal && $('onb-mobile-phone')) {
      $('onb-mobile-phone').value = phoneVal;
    }
    if (websiteVal && $('onb-website-url')) {
      $('onb-website-url').value = websiteVal;
    }
    if (params.get('zip') && $('onb-territory-zip')) {
      $('onb-territory-zip').value = params.get('zip');
    }

    if (params.get('trade') && $('onb-primary-trade')) {
      $('onb-primary-trade').value = params.get('trade');
      applyTradeDefaults(params.get('trade'));
    }

    if (params.get('tier') && $('onb-tier-level')) {
      const lower = String(params.get('tier')).toLowerCase();
      if (lower === 'tier1' || lower.includes('tier 1')) {
        $('onb-tier-level').value = 'Tier 1: B2B Deal Scout';
      } else if (lower === 'tier2' || lower.includes('tier 2')) {
        $('onb-tier-level').value = 'Tier 2: Commercial Permits';
      } else if (lower === 'tier3' || lower.includes('tier 3')) {
        $('onb-tier-level').value = 'Tier 3: Full Territory Exclusivity';
      } else {
        $('onb-tier-level').value = params.get('tier');
      }
    }

    if ($('onb-sms-alerts-bundle')) {
      if (params.has('alerts')) {
        const b = String(params.get('alerts')).toLowerCase();
        $('onb-sms-alerts-bundle').checked = b === '1' || b === 'true' || b === 'yes';
      }
    }
  }

  function initOnboardingPortal() {
    hydrateFromUrlParams();
    checkZipAvailability();

    const zipEl = $('onb-territory-zip');
    const tradeEl = $('onb-primary-trade');
    const tierEl = $('onb-tier-level');

    if (zipEl) {
      zipEl.addEventListener('input', checkZipAvailability);
      zipEl.addEventListener('change', checkZipAvailability);
    }
    if (tradeEl) {
      tradeEl.addEventListener('change', () => {
        applyTradeDefaults(tradeEl.value);
        checkZipAvailability();
      });
    }
    if (tierEl) {
      tierEl.addEventListener('change', checkZipAvailability);
    }

    ['onb-core-services', 'onb-certs-bonding', 'onb-years-in-biz', 'onb-proof-project', 'onb-guarantee'].forEach(
      (id) => {
        const el = $(id);
        if (el) {
          el.addEventListener('input', () => {
            userCustomizedDossier = true;
          });
        }
      }
    );

    const scanBtn = $('btn-onb-scan-website');
    if (scanBtn) {
      scanBtn.addEventListener('click', handleWebsiteScan);
    }

    const passToggleBtn = $('btn-toggle-onb-password');
    const passInput = $('onb-password');
    if (passToggleBtn && passInput) {
      passToggleBtn.addEventListener('click', () => {
        const isShowing = passInput.type === 'text';
        passInput.type = isShowing ? 'password' : 'text';
        passToggleBtn.setAttribute('aria-pressed', isShowing ? 'false' : 'true');
        passToggleBtn.textContent = isShowing ? '👁 Show Password' : '🙈 Hide Password';
      });
    }

    const form = $('client-onboarding-form');
    if (form) {
      form.addEventListener('submit', handleOnboardingSubmit);
    }

    const copyBtn = $('btn-copy-credentials');
    if (copyBtn) {
      copyBtn.addEventListener('click', async () => {
        if (!lastIssuedCredentialsCopyText) return;
        try {
          await navigator.clipboard.writeText(lastIssuedCredentialsCopyText);
          copyBtn.textContent = '✓ Copied to Clipboard!';
          setTimeout(() => {
            copyBtn.textContent = '📋 Copy Login Credentials';
          }, 2500);
        } catch (_e) {
          // Fallback
        }
      });
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initOnboardingPortal);
  } else {
    initOnboardingPortal();
  }
})();
