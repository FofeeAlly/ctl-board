/*!
 * CrowdtoLive® by Bayuti · Customer.io source tracking
 * Runs on bayuti.com, crowdtolive.bayuti.com and crowdtolive.com, after the Customer.io snippet.
 *
 * What it does
 *  1. Works out where the visitor came from: paid (UTMs, gclid, ttclid, msclkid), organic search,
 *     AI assistants, organic social, email, referral or direct.
 *  2. Keeps the FIRST touch (never overwritten) and the LAST touch (overwritten unless direct) in a
 *     first party cookie on .bayuti.com, so bayuti.com and crowdtolive.bayuti.com share one visitor.
 *  3. Adds those fields to every Customer.io call (page, track, identify) through source middleware,
 *     so the forms that already call identify() get first_touch_* and last_touch_* traits for free.
 *  4. Sends a page() call with the source on every page, and tracks clicks on CTAs.
 *  5. Carries the anonymous ID across to and from crowdtolive.com (a different domain) in the link,
 *     so one person is one person in Customer.io.
 *
 * Needs: the Customer.io Data Pipelines JavaScript snippet (window.cioanalytics) loaded first.
 * Consent: only load this (and the Customer.io snippet) after the visitor accepts analytics cookies.
 */
(function () {
  'use strict';
  if (window.__ctlCio) return; window.__ctlCio = true;

  var HOST = location.hostname.replace(/^www\./, '');
  var ROOT = /(^|\.)bayuti\.com$/.test(HOST) ? '.bayuti.com' : (/(^|\.)crowdtolive\.com$/.test(HOST) ? '.crowdtolive.com' : '');
  var SITE = /^crowdtolive\.bayuti\.com$/.test(HOST) ? 'crowdtolive.bayuti.com' : /crowdtolive\.com$/.test(HOST) ? 'crowdtolive.com' : /bayuti\.com$/.test(HOST) ? 'bayuti.com' : HOST;
  var OWN = /(^|\.)(bayuti\.com|crowdtolive\.com)$/;
  var DAYS = 180;

  function q(k) { try { return new URLSearchParams(location.search).get(k) || ''; } catch (e) { return ''; } }
  function getC(n) { var m = document.cookie.match('(?:^|; )' + n + '=([^;]*)'); if (!m) return null; try { return JSON.parse(decodeURIComponent(m[1])); } catch (e) { return null; } }
  function setC(n, v) {
    var c = n + '=' + encodeURIComponent(JSON.stringify(v)) + '; path=/; max-age=' + (DAYS * 86400) + '; SameSite=Lax';
    if (ROOT) c += '; domain=' + ROOT;
    if (location.protocol === 'https:') c += '; Secure';
    document.cookie = c;
  }

  var SEARCH = /(^|\.)(google\.[a-z.]+|bing\.com|duckduckgo\.com|search\.yahoo\.com|ecosia\.org|yandex\.[a-z]+|baidu\.com|search\.brave\.com)$/;
  var AI = /(^|\.)(chatgpt\.com|chat\.openai\.com|perplexity\.ai|gemini\.google\.com|copilot\.microsoft\.com|claude\.ai|you\.com|meta\.ai)$/;
  var SOCIAL = { 'facebook.com': 'facebook', 'm.facebook.com': 'facebook', 'l.facebook.com': 'facebook', 'lm.facebook.com': 'facebook', 'instagram.com': 'instagram', 'l.instagram.com': 'instagram', 'tiktok.com': 'tiktok', 'linkedin.com': 'linkedin', 'lnkd.in': 'linkedin', 'reddit.com': 'reddit', 'out.reddit.com': 'reddit', 'x.com': 'x', 't.co': 'x', 'twitter.com': 'x', 'youtube.com': 'youtube', 'm.youtube.com': 'youtube', 'web.whatsapp.com': 'whatsapp', 'wa.me': 'whatsapp', 'pinterest.com': 'pinterest', 'threads.net': 'threads', 'snapchat.com': 'snapchat' };
  var MAIL = /(^|\.)(mail\.google\.com|outlook\.live\.com|outlook\.office\.com|mail\.yahoo\.com|mail\.aol\.com)$/;

  function refHost() { try { return document.referrer ? new URL(document.referrer).hostname.replace(/^www\./, '') : ''; } catch (e) { return ''; } }

  function classify() {
    var t = { source: '', medium: '', campaign: q('utm_campaign'), content: q('utm_content'), term: q('utm_term'), channel: '', referrer: refHost(), click_id: '' };
    var us = q('utm_source'), um = q('utm_medium');
    var gclid = q('gclid') || q('gbraid') || q('wbraid'), ttclid = q('ttclid'), msclkid = q('msclkid'), fbclid = q('fbclid'), rdt = q('rdt_cid');
    if (us || um) {
      t.source = us.toLowerCase(); t.medium = um.toLowerCase();
      var m = t.medium;
      t.channel = /^(cpc|ppc|paid|paidsearch|paid_search)$/.test(m) ? 'paid_search'
        : /^(paid_social|paidsocial|social_paid|cpm|paid-social)$/.test(m) ? 'paid_social'
        : /^(email|newsletter)$/.test(m) ? 'email'
        : /^(social|organic_social|social_organic)$/.test(m) ? 'organic_social'
        : /^(sms|push|whatsapp)$/.test(m) ? m
        : /^(referral|partner|affiliate)$/.test(m) ? 'referral'
        : /^(qr|print|flyer|ooh)$/.test(m) ? 'offline'
        : m === 'share' ? 'share' : 'other';
    } else if (gclid) { t.source = 'google'; t.medium = 'cpc'; t.channel = 'paid_search'; t.click_id = 'gclid'; }
    else if (msclkid) { t.source = 'bing'; t.medium = 'cpc'; t.channel = 'paid_search'; t.click_id = 'msclkid'; }
    else if (ttclid) { t.source = 'tiktok'; t.medium = 'paid_social'; t.channel = 'paid_social'; t.click_id = 'ttclid'; }
    else if (rdt) { t.source = 'reddit'; t.medium = 'paid_social'; t.channel = 'paid_social'; t.click_id = 'rdt_cid'; }
    else if (t.referrer && !OWN.test(t.referrer)) {
      var r = t.referrer;
      if (AI.test(r)) { t.source = r.split('.').slice(-2, -1)[0]; t.medium = 'ai'; t.channel = 'ai_assistant'; }
      else if (SEARCH.test(r)) { t.source = r.indexOf('google') > -1 ? 'google' : r.split('.').slice(-2, -1)[0]; t.medium = 'organic'; t.channel = 'organic_search'; }
      else if (SOCIAL[r] || SOCIAL[r.split('.').slice(-2).join('.')]) { t.source = SOCIAL[r] || SOCIAL[r.split('.').slice(-2).join('.')]; t.medium = 'social'; t.channel = 'organic_social'; }
      else if (MAIL.test(r)) { t.source = r; t.medium = 'email'; t.channel = 'email'; }
      else { t.source = r; t.medium = 'referral'; t.channel = 'referral'; }
      if (fbclid && t.channel === 'organic_social') t.click_id = 'fbclid';
    } else if (fbclid) { t.source = 'facebook'; t.medium = 'social'; t.channel = 'organic_social'; t.click_id = 'fbclid'; }
    else if (t.referrer && OWN.test(t.referrer)) { return null; } /* moving between our own sites: not a new visit */
    else { t.source = '(direct)'; t.medium = '(none)'; t.channel = 'direct'; }
    t.landing_page = location.pathname; t.site = SITE; t.at = new Date().toISOString();
    return t;
  }

  var now = classify();
  var first = getC('ctl_ft');
  var last = getC('ctl_lt');
  if (now) {
    if (!first) { first = now; setC('ctl_ft', first); }
    if (!last || now.channel !== 'direct') { last = now; setC('ctl_lt', last); }
  }
  first = first || {}; last = last || {};

  function flat(prefix, o) { var r = {}; ['source', 'medium', 'campaign', 'content', 'term', 'channel', 'landing_page', 'site', 'at'].forEach(function (k) { if (o[k]) r[prefix + k] = o[k]; }); return r; }
  var FT = flat('first_touch_', first), LT = flat('last_touch_', last);
  function assign(a, b) { for (var k in b) if (b.hasOwnProperty(k) && a[k] == null) a[k] = b[k]; return a; }

  function ready(fn, tries) {
    var c = window.cioanalytics;
    if (c && typeof c.track === 'function') return fn(c);
    if ((tries || 0) > 100) return; setTimeout(function () { ready(fn, (tries || 0) + 1); }, 100);
  }

  ready(function (cio) {
    /* 1. Every call carries the source */
    try {
      if (cio.addSourceMiddleware) cio.addSourceMiddleware(function (ctx) {
        try {
          var o = ctx.payload.obj;
          if (o.type === 'identify') { o.traits = assign(o.traits || {}, assign(assign({}, FT), LT)); }
          else { o.properties = assign(o.properties || {}, assign({ site: SITE, channel: last.channel || '', source: last.source || '', medium: last.medium || '', campaign: last.campaign || '', content: last.content || '' }, {})); }
        } catch (e) {}
        ctx.next(ctx.payload);
      });
    } catch (e) {}

    /* 2. The page view, once */
    try { cio.page(undefined, document.title, { site: SITE, landing_channel: now ? now.channel : 'internal' }); } catch (e) {}

    /* 3. CTA clicks: any link or button with data-track, class btn/cta, or going to the app stores, Zoom, a booking page or WhatsApp */
    document.addEventListener('click', function (e) {
      var el = e.target.closest ? e.target.closest('a,button') : null; if (!el) return;
      var href = el.getAttribute('href') || '';
      var hit = el.hasAttribute('data-track') || /(^|\s)(btn|cta|button)/i.test(el.className || '') || /apps\.apple\.com|play\.google\.com|zoom\.us|meetings\.hubspot\.com|book-a-call|wa\.me|onelink\.me/.test(href);
      if (!hit) return;
      var label = (el.getAttribute('data-track') || el.innerText || el.getAttribute('aria-label') || '').trim().replace(/\s+/g, ' ').slice(0, 80);
      try { cio.track('cta_clicked', { label: label, href: href.slice(0, 200), page: location.pathname }); } catch (x) {}
    }, true);

    /* 4. Keep one visitor across bayuti.com and crowdtolive.com: add the anonymous ID to links between the two */
    try {
      var aid = cio.user && cio.user().anonymousId ? cio.user().anonymousId() : '';
      if (aid) document.addEventListener('click', function (e) {
        var a = e.target.closest ? e.target.closest('a[href]') : null; if (!a) return;
        var u; try { u = new URL(a.href, location.href); } catch (x) { return; }
        var to = u.hostname.replace(/^www\./, '');
        var cross = (/crowdtolive\.com$/.test(to) && ROOT === '.bayuti.com') || (/bayuti\.com$/.test(to) && ROOT === '.crowdtolive.com');
        if (cross && !u.searchParams.get('ajs_aid')) { u.searchParams.set('ajs_aid', aid); a.href = u.toString(); }
      }, true);
    } catch (e) {}
  });

  /* For forms that do not identify yet: window.ctlIdentify(email, {first_name, city_slug, ...}) */
  window.ctlIdentify = function (email, traits) {
    if (!email) return; email = String(email).trim().toLowerCase();
    ready(function (cio) { try { cio.identify(email, assign(assign({ email: email }, traits || {}), assign(assign({}, FT), LT))); } catch (e) {} });
  };
})();
