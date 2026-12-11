const {
  escapeHtml,
  hexToRgb,
  toBnDigits,
  formatPromiseNum,
  formatDate,
  calcDaysLeft,
  extractYouTubeId,
  getPromiseIconSvg
} = require('./helpers');

function t(settings, baseKey, lang) {
  const primary = settings[`${baseKey}_${lang}`];
  if (primary && String(primary).trim()) return primary;
  const fallback = settings[`${baseKey}_${lang === 'bn' ? 'en' : 'bn'}`];
  return fallback || '';
}

function itemT(item, field, lang) {
  const val = item[`${field}_${lang}`];
  if (val && String(val).trim()) return val;
  return item[`${field}_${lang === 'bn' ? 'en' : 'bn'}`] || '';
}

function themeCssVars(s) {
  const primary = s.color_primary || '#0b6e4f';
  const primaryDark = s.color_primary_dark || '#09563e';
  const primarySoft = s.color_primary_soft || '#d5e1d8';
  const accent = s.color_accent || '#f2a516';
  const bg = s.color_bg || '#f6f4ee';
  return `<style>
:root {
  --c-primary: ${escapeHtml(primary)};
  --c-primary-rgb: ${hexToRgb(primary)};
  --c-primary-dark: ${escapeHtml(primaryDark)};
  --c-primary-soft: ${escapeHtml(primarySoft)};
  --c-accent: ${escapeHtml(accent)};
  --c-accent-rgb: ${hexToRgb(accent)};
  --c-bg: ${escapeHtml(bg)};
}
</style>`;
}

const ICONS = {
  menu: `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 7h16M4 12h16M4 17h16"/></svg>`,
  calendar: `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="3"/><path d="M16 2v4M8 2v4M3 10h18"/></svg>`,
  phone: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.8 19.8 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.8 19.8 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.34 1.85.57 2.81.7A2 2 0 0 1 22 16.92Z"/></svg>`,
  whatsapp: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5Z"/></svg>`,
  facebook: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z"/></svg>`,
  pin: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg>`,
  play: `<svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>`
};

const NAV_LABELS = {
  bn: {
    bio: 'পরিচিতি',
    promises: 'প্রতিশ্রুতি',
    activities: 'কার্যক্রম',
    gallery: 'গ্যালারি',
    contact: 'যোগাযোগ',
    otherShort: 'EN',
    otherFull: 'English',
    readMore: 'বিস্তারিত পড়ুন',
    allNews: 'সকল কার্যক্রম দেখুন',
    backHome: 'প্রথম পাতায় ফিরুন',
    backNews: 'কার্যক্রম ও খবর',
    top: 'উপরে যান',
    callLabel: 'কল করুন',
    waLabel: 'হোয়াটসঅ্যাপ',
    fbLabel: 'ফেসবুক',
    formName: 'আপনার নাম',
    formPhone: 'মোবাইল নম্বর',
    formPhonePh: 'যেমন: ০১৭১২৩৪৫৬৭৮',
    formMsg: 'আপনার বার্তা / মতামত / সমস্যা',
    formSubmit: 'বার্তা পাঠান',
    share: 'শেয়ার করুন:'
  },
  en: {
    bio: 'About',
    promises: 'Promises',
    activities: 'Activities',
    gallery: 'Gallery',
    contact: 'Contact',
    otherShort: 'বাং',
    otherFull: 'বাংলা',
    readMore: 'Read more',
    allNews: 'View all activities',
    backHome: 'Back to home',
    backNews: 'Activities & News',
    top: 'Back to top',
    callLabel: 'Call us',
    waLabel: 'WhatsApp',
    fbLabel: 'Facebook',
    formName: 'Your Name',
    formPhone: 'Mobile Number',
    formPhonePh: 'e.g. 01712345678',
    formMsg: 'Your message / feedback / issue',
    formSubmit: 'Send message',
    share: 'Share:'
  }
};

function renderShell({ lang, title, description, settings, currentPath, bodyHtml }) {
  const L = NAV_LABELS[lang];
  const homeUrl = lang === 'en' ? '/en' : '/';
  const switchUrl =
    lang === 'en'
      ? currentPath.replace(/^\/en/, '') || '/'
      : currentPath === '/'
        ? '/en'
        : `/en${currentPath}`;
  const isHome = currentPath === '/' || currentPath === '/en';
  const anchorPrefix = isHome ? '' : homeUrl;
  const candidateName = t(settings, 'candidate_name', lang);
  const candidateRole = t(settings, 'candidate_role', lang);
  const voteBadge = t(settings, 'footer_vote_badge', lang);
  const copyright = t(settings, 'copyright', lang);
  const phoneClean = (settings.phone_raw || '').replace(/[^\d+]/g, '');
  const waClean = (settings.whatsapp_raw || '').replace(/[^\d]/g, '');
  const showLang = settings.show_lang_switch !== '0';

  const navLinks = [
    settings.show_bio !== '0' ? { href: `${anchorPrefix}#bio`, label: L.bio } : null,
    settings.show_promises !== '0' ? { href: `${anchorPrefix}#promises`, label: L.promises } : null,
    settings.show_activities !== '0' ? { href: `${anchorPrefix}#activities`, label: L.activities } : null,
    settings.show_gallery !== '0' ? { href: `${anchorPrefix}#gallery`, label: L.gallery } : null,
    settings.show_contact !== '0' ? { href: `${anchorPrefix}#contact`, label: L.contact } : null
  ].filter(Boolean);

  return `<!DOCTYPE html>
<html lang="${lang}">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${escapeHtml(title)}</title>
  <meta name="description" content="${escapeHtml(description || t(settings, 'site_meta_desc', lang))}" />
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Hind+Siliguri:wght@400;500;600;700&display=swap" rel="stylesheet" />
  <link rel="icon" type="image/jpeg" href="${escapeHtml(settings.symbol_photo || '/uploads/campaign/symbol-paddy.jpg')}" />
  <link rel="stylesheet" href="/assets/site.css" />
  ${themeCssVars(settings)}
</head>
<body id="top">
  <header class="site-header">
    <div class="wrap header-inner">
      <a class="brand" href="${homeUrl}">
        ${settings.symbol_photo ? `<img class="brand-symbol" src="${escapeHtml(settings.symbol_photo)}" alt="${escapeHtml(t(settings, 'symbol_name', lang))}" width="40" height="40" />` : ''}
        <span class="brand-name">${escapeHtml(candidateName)}</span>
      </a>
      <div class="header-right">
        <nav class="nav-desktop" aria-label="Primary">
          ${navLinks.map(n => `<a href="${escapeHtml(n.href)}">${escapeHtml(n.label)}</a>`).join('')}
        </nav>
        ${showLang ? `<a class="lang-pill" href="${escapeHtml(switchUrl)}" aria-label="Switch language">${escapeHtml(L.otherShort)}</a>` : ''}
        <details class="nav-mobile">
          <summary aria-label="Menu">${ICONS.menu}</summary>
          <div class="nav-mobile-menu">
            ${navLinks.map(n => `<a href="${escapeHtml(n.href)}">${escapeHtml(n.label)}</a>`).join('')}
            ${showLang ? `<a href="${escapeHtml(switchUrl)}">${escapeHtml(L.otherFull)}</a>` : ''}
          </div>
        </details>
      </div>
    </div>
  </header>

  <main>${bodyHtml}</main>

  <footer class="site-footer">
    <div class="wrap">
      <div class="foot-top">
        <div>
          <p class="foot-name">${escapeHtml(candidateName)}</p>
          <p class="foot-role">${escapeHtml(candidateRole)}</p>
          ${voteBadge ? `<span class="foot-badge">${escapeHtml(voteBadge)}</span>` : ''}
        </div>
        <nav class="foot-nav" aria-label="Footer">
          ${navLinks.map(n => `<a href="${escapeHtml(n.href)}">${escapeHtml(n.label)}</a>`).join('')}
          ${showLang ? `<a href="${escapeHtml(switchUrl)}">${escapeHtml(L.otherFull)}</a>` : ''}
        </nav>
        <div class="foot-social">
          ${settings.facebook_url ? `<a href="${escapeHtml(settings.facebook_url)}" target="_blank" rel="noopener" aria-label="Facebook">${ICONS.facebook}</a>` : ''}
          ${waClean ? `<a href="https://wa.me/${escapeHtml(waClean)}" target="_blank" rel="noopener" aria-label="WhatsApp">${ICONS.whatsapp}</a>` : ''}
          ${phoneClean ? `<a href="tel:${escapeHtml(phoneClean)}" aria-label="Call">${ICONS.phone}</a>` : ''}
        </div>
      </div>
      <div class="foot-bottom">
        <span>${escapeHtml(copyright)}</span>
        <a href="#top">&uarr; ${escapeHtml(L.top)}</a>
      </div>
    </div>
  </footer>

  ${phoneClean ? `<a class="fab-call" href="tel:${escapeHtml(phoneClean)}" aria-label="${escapeHtml(L.callLabel)}">${ICONS.phone}</a>` : ''}

  <script src="/assets/site.js" defer></script>
</body>
</html>`;
}

function renderCountdown(settings, lang) {
  if (settings.show_countdown === '0' || !settings.election_date) return '';
  const days = calcDaysLeft(settings.election_date);
  const formattedDate = formatDate(settings.election_date, lang);
  let mainText = '';
  let subText = '';
  if (lang === 'en') {
    if (days > 0) mainText = `${days} days left until the election`;
    else if (days === 0) mainText = 'Election Day is Today!';
    else mainText = 'Election Completed';
    subText = `Election: ${formattedDate}`;
  } else {
    if (days > 0) mainText = `নির্বাচনের আর ${toBnDigits(days)} দিন বাকি`;
    else if (days === 0) mainText = 'আজ নির্বাচনের দিন!';
    else mainText = 'নির্বাচন সম্পন্ন হয়েছে';
    subText = `নির্বাচন: ${formattedDate}`;
  }
  return `
  <div class="countdown anim a6">
    <span class="countdown-icon">${ICONS.calendar}</span>
    <div>
      <div class="countdown-main">${escapeHtml(mainText)}</div>
      <div class="countdown-sub">${escapeHtml(subText)}</div>
    </div>
  </div>`;
}

function renderHomePage({ lang, settings, facts, promises, posts, gallery }) {
  const L = NAV_LABELS[lang];
  const newsPrefix = lang === 'en' ? '/en/news' : '/news';
  const candidateName = t(settings, 'candidate_name', lang);
  const candidateRole = t(settings, 'candidate_role', lang);
  const bgHex = settings.color_bg || '#f6f4ee';
  const phoneClean = (settings.phone_raw || '').replace(/[^\d+]/g, '');
  const waClean = (settings.whatsapp_raw || '').replace(/[^\d]/g, '');

  const bioParagraphs = t(settings, 'bio_text', lang)
    .split(/\n\s*\n/)
    .map(p => p.trim())
    .filter(Boolean);

  const visiblePosts = posts.slice(0, 3);

  const bodyHtml = `
  <!-- Hero Section -->
  <section class="hero">
    <span class="hero-blob hero-blob-1" aria-hidden="true"></span>
    <span class="hero-blob hero-blob-2" aria-hidden="true"></span>
    <div class="wrap hero-grid">
      <div class="hero-text">
        <div class="hero-kicker anim a1">
          <span class="kicker-dot" aria-hidden="true"></span>
          <span>${escapeHtml(t(settings, 'kicker', lang))}</span>
        </div>
        <h1 class="hero-name anim a2">${escapeHtml(candidateName)}</h1>
        <p class="hero-role anim a3">${escapeHtml(candidateRole)}</p>
        <p class="hero-slogan anim a4">${escapeHtml(t(settings, 'slogan', lang))}</p>
        <div class="hero-actions anim a5">
          <a class="btn btn-accent" href="#promises">${escapeHtml(t(settings, 'cta_primary', lang))} &rarr;</a>
          <a class="btn btn-glass" href="#contact">${escapeHtml(t(settings, 'cta_secondary', lang))}</a>
        </div>
        ${renderCountdown(settings, lang)}
      </div>

      <div class="hero-visual anim a3">
        <div class="photo-wrap">
          <div class="photo-ring">
            <img class="hero-photo" src="${escapeHtml(settings.hero_photo || '/uploads/campaign/hero-portrait.jpg')}" alt="${escapeHtml(candidateName)}" />
          </div>
          <div class="symbol-badge">
            ${settings.symbol_photo ? `<img src="${escapeHtml(settings.symbol_photo)}" alt="${escapeHtml(t(settings, 'symbol_name', lang))}" />` : ''}
            <div class="symbol-badge-text">
              <span class="symbol-badge-label">${escapeHtml(t(settings, 'symbol_label', lang))}</span>
              <span class="symbol-badge-name">${escapeHtml(t(settings, 'symbol_name', lang))}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
    <svg class="hero-wave" viewBox="0 0 1440 72" preserveAspectRatio="none" aria-hidden="true">
      <path d="M0,24 C420,76 1020,-10 1440,36 L1440,72 L0,72 Z" fill="${escapeHtml(bgHex)}"></path>
    </svg>
  </section>

  ${
    settings.show_bio !== '0'
      ? `
  <!-- Bio Section -->
  <section id="bio" class="section bio">
    <div class="wrap bio-grid">
      <div class="bio-photo-frame reveal">
        <img class="bio-photo" src="${escapeHtml(settings.bio_photo || '/uploads/campaign/mosque-speech.jpg')}" alt="${escapeHtml(candidateName)}" />
      </div>
      <div class="bio-content reveal">
        <h2 class="section-title">${escapeHtml(t(settings, 'bio_title', lang))}</h2>
        <div class="title-accent"></div>
        <div class="bio-prose">
          ${bioParagraphs.map(p => `<p>${escapeHtml(p)}</p>`).join('')}
        </div>
        ${
          facts.length
            ? `<dl class="facts">
            ${facts
              .map(
                f => `<div class="fact-card">
                <dt>${escapeHtml(itemT(f, 'label', lang))}</dt>
                <dd>${escapeHtml(itemT(f, 'value', lang))}</dd>
              </div>`
              )
              .join('')}
          </dl>`
            : ''
        }
      </div>
    </div>
  </section>`
      : ''
  }

  ${
    settings.show_promises !== '0' && promises.length
      ? `
  <!-- Promises Section -->
  <section id="promises" class="section promises">
    <div class="wrap">
      <div class="section-header reveal">
        <h2 class="section-title">${escapeHtml(t(settings, 'promises_title', lang))}</h2>
        <div class="title-accent"></div>
        <p class="section-sub">${escapeHtml(t(settings, 'promises_subtitle', lang))}</p>
      </div>
      <ol class="promise-grid">
        ${promises
          .map(
            (p, idx) => `
          <li class="promise-card reveal">
            <span class="promise-num" aria-hidden="true">${escapeHtml(formatPromiseNum(idx, lang))}</span>
            <div class="promise-icon">${getPromiseIconSvg(p.icon)}</div>
            <h3>${escapeHtml(itemT(p, 'title', lang))}</h3>
            <p>${escapeHtml(itemT(p, 'desc', lang))}</p>
          </li>`
          )
          .join('')}
      </ol>
    </div>
  </section>`
      : ''
  }

  ${
    settings.show_activities !== '0' && visiblePosts.length
      ? `
  <!-- Activities & News Section -->
  <section id="activities" class="section activities">
    <div class="wrap">
      <div class="section-header reveal">
        <h2 class="section-title">${escapeHtml(t(settings, 'activities_title', lang))}</h2>
        <div class="title-accent"></div>
        <p class="section-sub">${escapeHtml(t(settings, 'activities_subtitle', lang))}</p>
      </div>
      <div class="post-grid">
        ${visiblePosts.map(p => renderPostCard(p, lang, newsPrefix, L.readMore)).join('')}
      </div>
      ${
        posts.length > 3
          ? `<div class="section-more reveal"><a class="btn btn-outline" href="${newsPrefix}">${escapeHtml(L.allNews)} &rarr;</a></div>`
          : ''
      }
    </div>
  </section>`
      : ''
  }

  ${
    settings.show_gallery !== '0' && gallery.length
      ? `
  <!-- Photo & Video Gallery -->
  <section id="gallery" class="section gallery">
    <div class="wrap">
      <div class="section-header reveal">
        <h2 class="section-title">${escapeHtml(t(settings, 'gallery_title', lang))}</h2>
        <div class="title-accent"></div>
      </div>
      <ul class="g-grid">
        ${gallery.map((g, idx) => renderGalleryTile(g, idx, lang)).join('')}
      </ul>
    </div>
    <dialog id="galleryLightbox" class="lightbox" aria-label="Image viewer">
      <button type="button" class="lb-close" aria-label="Close">&times;</button>
      <button type="button" class="lb-prev" aria-label="Previous">&#8249;</button>
      <button type="button" class="lb-next" aria-label="Next">&#8250;</button>
      <div class="lb-inner">
        <img class="lb-img" src="" alt="" />
        <div class="lb-caption"></div>
      </div>
    </dialog>
  </section>`
      : ''
  }

  ${
    settings.show_contact !== '0'
      ? `
  <!-- Contact Section -->
  <section id="contact" class="section contact">
    <div class="wrap contact-grid">
      <div class="contact-info reveal">
        <h2 class="section-title">${escapeHtml(t(settings, 'contact_title', lang))}</h2>
        <div class="title-accent"></div>
        <p class="contact-intro">${escapeHtml(t(settings, 'contact_intro', lang))}</p>
        <div class="contact-list">
          ${
            phoneClean
              ? `<a class="cl" href="tel:${escapeHtml(phoneClean)}">
              <span class="cl-icon phone">${ICONS.phone}</span>
              <div>
                <div class="cl-label">${escapeHtml(L.callLabel)}</div>
                <div class="cl-val">${escapeHtml(t(settings, 'phone_display', lang))}</div>
              </div>
            </a>`
              : ''
          }
          ${
            waClean
              ? `<a class="cl" href="https://wa.me/${escapeHtml(waClean)}" target="_blank" rel="noopener">
              <span class="cl-icon whatsapp">${ICONS.whatsapp}</span>
              <div>
                <div class="cl-label">${escapeHtml(L.waLabel)}</div>
                <div class="cl-val">${escapeHtml(t(settings, 'whatsapp_display', lang))}</div>
              </div>
            </a>`
              : ''
          }
          ${
            settings.facebook_url
              ? `<a class="cl" href="${escapeHtml(settings.facebook_url)}" target="_blank" rel="noopener">
              <span class="cl-icon facebook">${ICONS.facebook}</span>
              <div>
                <div class="cl-label">${escapeHtml(L.fbLabel)}</div>
                <div class="cl-val">${escapeHtml(settings.facebook_label || 'facebook.com')}</div>
              </div>
            </a>`
              : ''
          }
          ${
            t(settings, 'office_address', lang)
              ? `<div class="cl">
              <span class="cl-icon office">${ICONS.pin}</span>
              <div>
                <div class="cl-label">${escapeHtml(t(settings, 'office_label', lang))}</div>
                <div class="cl-val">${escapeHtml(t(settings, 'office_address', lang))}</div>
              </div>
            </div>`
              : ''
          }
        </div>
      </div>

      <div class="form-card reveal">
        <h3>${escapeHtml(t(settings, 'contact_form_title', lang))}</h3>
        <div id="formFeedback" class="form-feedback" role="status" aria-live="polite"></div>
        <form id="citizenMessageForm" action="/api/messages" method="post">
          <input type="hidden" name="lang" value="${lang}" />
          <div class="field">
            <label for="msgName">${escapeHtml(L.formName)}</label>
            <input id="msgName" name="name" type="text" required minlength="2" maxlength="80" />
          </div>
          <div class="field">
            <label for="msgPhone">${escapeHtml(L.formPhone)}</label>
            <input id="msgPhone" name="phone" type="tel" required maxlength="20" placeholder="${escapeHtml(L.formPhonePh)}" />
          </div>
          <div class="field">
            <label for="msgBody">${escapeHtml(L.formMsg)}</label>
            <textarea id="msgBody" name="message" rows="5" required minlength="5" maxlength="2000"></textarea>
          </div>
          <button type="submit" class="btn btn-primary">${escapeHtml(L.formSubmit)} &rarr;</button>
        </form>
      </div>
    </div>
  </section>`
      : ''
  }`;

  return renderShell({
    lang,
    title: `${candidateName} — ${candidateRole}`,
    description: t(settings, 'site_meta_desc', lang),
    settings,
    currentPath: lang === 'en' ? '/en' : '/',
    bodyHtml
  });
}

function renderPostCard(post, lang, newsPrefix, readMoreLabel) {
  const title = itemT(post, 'title', lang);
  const excerpt = itemT(post, 'excerpt', lang);
  const date = formatDate(post.published_at, lang);
  const url = `${newsPrefix}/${encodeURIComponent(post.slug)}`;
  return `
  <article class="post-card reveal">
    <a href="${url}" class="post-thumb">
      <img src="${escapeHtml(post.image || '/uploads/campaign/evening-outreach.jpg')}" alt="${escapeHtml(title)}" />
    </a>
    <div class="post-body">
      <time class="post-date" datetime="${escapeHtml(post.published_at)}">${escapeHtml(date)}</time>
      <h3><a href="${url}">${escapeHtml(title)}</a></h3>
      <p>${escapeHtml(excerpt)}</p>
      <a class="read-more" href="${url}">${escapeHtml(readMoreLabel)} <span>&rarr;</span></a>
    </div>
  </article>`;
}

function renderGalleryTile(item, idx, lang) {
  const caption = itemT(item, 'caption', lang);
  if (item.type === 'video') {
    const ytId = extractYouTubeId(item.video_url);
    const thumb = item.image || (ytId ? `https://i.ytimg.com/vi/${ytId}/hqdefault.jpg` : '');
    return `
    <li class="g-item g-video reveal" tabindex="0" data-yt="${escapeHtml(ytId)}" data-caption="${escapeHtml(caption)}">
      ${thumb ? `<img src="${escapeHtml(thumb)}" alt="${escapeHtml(caption)}" />` : ''}
      <div class="g-play"><span class="g-play-btn">${ICONS.play}</span></div>
      ${caption ? `<span class="g-caption">${escapeHtml(caption)}</span>` : ''}
    </li>`;
  }
  const featured = item.is_featured || idx === 0;
  return `
  <li class="g-item ${featured ? 'g-featured' : ''} reveal" tabindex="0" data-photo="${escapeHtml(item.image)}" data-caption="${escapeHtml(caption)}">
    <img src="${escapeHtml(item.image)}" alt="${escapeHtml(caption)}" />
    ${caption ? `<span class="g-caption">${escapeHtml(caption)}</span>` : ''}
  </li>`;
}

function renderNewsArchive({ lang, settings, posts }) {
  const L = NAV_LABELS[lang];
  const homeUrl = lang === 'en' ? '/en' : '/';
  const newsPrefix = lang === 'en' ? '/en/news' : '/news';
  const heading = t(settings, 'activities_title', lang);
  const candidateName = t(settings, 'candidate_name', lang);

  const bodyHtml = `
  <section class="page-hero">
    <div class="wrap">
      <a class="back-link" href="${homeUrl}">&larr; ${escapeHtml(L.backHome)}</a>
      <h1>${escapeHtml(heading)}</h1>
    </div>
  </section>
  <section class="section activities">
    <div class="wrap">
      <div class="post-grid">
        ${posts.map(p => renderPostCard(p, lang, newsPrefix, L.readMore)).join('')}
      </div>
    </div>
  </section>`;

  return renderShell({
    lang,
    title: `${heading} — ${candidateName}`,
    settings,
    currentPath: newsPrefix,
    bodyHtml
  });
}

function renderArticlePage({ lang, settings, post, fullUrl }) {
  const L = NAV_LABELS[lang];
  const homeUrl = lang === 'en' ? '/en' : '/';
  const newsPrefix = lang === 'en' ? '/en/news' : '/news';
  const title = itemT(post, 'title', lang);
  const body = itemT(post, 'body', lang) || itemT(post, 'excerpt', lang);
  const paragraphs = body
    .split(/\n\s*\n/)
    .map(p => p.trim())
    .filter(Boolean);
  const candidateName = t(settings, 'candidate_name', lang);
  const encodedUrl = encodeURIComponent(fullUrl);
  const encodedTitle = encodeURIComponent(title);

  const bodyHtml = `
  <section class="page-hero">
    <div class="wrap narrow">
      <a class="back-link" href="${newsPrefix}">&larr; ${escapeHtml(L.backNews)}</a>
      <h1>${escapeHtml(title)}</h1>
      <div class="article-meta">
        ${ICONS.calendar}
        <time datetime="${escapeHtml(post.published_at)}">${escapeHtml(formatDate(post.published_at, lang))}</time>
      </div>
    </div>
  </section>
  <article class="article-body">
    <div class="wrap narrow">
      ${post.image ? `<img class="article-cover" src="${escapeHtml(post.image)}" alt="${escapeHtml(title)}" />` : ''}
      <div class="prose">
        ${paragraphs.map(p => `<p>${escapeHtml(p)}</p>`).join('')}
      </div>
      <div class="share-bar">
        <span class="share-label">${escapeHtml(L.share)}</span>
        <a class="share-btn fb" target="_blank" rel="noopener" href="https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}">${ICONS.facebook} Facebook</a>
        <a class="share-btn wa" target="_blank" rel="noopener" href="https://wa.me/?text=${encodedTitle}%20${encodedUrl}">${ICONS.whatsapp} WhatsApp</a>
      </div>
      <a class="btn btn-outline" href="${homeUrl}">&larr; ${escapeHtml(L.backHome)}</a>
    </div>
  </article>`;

  return renderShell({
    lang,
    title: `${title} — ${candidateName}`,
    description: itemT(post, 'excerpt', lang),
    settings,
    currentPath: `${newsPrefix}/${post.slug}`,
    bodyHtml
  });
}

function renderNotFound({ lang, settings }) {
  const L = NAV_LABELS[lang];
  const homeUrl = lang === 'en' ? '/en' : '/';
  const bodyHtml = `
  <section class="nf">
    <div class="wrap narrow">
      <h1>${lang === 'en' ? 'Page not found' : 'পাতাটি পাওয়া যায়নি'}</h1>
      <p style="color:var(--c-muted);margin-bottom:24px;">
        ${lang === 'en' ? 'The page you are looking for does not exist.' : 'আপনি যে পাতাটি খুঁজছেন তা পাওয়া যায়নি।'}
      </p>
      <a class="btn btn-outline" href="${homeUrl}">&larr; ${escapeHtml(L.backHome)}</a>
    </div>
  </section>`;

  return renderShell({
    lang,
    title: lang === 'en' ? '404 — Not Found' : '৪০৪ — পাতাটি পাওয়া যায়নি',
    settings,
    currentPath: homeUrl,
    bodyHtml
  });
}

module.exports = {
  renderHomePage,
  renderNewsArchive,
  renderArticlePage,
  renderNotFound
};
