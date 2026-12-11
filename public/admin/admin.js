(function () {
  const state = {
    admin: null,
    settings: {},
    facts: [],
    promises: [],
    posts: [],
    gallery: [],
    messages: [],
    icons: [],
    unreadCount: 0,
    activeTab: 'dashboard',
    editingFactId: null,
    editingPromiseId: null,
    editingPostId: null,
    editingGalleryId: null,
    msgFilter: 'all'
  };

  const TAB_TITLES = {
    dashboard: 'ড্যাশবোর্ড — সারসংক্ষেপ',
    hero: '১. হিরো সেকশন, প্রার্থী প্রোফাইল ও প্রতীক',
    bio: '২. আমার পরিচয় ও সংক্ষিপ্ত তথ্য',
    promises: '৩. আমার প্রতিশ্রুতি (ইশতেহার)',
    posts: '৪. কার্যক্রম ও খবর আপলোড',
    gallery: '৫. ছবি ও ভিডিও গ্যালারি',
    contact: '৬. যোগাযোগ, সোশ্যাল লিংক ও ফুটার',
    messages: '৭. জনগণের বার্তা ইনবক্স',
    theme: '৮. থিম, রঙ ও সেকশন কন্ট্রোল',
    account: '৯. অ্যাডমিন অ্যাকাউন্ট ও ব্যাকআপ'
  };

  const THEME_PRESETS = [
    { name: 'প্রগতি সবুজ ও সোনালী (ডিফল্ট)', primary: '#0b6e4f', dark: '#09563e', soft: '#d5e1d8', accent: '#f2a516', bg: '#f6f4ee' },
    { name: 'রয়্যাল নেভি ও সোনালী', primary: '#144272', dark: '#0a2647', soft: '#d9e4f0', accent: '#f59e0b', bg: '#f5f7fa' },
    { name: 'লাল-সবুজ দেশপ্রেম', primary: '#006a4e', dark: '#004d38', soft: '#d7ebe3', accent: '#e03131', bg: '#f6f5f0' },
    { name: 'ডিপ টিল ও অ্যাম্বার', primary: '#0f766e', dark: '#115e59', soft: '#d5ece9', accent: '#eab308', bg: '#f4f7f6' }
  ];

  const loginView = document.getElementById('loginView');
  const adminApp = document.getElementById('adminApp');
  const loginForm = document.getElementById('loginForm');
  const loginError = document.getElementById('loginError');
  const sidebar = document.getElementById('sidebar');
  const tabContainer = document.getElementById('tabContainer');
  const pageHeading = document.getElementById('pageHeading');
  const unreadBadge = document.getElementById('unreadBadge');
  const sbCandidateName = document.getElementById('sbCandidateName');
  const toastEl = document.getElementById('toast');

  let toastTimer = null;
  function toast(msg, isError = false) {
    toastEl.textContent = msg;
    toastEl.className = `toast show${isError ? ' err' : ''}`;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastEl.className = 'toast';
    }, 3200);
  }

  function esc(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function extractYtId(url) {
    if (!url) return '';
    const m = String(url).match(/(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/|youtube\.com\/shorts\/)([a-zA-Z0-9_-]{11})/) ||
              String(url).match(/^([a-zA-Z0-9_-]{11})$/);
    return m ? m[1] : '';
  }

  async function api(url, opts = {}) {
    const res = await fetch(url, {
      headers: opts.body instanceof FormData ? undefined : { 'Content-Type': 'application/json' },
      ...opts
    });
    const data = await res.json().catch(() => ({}));
    if (res.status === 401) {
      showLogin();
      throw new Error(data.error || 'লগইন প্রয়োজন');
    }
    if (!res.ok) throw new Error(data.error || 'অপারেশন ব্যর্থ হয়েছে');
    return data;
  }

  async function compressImageIfNeeded(file) {
    if (!file || !/^image\/(jpeg|png|webp)$/i.test(file.type) || file.size < 450 * 1024) {
      return file;
    }
    return new Promise(resolve => {
      const img = new Image();
      const url = URL.createObjectURL(file);
      img.onload = () => {
        URL.revokeObjectURL(url);
        const maxSide = 1600;
        let { width, height } = img;
        if (width > maxSide || height > maxSide) {
          if (width >= height) {
            height = Math.round((height * maxSide) / width);
            width = maxSide;
          } else {
            width = Math.round((width * maxSide) / height);
            height = maxSide;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);
        const outType = file.type === 'image/png' ? 'image/png' : 'image/jpeg';
        canvas.toBlob(
          blob => {
            if (!blob || blob.size >= file.size) return resolve(file);
            resolve(new File([blob], file.name.replace(/\.[^.]+$/, outType === 'image/png' ? '.png' : '.jpg'), { type: outType }));
          },
          outType,
          0.84
        );
      };
      img.onerror = () => {
        URL.revokeObjectURL(url);
        resolve(file);
      };
      img.src = url;
    });
  }

  async function uploadFile(file) {
    const prepared = await compressImageIfNeeded(file);
    const fd = new FormData();
    fd.append('file', prepared);
    const data = await api('/api/admin/upload', { method: 'POST', body: fd });
    return data.url;
  }

  function showLogin() {
    adminApp.classList.add('hidden');
    loginView.classList.remove('hidden');
  }

  function showAdmin() {
    loginView.classList.add('hidden');
    adminApp.classList.remove('hidden');
  }

  async function loadBootstrap() {
    const data = await api('/api/admin/bootstrap');
    state.admin = data.admin;
    state.settings = data.settings;
    state.facts = data.facts;
    state.promises = data.promises;
    state.posts = data.posts;
    state.gallery = data.gallery;
    state.messages = data.messages;
    state.icons = data.icons;
    state.unreadCount = data.unreadCount;

    sbCandidateName.textContent = state.settings.candidate_name_bn || 'অ্যাডমিন প্যানেল';
    if (state.unreadCount > 0) {
      unreadBadge.textContent = String(state.unreadCount);
      unreadBadge.classList.remove('hidden');
    } else {
      unreadBadge.classList.add('hidden');
    }
    renderTab();
  }

  function switchTab(tab) {
    state.activeTab = tab;
    state.editingFactId = null;
    state.editingPromiseId = null;
    state.editingPostId = null;
    state.editingGalleryId = null;
    sidebar.classList.remove('open');
    document.querySelectorAll('.sb-btn').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.tab === tab);
    });
    pageHeading.textContent = TAB_TITLES[tab] || 'অ্যাডমিন প্যানেল';
    renderTab();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function bindUploader(container, inputName, previewSelector) {
    const fileInput = container.querySelector(`input[data-upload-for="${inputName}"]`);
    const urlInput = container.querySelector(`input[name="${inputName}"]`);
    const preview = container.querySelector(previewSelector);
    if (!fileInput || !urlInput) return;

    fileInput.addEventListener('change', async () => {
      const file = fileInput.files?.[0];
      if (!file) return;
      try {
        toast('ছবি আপলোড হচ্ছে...');
        const url = await uploadFile(file);
        urlInput.value = url;
        if (preview) preview.src = url;
        toast('ছবি সফলভাবে আপলোড হয়েছে!');
      } catch (err) {
        toast(err.message, true);
      } finally {
        fileInput.value = '';
      }
    });

    urlInput.addEventListener('input', () => {
      if (preview && urlInput.value.trim()) preview.src = urlInput.value.trim();
    });
  }

  async function saveSettingsFromForm(form, extra = {}) {
    const fd = new FormData(form);
    const payload = { ...extra };
    for (const [k, v] of fd.entries()) {
      payload[k] = v;
    }
    const res = await api('/api/admin/settings', {
      method: 'PUT',
      body: JSON.stringify(payload)
    });
    state.settings = res.settings;
    sbCandidateName.textContent = state.settings.candidate_name_bn || 'অ্যাডমিন প্যানেল';
    toast('পরিবর্তন সফলভাবে সংরক্ষিত হয়েছে!');
  }

  // ==================== TAB RENDERERS ====================
  function renderTab() {
    switch (state.activeTab) {
      case 'dashboard': return renderDashboard();
      case 'hero': return renderHeroTab();
      case 'bio': return renderBioTab();
      case 'promises': return renderPromisesTab();
      case 'posts': return renderPostsTab();
      case 'gallery': return renderGalleryTab();
      case 'contact': return renderContactTab();
      case 'messages': return renderMessagesTab();
      case 'theme': return renderThemeTab();
      case 'account': return renderAccountTab();
    }
  }

  function renderDashboard() {
    const s = state.settings;
    tabContainer.innerHTML = `
      <div class="grid-4" style="margin-bottom:20px;">
        <div class="stat-card">
          <div class="stat-label">মোট প্রতিশ্রুতি</div>
          <div class="stat-val">${state.promises.length}</div>
        </div>
        <div class="stat-card">
          <div class="stat-label">কার্যক্রম ও খবর</div>
          <div class="stat-val">${state.posts.length}</div>
        </div>
        <div class="stat-card">
          <div class="stat-label">ছবি ও ভিডিও</div>
          <div class="stat-val">${state.gallery.length}</div>
        </div>
        <div class="stat-card">
          <div class="stat-label">অপঠিত বার্তা</div>
          <div class="stat-val" style="color:${state.unreadCount ? '#c81e1e' : 'var(--a-primary)'};">${state.unreadCount}</div>
        </div>
      </div>

      <div class="card">
        <div class="card-head">
          <div>
            <h3>সেকশন ধরে ধরে কনটেন্ট আপলোড ও এডিট করুন</h3>
            <p class="card-desc">ওয়েবসাইটের প্রতিটি অংশ এখান থেকে সরাসরি পরিবর্তন ও ছবি/ভিডিও আপলোড করতে পারবেন।</p>
          </div>
          <a class="btn btn-accent btn-sm" href="/" target="_blank" rel="noopener">লাইভ সাইট প্রিভিউ &nearr;</a>
        </div>
        <div class="grid-3">
          <button class="section-shortcut" data-jump="hero">
            <strong>১. হিরো ও প্রতীক</strong>
            <span>প্রার্থীর ছবি, নাম, পদবী, স্লোগান, প্রতীক ও নির্বাচনের কাউন্টডাউন</span>
          </button>
          <button class="section-shortcut" data-jump="bio">
            <strong>২. আমার পরিচয়</strong>
            <span>পরিচিতির ছবি, জীবনী লেখা ও শিক্ষা/পেশা/সমাজসেবা কার্ড</span>
          </button>
          <button class="section-shortcut" data-jump="promises">
            <strong>৩. আমার প্রতিশ্রুতি</strong>
            <span>নতুন প্রতিশ্রুতি যোগ, আইকন নির্বাচন, ক্রম পরিবর্তন ও এডিট</span>
          </button>
          <button class="section-shortcut" data-jump="posts">
            <strong>৪. কার্যক্রম ও খবর</strong>
            <span>উঠান বৈঠক, মেডিকেল ক্যাম্প বা যেকোনো খবরের পোস্ট ও ছবি আপলোড</span>
          </button>
          <button class="section-shortcut" data-jump="gallery">
            <strong>৫. ছবি ও ভিডিও গ্যালারি</strong>
            <span>ক্যাম্পেইনের ছবি আপলোড ও ইউটিউব ভিডিও যুক্ত করা</span>
          </button>
          <button class="section-shortcut" data-jump="contact">
            <strong>৬. যোগাযোগ ও ফুটার</strong>
            <span>মোবাইল, হোয়াটসঅ্যাপ, ফেসবুক, নির্বাচনী কার্যালয় ও ফুটার</span>
          </button>
        </div>
      </div>

      <div class="card">
        <div class="card-head">
          <div>
            <h3>দ্রুত প্রার্থীর নাম ও পদবী পরিবর্তন করুন</h3>
            <p class="card-desc">এখান থেকে অথবা "১. হিরো ও প্রতীক" ট্যাব থেকে যেকোনো সময় প্রার্থীর নাম, পদবী ও কপিরাইট বদলাতে পারবেন।</p>
          </div>
          <button class="btn btn-secondary btn-sm" data-jump="messages">জনগণের বার্তা দেখুন (${state.messages.length})</button>
        </div>
        <div style="display:flex;align-items:center;gap:18px;flex-wrap:wrap;margin-bottom:18px;">
          <img src="${esc(s.hero_photo)}" alt="" style="width:74px;height:74px;border-radius:50%;object-fit:cover;border:3px solid var(--a-accent);" />
          <img src="${esc(s.symbol_photo)}" alt="" style="width:54px;height:54px;border-radius:12px;object-fit:contain;border:1px solid var(--a-border);padding:4px;background:#fff;" />
          <div>
            <div style="font-size:1.15rem;font-weight:700;">${esc(s.candidate_name_bn)} <span style="color:var(--a-muted);font-weight:400;">(${esc(s.candidate_name_en)})</span></div>
            <div style="color:var(--a-muted);">${esc(s.candidate_role_bn)}</div>
          </div>
        </div>
        <form id="quickCandidateForm" style="padding:14px 16px;background:#f7f9f7;border-radius:12px;">
          <div class="grid-2">
            <div class="field"><label>প্রার্থীর নাম (বাংলা)</label><input type="text" name="candidate_name_bn" value="${esc(s.candidate_name_bn)}" required /></div>
            <div class="field"><label>Candidate Name (English)</label><input type="text" name="candidate_name_en" value="${esc(s.candidate_name_en)}" /></div>
            <div class="field"><label>পদবী ও ইউনিয়ন (বাংলা)</label><input type="text" name="candidate_role_bn" value="${esc(s.candidate_role_bn)}" /></div>
            <div class="field"><label>Role & Union (English)</label><input type="text" name="candidate_role_en" value="${esc(s.candidate_role_en)}" /></div>
          </div>
          <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:10px;">
            <label style="display:inline-flex;align-items:center;gap:6px;font-size:0.88rem;color:var(--a-muted);">
              <input type="checkbox" id="syncCopyrightCheck" checked /> ফুটার কপিরাইটের নামও স্বয়ংক্রিয়ভাবে আপডেট করো
            </label>
            <button type="submit" class="btn btn-primary btn-sm">নাম ও পদবী সংরক্ষণ করুন</button>
          </div>
        </form>
      </div>
    `;

    tabContainer.querySelectorAll('[data-jump]').forEach(btn => {
      btn.addEventListener('click', () => switchTab(btn.dataset.jump));
    });

    document.getElementById('quickCandidateForm')?.addEventListener('submit', async e => {
      e.preventDefault();
      const form = e.target;
      const fd = new FormData(form);
      const extra = {};
      if (document.getElementById('syncCopyrightCheck')?.checked) {
        const bnName = String(fd.get('candidate_name_bn') || '').trim();
        const enName = String(fd.get('candidate_name_en') || '').trim();
        if (bnName) extra.copyright_bn = `© ২০২৬ ${bnName}`;
        if (enName) extra.copyright_en = `© 2026 ${enName}`;
      }
      try {
        await saveSettingsFromForm(form, extra);
        renderDashboard();
      } catch (err) {
        toast(err.message, true);
      }
    });
  }

  function renderHeroTab() {
    const s = state.settings;
    tabContainer.innerHTML = `
      <form id="heroForm" class="card">
        <div class="card-head">
          <div>
            <h3>হিরো সেকশন ও প্রতীক কনটেন্ট</h3>
            <p class="card-desc">ওয়েবসাইটের একদম উপরের ব্যানার, প্রার্থীর ছবি, প্রতীক ও নির্বাচনের তারিখ এখান থেকে পরিবর্তন করুন।</p>
          </div>
          <button type="submit" class="btn btn-primary">সংরক্ষণ করুন</button>
        </div>

        <div class="grid-2" style="margin-bottom:18px;">
          <div class="field">
            <label>প্রার্থীর গোল ছবি (হিরো পোর্ট্রেট)</label>
            <div class="upload-box">
              <img id="heroPhotoPreview" class="upload-preview round" src="${esc(s.hero_photo)}" alt="Hero" />
              <div class="upload-meta">
                <input type="text" name="hero_photo" value="${esc(s.hero_photo)}" />
                <div class="upload-actions">
                  <label class="btn btn-secondary btn-sm" style="cursor:pointer;">
                    📷 নতুন ছবি আপলোড
                    <input type="file" accept="image/*" data-upload-for="hero_photo" hidden />
                  </label>
                </div>
              </div>
            </div>
          </div>

          <div class="field">
            <label>নির্বাচনী প্রতীকের ছবি (হেডার ও হিরো ব্যাজ)</label>
            <div class="upload-box">
              <img id="symbolPhotoPreview" class="upload-preview contain" src="${esc(s.symbol_photo)}" alt="Symbol" />
              <div class="upload-meta">
                <input type="text" name="symbol_photo" value="${esc(s.symbol_photo)}" />
                <div class="upload-actions">
                  <label class="btn btn-secondary btn-sm" style="cursor:pointer;">
                    🍍 প্রতীক আপলোড
                    <input type="file" accept="image/*" data-upload-for="symbol_photo" hidden />
                  </label>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div class="grid-2">
          <div class="field"><label>উপরের ছোট ব্যাজ (বাংলা)</label><input type="text" name="kicker_bn" value="${esc(s.kicker_bn)}" /></div>
          <div class="field"><label>Top Kicker Badge (English)</label><input type="text" name="kicker_en" value="${esc(s.kicker_en)}" /></div>

          <div class="field"><label>প্রার্থীর নাম (বাংলা)</label><input type="text" name="candidate_name_bn" value="${esc(s.candidate_name_bn)}" required /></div>
          <div class="field"><label>Candidate Name (English)</label><input type="text" name="candidate_name_en" value="${esc(s.candidate_name_en)}" /></div>

          <div class="field"><label>পদবী ও ইউনিয়ন (বাংলা)</label><input type="text" name="candidate_role_bn" value="${esc(s.candidate_role_bn)}" /></div>
          <div class="field"><label>Role & Constituency (English)</label><input type="text" name="candidate_role_en" value="${esc(s.candidate_role_en)}" /></div>

          <div class="field"><label>নির্বাচনী স্লোগান (বাংলা)</label><input type="text" name="slogan_bn" value="${esc(s.slogan_bn)}" /></div>
          <div class="field"><label>Campaign Slogan (English)</label><input type="text" name="slogan_en" value="${esc(s.slogan_en)}" /></div>

          <div class="field"><label>প্রতীকের নাম (বাংলা)</label><input type="text" name="symbol_name_bn" value="${esc(s.symbol_name_bn)}" /></div>
          <div class="field"><label>Symbol Name (English)</label><input type="text" name="symbol_name_en" value="${esc(s.symbol_name_en)}" /></div>

          <div class="field"><label>প্রথম বাটন লেখা (বাংলা)</label><input type="text" name="cta_primary_bn" value="${esc(s.cta_primary_bn)}" /></div>
          <div class="field"><label>Primary Button (English)</label><input type="text" name="cta_primary_en" value="${esc(s.cta_primary_en)}" /></div>

          <div class="field"><label>দ্বিতীয় বাটন লেখা (বাংলা)</label><input type="text" name="cta_secondary_bn" value="${esc(s.cta_secondary_bn)}" /></div>
          <div class="field"><label>Secondary Button (English)</label><input type="text" name="cta_secondary_en" value="${esc(s.cta_secondary_en)}" /></div>

          <div class="field"><label>ফুটার ভোট ব্যাজ (বাংলা)</label><input type="text" name="footer_vote_badge_bn" value="${esc(s.footer_vote_badge_bn)}" /></div>
          <div class="field"><label>Footer Vote Badge (English)</label><input type="text" name="footer_vote_badge_en" value="${esc(s.footer_vote_badge_en)}" /></div>

          <div class="field">
            <label>নির্বাচনের তারিখ (স্বয়ংক্রিয় কাউন্টডাউন)</label>
            <input type="date" name="election_date" value="${esc(s.election_date)}" />
          </div>
          <div class="field">
            <label>কাউন্টডাউন ব্যাজ দেখাবেন?</label>
            <select name="show_countdown">
              <option value="1" ${s.show_countdown !== '0' ? 'selected' : ''}>হ্যাঁ, দেখাও</option>
              <option value="0" ${s.show_countdown === '0' ? 'selected' : ''}>না, লুকিয়ে রাখো</option>
            </select>
          </div>
        </div>

        <div style="margin-top:10px;text-align:right;">
          <button type="submit" class="btn btn-primary">হিরো সেকশন সংরক্ষণ করুন</button>
        </div>
      </form>
    `;

    const form = document.getElementById('heroForm');
    bindUploader(form, 'hero_photo', '#heroPhotoPreview');
    bindUploader(form, 'symbol_photo', '#symbolPhotoPreview');
    form.addEventListener('submit', async e => {
      e.preventDefault();
      try {
        await saveSettingsFromForm(form);
      } catch (err) {
        toast(err.message, true);
      }
    });
  }

  function renderBioTab() {
    const s = state.settings;
    const editFact = state.facts.find(f => f.id === state.editingFactId);

    tabContainer.innerHTML = `
      <form id="bioForm" class="card">
        <div class="card-head">
          <div>
            <h3>আমার পরিচয় সেকশন</h3>
            <p class="card-desc">পরিচিতির ছবি ও বিস্তারিত জীবনী বাংলা এবং ইংরেজিতে লিখুন। নতুন প্যারাগ্রাফের জন্য মাঝখানে একটি খালি লাইন দিন।</p>
          </div>
          <button type="submit" class="btn btn-primary">সংরক্ষণ করুন</button>
        </div>

        <div class="field" style="margin-bottom:18px;">
          <label>পরিচিতির লম্বা ছবি (৪:৫ অনুপাত)</label>
          <div class="upload-box">
            <img id="bioPhotoPreview" class="upload-preview" src="${esc(s.bio_photo)}" alt="Bio" />
            <div class="upload-meta">
              <input type="text" name="bio_photo" value="${esc(s.bio_photo)}" />
              <div class="upload-actions">
                <label class="btn btn-secondary btn-sm" style="cursor:pointer;">
                  📷 নতুন ছবি আপলোড
                  <input type="file" accept="image/*" data-upload-for="bio_photo" hidden />
                </label>
              </div>
            </div>
          </div>
        </div>

        <div class="grid-2">
          <div class="field"><label>সেকশন শিরোনাম (বাংলা)</label><input type="text" name="bio_title_bn" value="${esc(s.bio_title_bn)}" /></div>
          <div class="field"><label>Section Title (English)</label><input type="text" name="bio_title_en" value="${esc(s.bio_title_en)}" /></div>
        </div>

        <div class="grid-2">
          <div class="field">
            <label>পরিচিতি লেখা (বাংলা)</label>
            <textarea name="bio_text_bn" rows="6">${esc(s.bio_text_bn)}</textarea>
          </div>
          <div class="field">
            <label>Bio Text (English)</label>
            <textarea name="bio_text_en" rows="6">${esc(s.bio_text_en)}</textarea>
          </div>
        </div>
      </form>

      <div class="card">
        <div class="card-head">
          <div>
            <h3>সংক্ষিপ্ত তথ্য কার্ড (শিক্ষা, পেশা, সমাজসেবা, জন্মস্থান)</h3>
            <p class="card-desc">পরিচিতির নিচে যে ছোট ছোট তথ্য কার্ড দেখায়, সেগুলো যোগ/এডিট/মুছুন।</p>
          </div>
        </div>

        <form id="factForm" style="padding:16px;background:#f7f9f7;border-radius:12px;margin-bottom:18px;">
          <div class="grid-2">
            <div class="field"><label>লেবেল (বাংলা) — যেমন: শিক্ষা</label><input type="text" name="label_bn" value="${esc(editFact?.label_bn || '')}" required /></div>
            <div class="field"><label>Label (English) — e.g. Education</label><input type="text" name="label_en" value="${esc(editFact?.label_en || '')}" /></div>
            <div class="field"><label>মান (বাংলা) — যেমন: স্নাতক (বি.এ.)</label><input type="text" name="value_bn" value="${esc(editFact?.value_bn || '')}" required /></div>
            <div class="field"><label>Value (English) — e.g. Graduate (B.A.)</label><input type="text" name="value_en" value="${esc(editFact?.value_en || '')}" /></div>
          </div>
          <div style="display:flex;gap:8px;">
            <button type="submit" class="btn btn-primary btn-sm">${editFact ? 'কার্ড আপডেট করুন' : '+ নতুন তথ্য কার্ড যোগ করুন'}</button>
            ${editFact ? '<button type="button" id="cancelFactEdit" class="btn btn-secondary btn-sm">বাতিল</button>' : ''}
          </div>
        </form>

        <div class="item-list">
          ${state.facts
            .map(
              (f, idx) => `
            <div class="item-row">
              <div class="item-info">
                <p class="item-title">${esc(f.label_bn)}: ${esc(f.value_bn)}</p>
                <p class="item-sub">${esc(f.label_en)}: ${esc(f.value_en)}</p>
              </div>
              <div class="item-btns">
                ${idx > 0 ? `<button class="btn btn-secondary btn-sm" data-move-fact="${f.id}" data-dir="-1">↑</button>` : ''}
                ${idx < state.facts.length - 1 ? `<button class="btn btn-secondary btn-sm" data-move-fact="${f.id}" data-dir="1">↓</button>` : ''}
                <button class="btn btn-secondary btn-sm" data-edit-fact="${f.id}">এডিট</button>
                <button class="btn btn-danger btn-sm" data-del-fact="${f.id}">মুছুন</button>
              </div>
            </div>`
            )
            .join('')}
        </div>
      </div>
    `;

    const bioForm = document.getElementById('bioForm');
    bindUploader(bioForm, 'bio_photo', '#bioPhotoPreview');
    bioForm.addEventListener('submit', async e => {
      e.preventDefault();
      try {
        await saveSettingsFromForm(bioForm);
      } catch (err) {
        toast(err.message, true);
      }
    });

    const factForm = document.getElementById('factForm');
    factForm.addEventListener('submit', async e => {
      e.preventDefault();
      const fd = new FormData(factForm);
      const body = Object.fromEntries(fd.entries());
      try {
        if (state.editingFactId) {
          await api(`/api/admin/facts/${state.editingFactId}`, { method: 'PUT', body: JSON.stringify(body) });
          toast('তথ্য কার্ড আপডেট হয়েছে!');
        } else {
          await api('/api/admin/facts', { method: 'POST', body: JSON.stringify(body) });
          toast('নতুন তথ্য কার্ড যোগ হয়েছে!');
        }
        state.editingFactId = null;
        await loadBootstrap();
      } catch (err) {
        toast(err.message, true);
      }
    });

    document.getElementById('cancelFactEdit')?.addEventListener('click', () => {
      state.editingFactId = null;
      renderBioTab();
    });

    tabContainer.querySelectorAll('[data-edit-fact]').forEach(btn => {
      btn.addEventListener('click', () => {
        state.editingFactId = Number(btn.dataset.editFact);
        renderBioTab();
      });
    });

    tabContainer.querySelectorAll('[data-del-fact]').forEach(btn => {
      btn.addEventListener('click', async () => {
        if (!confirm('এই তথ্য কার্ডটি মুছে ফেলবেন?')) return;
        await api(`/api/admin/facts/${btn.dataset.delFact}`, { method: 'DELETE' });
        toast('তথ্য কার্ড মুছে ফেলা হয়েছে');
        await loadBootstrap();
      });
    });

    tabContainer.querySelectorAll('[data-move-fact]').forEach(btn => {
      btn.addEventListener('click', async () => {
        const id = Number(btn.dataset.moveFact);
        const dir = Number(btn.dataset.dir);
        const ids = state.facts.map(f => f.id);
        const idx = ids.indexOf(id);
        const swap = idx + dir;
        if (swap < 0 || swap >= ids.length) return;
        [ids[idx], ids[swap]] = [ids[swap], ids[idx]];
        await api('/api/admin/facts/reorder', { method: 'POST', body: JSON.stringify({ ids }) });
        await loadBootstrap();
      });
    });
  }

  function renderPromisesTab() {
    const s = state.settings;
    const edit = state.promises.find(p => p.id === state.editingPromiseId);
    let selectedIcon = edit?.icon || 'road';

    tabContainer.innerHTML = `
      <form id="promiseHeaderForm" class="card">
        <div class="card-head">
          <div>
            <h3>প্রতিশ্রুতি সেকশন হেডিং</h3>
          </div>
          <button type="submit" class="btn btn-primary btn-sm">হেডিং সংরক্ষণ করুন</button>
        </div>
        <div class="grid-2">
          <div class="field"><label>সেকশন শিরোনাম (বাংলা)</label><input type="text" name="promises_title_bn" value="${esc(s.promises_title_bn)}" /></div>
          <div class="field"><label>Section Title (English)</label><input type="text" name="promises_title_en" value="${esc(s.promises_title_en)}" /></div>
          <div class="field"><label>উপ-শিরোনাম (বাংলা)</label><input type="text" name="promises_subtitle_bn" value="${esc(s.promises_subtitle_bn)}" /></div>
          <div class="field"><label>Subtitle (English)</label><input type="text" name="promises_subtitle_en" value="${esc(s.promises_subtitle_en)}" /></div>
        </div>
      </form>

      <div class="card">
        <div class="card-head">
          <div>
            <h3>${edit ? 'প্রতিশ্রুতি এডিট করুন' : 'নতুন প্রতিশ্রুতি যোগ করুন'}</h3>
            <p class="card-desc">প্রতিটি প্রতিশ্রুতির জন্য আইকন, শিরোনাম এবং বিবরণ দিন। নম্বর (০১, ০২...) স্বয়ংক্রিয়ভাবে বসবে।</p>
          </div>
        </div>

        <form id="promiseForm">
          <input type="hidden" name="icon" id="promiseIconInput" value="${esc(selectedIcon)}" />
          <div class="field">
            <label>আইকন নির্বাচন করুন</label>
            <div class="icon-picker" id="iconPicker">
              ${state.icons
                .map(
                  ic => `
                <button type="button" class="icon-opt ${ic.key === selectedIcon ? 'selected' : ''}" data-icon="${ic.key}">
                  ${ic.svg}
                  <span>${esc(ic.label_bn)}</span>
                </button>`
                )
                .join('')}
            </div>
          </div>

          <div class="grid-2">
            <div class="field"><label>শিরোনাম (বাংলা)</label><input type="text" name="title_bn" value="${esc(edit?.title_bn || '')}" required /></div>
            <div class="field"><label>Title (English)</label><input type="text" name="title_en" value="${esc(edit?.title_en || '')}" /></div>
            <div class="field"><label>বিবরণ (বাংলা)</label><textarea name="desc_bn" rows="2">${esc(edit?.desc_bn || '')}</textarea></div>
            <div class="field"><label>Description (English)</label><textarea name="desc_en" rows="2">${esc(edit?.desc_en || '')}</textarea></div>
          </div>

          <div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;">
            <label style="display:inline-flex;align-items:center;gap:6px;font-weight:600;">
              <input type="checkbox" name="is_active" ${!edit || edit.is_active ? 'checked' : ''} /> ওয়েবসাইটে দেখাবে
            </label>
            <button type="submit" class="btn btn-primary">${edit ? 'প্রতিশ্রুতি আপডেট করুন' : '+ প্রতিশ্রুতি যোগ করুন'}</button>
            ${edit ? '<button type="button" id="cancelPromiseEdit" class="btn btn-secondary">বাতিল</button>' : ''}
          </div>
        </form>
      </div>

      <div class="card">
        <div class="card-head"><h3>সকল প্রতিশ্রুতি (${state.promises.length})</h3></div>
        <div class="item-list">
          ${state.promises
            .map((p, idx) => {
              const iconObj = state.icons.find(i => i.key === p.icon) || state.icons[0];
              return `
              <div class="item-row">
                <div class="item-icon-box">${iconObj ? iconObj.svg : ''}</div>
                <div class="item-info">
                  <p class="item-title">${idx + 1}. ${esc(p.title_bn)} ${p.is_active ? '<span class="pill pill-green">সক্রিয়</span>' : '<span class="pill pill-gray">লুকানো</span>'}</p>
                  <p class="item-sub">${esc(p.desc_bn)}</p>
                </div>
                <div class="item-btns">
                  ${idx > 0 ? `<button class="btn btn-secondary btn-sm" data-move-p="${p.id}" data-dir="-1">↑</button>` : ''}
                  ${idx < state.promises.length - 1 ? `<button class="btn btn-secondary btn-sm" data-move-p="${p.id}" data-dir="1">↓</button>` : ''}
                  <button class="btn btn-secondary btn-sm" data-edit-p="${p.id}">এডিট</button>
                  <button class="btn btn-danger btn-sm" data-del-p="${p.id}">মুছুন</button>
                </div>
              </div>`;
            })
            .join('')}
        </div>
      </div>
    `;

    document.getElementById('promiseHeaderForm').addEventListener('submit', async e => {
      e.preventDefault();
      await saveSettingsFromForm(e.target);
    });

    document.querySelectorAll('#iconPicker .icon-opt').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('#iconPicker .icon-opt').forEach(b => b.classList.remove('selected'));
        btn.classList.add('selected');
        document.getElementById('promiseIconInput').value = btn.dataset.icon;
      });
    });

    document.getElementById('promiseForm').addEventListener('submit', async e => {
      e.preventDefault();
      const form = e.target;
      const fd = new FormData(form);
      const body = {
        icon: fd.get('icon'),
        title_bn: fd.get('title_bn'),
        title_en: fd.get('title_en'),
        desc_bn: fd.get('desc_bn'),
        desc_en: fd.get('desc_en'),
        is_active: form.querySelector('input[name="is_active"]').checked ? 1 : 0
      };
      try {
        if (state.editingPromiseId) {
          await api(`/api/admin/promises/${state.editingPromiseId}`, { method: 'PUT', body: JSON.stringify(body) });
          toast('প্রতিশ্রুতি আপডেট হয়েছে!');
        } else {
          await api('/api/admin/promises', { method: 'POST', body: JSON.stringify(body) });
          toast('নতুন প্রতিশ্রুতি যোগ হয়েছে!');
        }
        state.editingPromiseId = null;
        await loadBootstrap();
      } catch (err) {
        toast(err.message, true);
      }
    });

    document.getElementById('cancelPromiseEdit')?.addEventListener('click', () => {
      state.editingPromiseId = null;
      renderPromisesTab();
    });

    tabContainer.querySelectorAll('[data-edit-p]').forEach(btn => {
      btn.addEventListener('click', () => {
        state.editingPromiseId = Number(btn.dataset.editP);
        renderPromisesTab();
        window.scrollTo({ top: 180, behavior: 'smooth' });
      });
    });

    tabContainer.querySelectorAll('[data-del-p]').forEach(btn => {
      btn.addEventListener('click', async () => {
        if (!confirm('এই প্রতিশ্রুতিটি মুছে ফেলবেন?')) return;
        await api(`/api/admin/promises/${btn.dataset.delP}`, { method: 'DELETE' });
        toast('প্রতিশ্রুতি মুছে ফেলা হয়েছে');
        await loadBootstrap();
      });
    });

    tabContainer.querySelectorAll('[data-move-p]').forEach(btn => {
      btn.addEventListener('click', async () => {
        const id = Number(btn.dataset.moveP);
        const dir = Number(btn.dataset.dir);
        const ids = state.promises.map(p => p.id);
        const idx = ids.indexOf(id);
        const swap = idx + dir;
        if (swap < 0 || swap >= ids.length) return;
        [ids[idx], ids[swap]] = [ids[swap], ids[idx]];
        await api('/api/admin/promises/reorder', { method: 'POST', body: JSON.stringify({ ids }) });
        await loadBootstrap();
      });
    });
  }

  function renderPostsTab() {
    const s = state.settings;
    const edit = state.posts.find(p => p.id === state.editingPostId);
    const today = new Date().toISOString().slice(0, 10);

    tabContainer.innerHTML = `
      <form id="postsHeaderForm" class="card">
        <div class="card-head">
          <h3>কার্যক্রম ও খবর সেকশন হেডিং</h3>
          <button type="submit" class="btn btn-primary btn-sm">হেডিং সংরক্ষণ করুন</button>
        </div>
        <div class="grid-2">
          <div class="field"><label>সেকশন শিরোনাম (বাংলা)</label><input type="text" name="activities_title_bn" value="${esc(s.activities_title_bn)}" /></div>
          <div class="field"><label>Section Title (English)</label><input type="text" name="activities_title_en" value="${esc(s.activities_title_en)}" /></div>
          <div class="field"><label>উপ-শিরোনাম (বাংলা)</label><input type="text" name="activities_subtitle_bn" value="${esc(s.activities_subtitle_bn)}" /></div>
          <div class="field"><label>Subtitle (English)</label><input type="text" name="activities_subtitle_en" value="${esc(s.activities_subtitle_en)}" /></div>
        </div>
      </form>

      <div class="card">
        <div class="card-head">
          <div>
            <h3>${edit ? 'কার্যক্রম / খবর এডিট করুন' : 'নতুন কার্যক্রম বা খবর প্রকাশ করুন'}</h3>
            <p class="card-desc">কভার ছবি আপলোড করুন এবং বিস্তারিত লিখুন। প্রকাশ করলে হোমপেজ ও /news পাতায় দেখাবে।</p>
          </div>
        </div>

        <form id="postForm">
          <div class="field">
            <label>কভার ছবি (১৬:১০ অনুপাত)</label>
            <div class="upload-box">
              <img id="postImagePreview" class="upload-preview" src="${esc(edit?.image || '/uploads/campaign/evening-outreach.jpg')}" alt="Cover" />
              <div class="upload-meta">
                <input type="text" name="image" value="${esc(edit?.image || '')}" placeholder="/uploads/..." />
                <div class="upload-actions">
                  <label class="btn btn-secondary btn-sm" style="cursor:pointer;">
                    📷 কভার ছবি আপলোড
                    <input type="file" accept="image/*" data-upload-for="image" hidden />
                  </label>
                </div>
              </div>
            </div>
          </div>

          <div class="grid-2">
            <div class="field"><label>শিরোনাম (বাংলা)</label><input type="text" name="title_bn" value="${esc(edit?.title_bn || '')}" required /></div>
            <div class="field"><label>Title (English)</label><input type="text" name="title_en" value="${esc(edit?.title_en || '')}" /></div>
            <div class="field"><label>URL স্লাগ (ইংরেজি, খালি রাখলে অটো তৈরি হবে)</label><input type="text" name="slug" value="${esc(edit?.slug || '')}" placeholder="uthan-boithok-ward-5" /></div>
            <div class="field"><label>প্রকাশের তারিখ</label><input type="date" name="published_at" value="${esc(edit?.published_at || today)}" /></div>
            <div class="field"><label>সংক্ষিপ্ত সারসংক্ষেপ (বাংলা)</label><textarea name="excerpt_bn" rows="2">${esc(edit?.excerpt_bn || '')}</textarea></div>
            <div class="field"><label>Short Excerpt (English)</label><textarea name="excerpt_en" rows="2">${esc(edit?.excerpt_en || '')}</textarea></div>
            <div class="field"><label>বিস্তারিত লেখা (বাংলা)</label><textarea name="body_bn" rows="5">${esc(edit?.body_bn || '')}</textarea></div>
            <div class="field"><label>Full Article Body (English)</label><textarea name="body_en" rows="5">${esc(edit?.body_en || '')}</textarea></div>
          </div>

          <div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;">
            <label style="display:inline-flex;align-items:center;gap:6px;font-weight:600;">
              <input type="checkbox" name="is_published" ${!edit || edit.is_published ? 'checked' : ''} /> প্রকাশিত (Published)
            </label>
            <button type="submit" class="btn btn-primary">${edit ? 'পোস্ট আপডেট করুন' : '+ নতুন পোস্ট প্রকাশ করুন'}</button>
            ${edit ? '<button type="button" id="cancelPostEdit" class="btn btn-secondary">বাতিল</button>' : ''}
          </div>
        </form>
      </div>

      <div class="card">
        <div class="card-head"><h3>সকল কার্যক্রম ও খবর (${state.posts.length})</h3></div>
        <div class="item-list">
          ${state.posts
            .map(
              p => `
            <div class="item-row">
              <img class="item-thumb" src="${esc(p.image || '/uploads/campaign/evening-outreach.jpg')}" alt="" />
              <div class="item-info">
                <p class="item-title">${esc(p.title_bn)} ${p.is_published ? '<span class="pill pill-green">প্রকাশিত</span>' : '<span class="pill pill-gray">খসড়া</span>'}</p>
                <p class="item-sub">${esc(p.published_at)} • /news/${esc(p.slug)}</p>
              </div>
              <div class="item-btns">
                <a class="btn btn-secondary btn-sm" href="/news/${encodeURIComponent(p.slug)}" target="_blank" rel="noopener">দেখুন &nearr;</a>
                <button class="btn btn-secondary btn-sm" data-edit-post="${p.id}">এডিট</button>
                <button class="btn btn-danger btn-sm" data-del-post="${p.id}">মুছুন</button>
              </div>
            </div>`
            )
            .join('')}
        </div>
      </div>
    `;

    document.getElementById('postsHeaderForm').addEventListener('submit', async e => {
      e.preventDefault();
      await saveSettingsFromForm(e.target);
    });

    const postForm = document.getElementById('postForm');
    bindUploader(postForm, 'image', '#postImagePreview');
    postForm.addEventListener('submit', async e => {
      e.preventDefault();
      const fd = new FormData(postForm);
      const body = {
        image: fd.get('image'),
        title_bn: fd.get('title_bn'),
        title_en: fd.get('title_en'),
        slug: fd.get('slug'),
        published_at: fd.get('published_at'),
        excerpt_bn: fd.get('excerpt_bn'),
        excerpt_en: fd.get('excerpt_en'),
        body_bn: fd.get('body_bn'),
        body_en: fd.get('body_en'),
        is_published: postForm.querySelector('input[name="is_published"]').checked ? 1 : 0
      };
      try {
        if (state.editingPostId) {
          await api(`/api/admin/posts/${state.editingPostId}`, { method: 'PUT', body: JSON.stringify(body) });
          toast('পোস্ট আপডেট হয়েছে!');
        } else {
          await api('/api/admin/posts', { method: 'POST', body: JSON.stringify(body) });
          toast('নতুন কার্যক্রম প্রকাশিত হয়েছে!');
        }
        state.editingPostId = null;
        await loadBootstrap();
      } catch (err) {
        toast(err.message, true);
      }
    });

    document.getElementById('cancelPostEdit')?.addEventListener('click', () => {
      state.editingPostId = null;
      renderPostsTab();
    });

    tabContainer.querySelectorAll('[data-edit-post]').forEach(btn => {
      btn.addEventListener('click', () => {
        state.editingPostId = Number(btn.dataset.editPost);
        renderPostsTab();
        window.scrollTo({ top: 180, behavior: 'smooth' });
      });
    });

    tabContainer.querySelectorAll('[data-del-post]').forEach(btn => {
      btn.addEventListener('click', async () => {
        if (!confirm('এই পোস্টটি স্থায়ীভাবে মুছে ফেলবেন?')) return;
        await api(`/api/admin/posts/${btn.dataset.delPost}`, { method: 'DELETE' });
        toast('পোস্ট মুছে ফেলা হয়েছে');
        await loadBootstrap();
      });
    });
  }

  function renderGalleryTab() {
    const s = state.settings;
    const edit = state.gallery.find(g => g.id === state.editingGalleryId);
    const currentType = edit?.type || 'photo';

    tabContainer.innerHTML = `
      <form id="galleryHeaderForm" class="card">
        <div class="card-head">
          <h3>গ্যালারি সেকশন শিরোনাম</h3>
          <button type="submit" class="btn btn-primary btn-sm">শিরোনাম সংরক্ষণ করুন</button>
        </div>
        <div class="grid-2">
          <div class="field"><label>শিরোনাম (বাংলা)</label><input type="text" name="gallery_title_bn" value="${esc(s.gallery_title_bn)}" /></div>
          <div class="field"><label>Title (English)</label><input type="text" name="gallery_title_en" value="${esc(s.gallery_title_en)}" /></div>
        </div>
      </form>

      <div class="card">
        <div class="card-head">
          <div>
            <h3>${edit ? 'গ্যালারি আইটেম এডিট করুন' : 'নতুন ছবি অথবা ইউটিউব ভিডিও যোগ করুন'}</h3>
            <p class="card-desc">যেকোনো ছবি আপলোড করুন অথবা ইউটিউব ভিডিওর লিংক দিন। ফিচার্ড ছবিটি গ্যালারিতে বড় ২×২ আকারে দেখাবে।</p>
          </div>
        </div>

        <form id="galleryForm">
          <div class="grid-2">
            <div class="field">
              <label>আইটেমের ধরন</label>
              <select name="type" id="galleryTypeSelect">
                <option value="photo" ${currentType === 'photo' ? 'selected' : ''}>📷 ছবি (Photo)</option>
                <option value="video" ${currentType === 'video' ? 'selected' : ''}>🎬 ইউটিউব ভিডিও (YouTube Video)</option>
              </select>
            </div>
            <div class="field" id="videoUrlWrap" style="${currentType === 'video' ? '' : 'display:none;'}">
              <label>ইউটিউব ভিডিও লিংক (URL বা ID)</label>
              <input type="text" name="video_url" value="${esc(edit?.video_url || '')}" placeholder="https://www.youtube.com/watch?v=..." />
            </div>
          </div>

          <div class="field" id="galleryPhotoWrap">
            <label>${currentType === 'video' ? 'কাস্টম থাম্বনেইল ছবি (ঐচ্ছিক)' : 'গ্যালারি ছবি আপলোড করুন'}</label>
            <div class="upload-box">
              <img id="galleryImagePreview" class="upload-preview" src="${esc(edit?.image || '/uploads/campaign/evening-outreach.jpg')}" alt="Gallery" />
              <div class="upload-meta">
                <input type="text" name="image" value="${esc(edit?.image || '')}" placeholder="/uploads/..." />
                <div class="upload-actions">
                  <label class="btn btn-secondary btn-sm" style="cursor:pointer;">
                    📷 ছবি নির্বাচন ও আপলোড
                    <input type="file" accept="image/*" data-upload-for="image" hidden />
                  </label>
                </div>
              </div>
            </div>
          </div>

          <div class="grid-2">
            <div class="field"><label>ক্যাপশন (বাংলা)</label><input type="text" name="caption_bn" value="${esc(edit?.caption_bn || '')}" placeholder="যেমন: ফ্রি মেডিকেল ক্যাম্প" /></div>
            <div class="field"><label>Caption (English)</label><input type="text" name="caption_en" value="${esc(edit?.caption_en || '')}" placeholder="e.g. Free medical camp" /></div>
          </div>

          <div style="display:flex;gap:14px;align-items:center;flex-wrap:wrap;">
            <label style="display:inline-flex;align-items:center;gap:6px;font-weight:600;">
              <input type="checkbox" name="is_featured" ${edit?.is_featured ? 'checked' : ''} /> বড় ফিচার্ড ছবি (২×২)
            </label>
            <label style="display:inline-flex;align-items:center;gap:6px;font-weight:600;">
              <input type="checkbox" name="is_active" ${!edit || edit.is_active ? 'checked' : ''} /> ওয়েবসাইটে দেখাবে
            </label>
            <button type="submit" class="btn btn-primary">${edit ? 'আপডেট করুন' : '+ গ্যালারিতে যোগ করুন'}</button>
            ${edit ? '<button type="button" id="cancelGalleryEdit" class="btn btn-secondary">বাতিল</button>' : ''}
          </div>
        </form>
      </div>

      <div class="card">
        <div class="card-head"><h3>গ্যালারি আইটেমসমূহ (${state.gallery.length})</h3></div>
        <div class="admin-gallery-grid">
          ${state.gallery
            .map((g, idx) => {
              const ytId = extractYtId(g.video_url);
              const thumb = g.image || (ytId ? `https://i.ytimg.com/vi/${ytId}/hqdefault.jpg` : '/uploads/campaign/evening-outreach.jpg');
              return `
              <div class="ag-card">
                <div class="ag-media">
                  <img src="${esc(thumb)}" alt="" />
                  <span class="ag-tag">${g.type === 'video' ? '🎬 ভিডিও' : g.is_featured ? '⭐ ফিচার্ড' : '📷 ছবি'}</span>
                </div>
                <div class="ag-body">
                  <div style="font-weight:700;font-size:0.94rem;">${esc(g.caption_bn || '(ক্যাপশন নেই)')}</div>
                  <div style="font-size:0.8rem;color:var(--a-muted);">${esc(g.caption_en || '')}</div>
                  <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:auto;padding-top:6px;">
                    ${idx > 0 ? `<button class="btn btn-secondary btn-sm" data-move-g="${g.id}" data-dir="-1">←</button>` : ''}
                    ${idx < state.gallery.length - 1 ? `<button class="btn btn-secondary btn-sm" data-move-g="${g.id}" data-dir="1">→</button>` : ''}
                    <button class="btn btn-secondary btn-sm" data-edit-g="${g.id}">এডিট</button>
                    <button class="btn btn-danger btn-sm" data-del-g="${g.id}">মুছুন</button>
                  </div>
                </div>
              </div>`;
            })
            .join('')}
        </div>
      </div>
    `;

    document.getElementById('galleryHeaderForm').addEventListener('submit', async e => {
      e.preventDefault();
      await saveSettingsFromForm(e.target);
    });

    const gForm = document.getElementById('galleryForm');
    bindUploader(gForm, 'image', '#galleryImagePreview');

    const typeSel = document.getElementById('galleryTypeSelect');
    const videoWrap = document.getElementById('videoUrlWrap');
    typeSel.addEventListener('change', () => {
      videoWrap.style.display = typeSel.value === 'video' ? '' : 'none';
    });

    gForm.addEventListener('submit', async e => {
      e.preventDefault();
      const fd = new FormData(gForm);
      const body = {
        type: fd.get('type'),
        image: fd.get('image'),
        video_url: fd.get('video_url'),
        caption_bn: fd.get('caption_bn'),
        caption_en: fd.get('caption_en'),
        is_featured: gForm.querySelector('input[name="is_featured"]').checked ? 1 : 0,
        is_active: gForm.querySelector('input[name="is_active"]').checked ? 1 : 0
      };
      try {
        if (state.editingGalleryId) {
          await api(`/api/admin/gallery/${state.editingGalleryId}`, { method: 'PUT', body: JSON.stringify(body) });
          toast('গ্যালারি আইটেম আপডেট হয়েছে!');
        } else {
          await api('/api/admin/gallery', { method: 'POST', body: JSON.stringify(body) });
          toast('গ্যালারিতে নতুন আইটেম যোগ হয়েছে!');
        }
        state.editingGalleryId = null;
        await loadBootstrap();
      } catch (err) {
        toast(err.message, true);
      }
    });

    document.getElementById('cancelGalleryEdit')?.addEventListener('click', () => {
      state.editingGalleryId = null;
      renderGalleryTab();
    });

    tabContainer.querySelectorAll('[data-edit-g]').forEach(btn => {
      btn.addEventListener('click', () => {
        state.editingGalleryId = Number(btn.dataset.editG);
        renderGalleryTab();
        window.scrollTo({ top: 140, behavior: 'smooth' });
      });
    });

    tabContainer.querySelectorAll('[data-del-g]').forEach(btn => {
      btn.addEventListener('click', async () => {
        if (!confirm('গ্যালারি থেকে এটি মুছে ফেলবেন?')) return;
        await api(`/api/admin/gallery/${btn.dataset.delG}`, { method: 'DELETE' });
        toast('মুছে ফেলা হয়েছে');
        await loadBootstrap();
      });
    });

    tabContainer.querySelectorAll('[data-move-g]').forEach(btn => {
      btn.addEventListener('click', async () => {
        const id = Number(btn.dataset.moveG);
        const dir = Number(btn.dataset.dir);
        const ids = state.gallery.map(g => g.id);
        const idx = ids.indexOf(id);
        const swap = idx + dir;
        if (swap < 0 || swap >= ids.length) return;
        [ids[idx], ids[swap]] = [ids[swap], ids[idx]];
        await api('/api/admin/gallery/reorder', { method: 'POST', body: JSON.stringify({ ids }) });
        await loadBootstrap();
      });
    });
  }

  function renderContactTab() {
    const s = state.settings;
    tabContainer.innerHTML = `
      <form id="contactForm" class="card">
        <div class="card-head">
          <div>
            <h3>যোগাযোগ, সোশ্যাল লিংক ও ফুটার তথ্য</h3>
            <p class="card-desc">কল বাটন, হোয়াটসঅ্যাপ, ফেসবুক, নির্বাচনী কার্যালয় এবং ফুটারের কপিরাইট এখান থেকে পরিবর্তন করুন।</p>
          </div>
          <button type="submit" class="btn btn-primary">সংরক্ষণ করুন</button>
        </div>

        <div class="grid-2">
          <div class="field"><label>সেকশন শিরোনাম (বাংলা)</label><input type="text" name="contact_title_bn" value="${esc(s.contact_title_bn)}" /></div>
          <div class="field"><label>Section Title (English)</label><input type="text" name="contact_title_en" value="${esc(s.contact_title_en)}" /></div>
          <div class="field"><label>পরিচিতি বার্তা (বাংলা)</label><textarea name="contact_intro_bn" rows="2">${esc(s.contact_intro_bn)}</textarea></div>
          <div class="field"><label>Contact Intro (English)</label><textarea name="contact_intro_en" rows="2">${esc(s.contact_intro_en)}</textarea></div>
          <div class="field"><label>ফর্ম শিরোনাম (বাংলা)</label><input type="text" name="contact_form_title_bn" value="${esc(s.contact_form_title_bn)}" /></div>
          <div class="field"><label>Form Heading (English)</label><input type="text" name="contact_form_title_en" value="${esc(s.contact_form_title_en)}" /></div>

          <div class="field"><label>ফোন নম্বর (কল লিংকের জন্য ইংরেজি অঙ্কে)</label><input type="text" name="phone_raw" value="${esc(s.phone_raw)}" placeholder="01700000000" /></div>
          <div class="field"><label>হোয়াটসঅ্যাপ নম্বর (৮৮০ সহ ইংরেজি অঙ্কে)</label><input type="text" name="whatsapp_raw" value="${esc(s.whatsapp_raw)}" placeholder="8801700000000" /></div>

          <div class="field"><label>ফোন দেখানোর টেক্সট (বাংলা)</label><input type="text" name="phone_display_bn" value="${esc(s.phone_display_bn)}" /></div>
          <div class="field"><label>Phone Display (English)</label><input type="text" name="phone_display_en" value="${esc(s.phone_display_en)}" /></div>

          <div class="field"><label>হোয়াটসঅ্যাপ দেখানোর টেক্সট (বাংলা)</label><input type="text" name="whatsapp_display_bn" value="${esc(s.whatsapp_display_bn)}" /></div>
          <div class="field"><label>WhatsApp Display (English)</label><input type="text" name="whatsapp_display_en" value="${esc(s.whatsapp_display_en)}" /></div>

          <div class="field"><label>ফেসবুক পেজ লিংক</label><input type="url" name="facebook_url" value="${esc(s.facebook_url)}" /></div>
          <div class="field"><label>ফেসবুক দেখানোর নাম</label><input type="text" name="facebook_label" value="${esc(s.facebook_label)}" /></div>

          <div class="field"><label>নির্বাচনী কার্যালয় ঠিকানা (বাংলা)</label><input type="text" name="office_address_bn" value="${esc(s.office_address_bn)}" /></div>
          <div class="field"><label>Campaign Office Address (English)</label><input type="text" name="office_address_en" value="${esc(s.office_address_en)}" /></div>

          <div class="field"><label>ফুটার কপিরাইট (বাংলা)</label><input type="text" name="copyright_bn" value="${esc(s.copyright_bn)}" /></div>
          <div class="field"><label>Footer Copyright (English)</label><input type="text" name="copyright_en" value="${esc(s.copyright_en)}" /></div>
        </div>
      </form>
    `;

    document.getElementById('contactForm').addEventListener('submit', async e => {
      e.preventDefault();
      await saveSettingsFromForm(e.target);
    });
  }

  function renderMessagesTab() {
    const filtered = state.msgFilter === 'unread' ? state.messages.filter(m => !m.is_read) : state.messages;

    tabContainer.innerHTML = `
      <div class="card">
        <div class="card-head">
          <div>
            <h3>জনগণের মতামত ও বার্তা (${state.messages.length})</h3>
            <p class="card-desc">ওয়েবসাইটের যোগাযোগ ফর্ম থেকে পাঠানো প্রতিটি বার্তা এখানে জমা হয়।</p>
          </div>
          <div style="display:flex;gap:8px;">
            <button class="btn btn-sm ${state.msgFilter === 'all' ? 'btn-primary' : 'btn-secondary'}" id="filterAll">সব (${state.messages.length})</button>
            <button class="btn btn-sm ${state.msgFilter === 'unread' ? 'btn-primary' : 'btn-secondary'}" id="filterUnread">অপঠিত (${state.unreadCount})</button>
          </div>
        </div>

        ${
          filtered.length === 0
            ? '<p style="color:var(--a-muted);text-align:center;padding:24px 0;">কোনো বার্তা পাওয়া যায়নি।</p>'
            : `<div class="item-list">
              ${filtered
                .map(m => {
                  const cleanPhone = String(m.phone || '').replace(/[^\d]/g, '');
                  const waPhone = cleanPhone.startsWith('0') ? '88' + cleanPhone : cleanPhone;
                  return `
                  <div class="item-row ${m.is_read ? '' : 'unread'}" style="align-items:flex-start;">
                    <div class="item-info">
                      <p class="item-title">
                        ${esc(m.name)}
                        ${m.is_read ? '<span class="pill pill-gray">পঠিত</span>' : '<span class="pill pill-gold">নতুন</span>'}
                      </p>
                      <p class="item-sub" style="margin-bottom:8px;">📞 ${esc(m.phone)} • 🕒 ${esc(m.created_at)}</p>
                      <p style="margin:0;white-space:pre-wrap;color:var(--a-text);">${esc(m.message)}</p>
                    </div>
                    <div class="item-btns">
                      ${cleanPhone ? `<a class="btn btn-secondary btn-sm" href="tel:${esc(cleanPhone)}">কল</a>` : ''}
                      ${waPhone ? `<a class="btn btn-secondary btn-sm" href="https://wa.me/${esc(waPhone)}" target="_blank" rel="noopener">WhatsApp</a>` : ''}
                      <button class="btn btn-secondary btn-sm" data-toggle-read="${m.id}" data-next="${m.is_read ? 0 : 1}">
                        ${m.is_read ? 'অপঠিত করুন' : 'পঠিত করুন'}
                      </button>
                      <button class="btn btn-danger btn-sm" data-del-msg="${m.id}">মুছুন</button>
                    </div>
                  </div>`;
                })
                .join('')}
            </div>`
        }
      </div>
    `;

    document.getElementById('filterAll').addEventListener('click', () => {
      state.msgFilter = 'all';
      renderMessagesTab();
    });
    document.getElementById('filterUnread').addEventListener('click', () => {
      state.msgFilter = 'unread';
      renderMessagesTab();
    });

    tabContainer.querySelectorAll('[data-toggle-read]').forEach(btn => {
      btn.addEventListener('click', async () => {
        await api(`/api/admin/messages/${btn.dataset.toggleRead}`, {
          method: 'PATCH',
          body: JSON.stringify({ is_read: Number(btn.dataset.next) })
        });
        await loadBootstrap();
      });
    });

    tabContainer.querySelectorAll('[data-del-msg]').forEach(btn => {
      btn.addEventListener('click', async () => {
        if (!confirm('এই বার্তাটি মুছে ফেলবেন?')) return;
        await api(`/api/admin/messages/${btn.dataset.delMsg}`, { method: 'DELETE' });
        toast('বার্তা মুছে ফেলা হয়েছে');
        await loadBootstrap();
      });
    });
  }

  function renderThemeTab() {
    const s = state.settings;
    tabContainer.innerHTML = `
      <form id="themeForm" class="card">
        <div class="card-head">
          <div>
            <h3>থিমের রঙ ও সেকশন দৃশ্যমানতা</h3>
            <p class="card-desc">এক ক্লিকে কালার থিম বদলান অথবা নিজের পছন্দমতো রঙ বেছে নিন।</p>
          </div>
          <button type="submit" class="btn btn-primary">থিম সংরক্ষণ করুন</button>
        </div>

        <label style="display:block;font-weight:700;margin-bottom:8px;">দ্রুত কালার প্রিসেট</label>
        <div class="preset-row">
          ${THEME_PRESETS.map(
            (p, idx) => `
            <button type="button" class="preset-btn" data-preset="${idx}">
              <span class="preset-dot" style="background:${p.primary};"></span>
              <span class="preset-dot" style="background:${p.accent};"></span>
              ${esc(p.name)}
            </button>`
          ).join('')}
        </div>

        <div class="grid-3" style="margin-bottom:22px;">
          <div class="field">
            <label>প্রাইমারি রঙ (Primary)</label>
            <div class="color-field">
              <input type="color" name="color_primary" value="${esc(s.color_primary || '#0b6e4f')}" />
              <span>${esc(s.color_primary || '#0b6e4f')}</span>
            </div>
          </div>
          <div class="field">
            <label>গাঢ় প্রাইমারি (Hero/Footer)</label>
            <div class="color-field">
              <input type="color" name="color_primary_dark" value="${esc(s.color_primary_dark || '#09563e')}" />
              <span>${esc(s.color_primary_dark || '#09563e')}</span>
            </div>
          </div>
          <div class="field">
            <label>সফট সেকশন ব্যাকগ্রাউন্ড</label>
            <div class="color-field">
              <input type="color" name="color_primary_soft" value="${esc(s.color_primary_soft || '#d5e1d8')}" />
              <span>${esc(s.color_primary_soft || '#d5e1d8')}</span>
            </div>
          </div>
          <div class="field">
            <label>অ্যাকসেন্ট রঙ (বাটন ও হাইলাইট)</label>
            <div class="color-field">
              <input type="color" name="color_accent" value="${esc(s.color_accent || '#f2a516')}" />
              <span>${esc(s.color_accent || '#f2a516')}</span>
            </div>
          </div>
          <div class="field">
            <label>পেজ ব্যাকগ্রাউন্ড</label>
            <div class="color-field">
              <input type="color" name="color_bg" value="${esc(s.color_bg || '#f6f4ee')}" />
              <span>${esc(s.color_bg || '#f6f4ee')}</span>
            </div>
          </div>
        </div>

        <h4 style="margin:0 0 12px;">কোন কোন সেকশন ওয়েবসাইটে দেখাবে?</h4>
        <div class="grid-2" style="margin-bottom:22px;">
          ${[
            ['show_bio', 'আমার পরিচয় সেকশন'],
            ['show_promises', 'আমার প্রতিশ্রুতি সেকশন'],
            ['show_activities', 'কার্যক্রম ও খবর সেকশন'],
            ['show_gallery', 'ছবি ও ভিডিও গ্যালারি'],
            ['show_contact', 'যোগাযোগ ও মতামত ফর্ম'],
            ['show_lang_switch', 'বাংলা / English ভাষা পরিবর্তন বাটন']
          ]
            .map(
              ([key, label]) => `
            <label class="toggle-row">
              <span>${label}</span>
              <input type="checkbox" data-toggle-key="${key}" ${s[key] !== '0' ? 'checked' : ''} />
            </label>`
            )
            .join('')}
        </div>

        <div class="grid-2">
          <div class="field"><label>SEO মেটা বিবরণ (বাংলা)</label><textarea name="site_meta_desc_bn" rows="2">${esc(s.site_meta_desc_bn)}</textarea></div>
          <div class="field"><label>SEO Meta Description (English)</label><textarea name="site_meta_desc_en" rows="2">${esc(s.site_meta_desc_en)}</textarea></div>
        </div>
      </form>
    `;

    const form = document.getElementById('themeForm');
    form.querySelectorAll('input[type="color"]').forEach(inp => {
      inp.addEventListener('input', () => {
        inp.nextElementSibling.textContent = inp.value;
      });
    });

    form.querySelectorAll('[data-preset]').forEach(btn => {
      btn.addEventListener('click', () => {
        const p = THEME_PRESETS[Number(btn.dataset.preset)];
        const pairs = [
          ['color_primary', p.primary],
          ['color_primary_dark', p.dark],
          ['color_primary_soft', p.soft],
          ['color_accent', p.accent],
          ['color_bg', p.bg]
        ];
        pairs.forEach(([k, v]) => {
          const inp = form.querySelector(`input[name="${k}"]`);
          if (inp) {
            inp.value = v;
            inp.nextElementSibling.textContent = v;
          }
        });
      });
    });

    form.addEventListener('submit', async e => {
      e.preventDefault();
      const extra = {};
      form.querySelectorAll('[data-toggle-key]').forEach(cb => {
        extra[cb.dataset.toggleKey] = cb.checked ? '1' : '0';
      });
      await saveSettingsFromForm(form, extra);
    });
  }

  function renderAccountTab() {
    tabContainer.innerHTML = `
      <form id="accountForm" class="card">
        <div class="card-head">
          <div>
            <h3>অ্যাডমিন লগইন তথ্য ও পাসওয়ার্ড পরিবর্তন</h3>
            <p class="card-desc">নিরাপত্তার জন্য ডিফল্ট পাসওয়ার্ড (admin123) পরিবর্তন করে নিন।</p>
          </div>
          <button type="submit" class="btn btn-primary">আপডেট করুন</button>
        </div>

        <div class="grid-2">
          <div class="field"><label>ইউজারনেম</label><input type="text" name="username" value="${esc(state.admin?.username || 'admin')}" required /></div>
          <div class="field"><label>ইমেইল</label><input type="email" name="email" value="${esc(state.admin?.email || '')}" /></div>
          <div class="field"><label>বর্তমান পাসওয়ার্ড (পাসওয়ার্ড বদলাতে চাইলে)</label><input type="password" name="current_password" /></div>
          <div class="field"><label>নতুন পাসওয়ার্ড (কমপক্ষে ৬ অক্ষর)</label><input type="password" name="new_password" minlength="6" /></div>
        </div>
      </form>

      <div class="card">
        <div class="card-head">
          <div>
            <h3>ডেটা ব্যাকআপ ও রিসেট</h3>
            <p class="card-desc">আপনার সকল কনটেন্ট JSON হিসেবে ডাউনলোড করতে পারেন অথবা ডেমো ডেটায় ফিরিয়ে নিতে পারেন।</p>
          </div>
        </div>
        <div style="display:flex;gap:12px;flex-wrap:wrap;">
          <a class="btn btn-secondary" href="/api/admin/export" download>⬇ সম্পূর্ণ ব্যাকআপ ডাউনলোড (JSON)</a>
          <button type="button" id="resetDemoBtn" class="btn btn-danger">↺ ডেমো কনটেন্ট রিসেট করুন</button>
        </div>
      </div>
    `;

    document.getElementById('accountForm').addEventListener('submit', async e => {
      e.preventDefault();
      const fd = new FormData(e.target);
      try {
        await api('/api/admin/account', {
          method: 'PUT',
          body: JSON.stringify(Object.fromEntries(fd.entries()))
        });
        toast('অ্যাডমিন অ্যাকাউন্ট আপডেট হয়েছে!');
        await loadBootstrap();
      } catch (err) {
        toast(err.message, true);
      }
    });

    document.getElementById('resetDemoBtn').addEventListener('click', async () => {
      if (!confirm('সকল কনটেন্ট প্রাথমিক ডেমো ডেটায় ফিরে যাবে। নিশ্চিত?')) return;
      await api('/api/admin/reset-demo', { method: 'POST' });
      toast('ডেমো কনটেন্ট রিসেট হয়েছে!');
      await loadBootstrap();
    });
  }

  // ==================== Event Bindings & Boot ====================
  loginForm.addEventListener('submit', async e => {
    e.preventDefault();
    loginError.classList.add('hidden');
    const fd = new FormData(loginForm);
    try {
      await api('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({
          username: fd.get('username'),
          password: fd.get('password')
        })
      });
      showAdmin();
      await loadBootstrap();
    } catch (err) {
      loginError.textContent = err.message;
      loginError.classList.remove('hidden');
    }
  });

  document.getElementById('logoutBtn').addEventListener('click', async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    showLogin();
  });

  document.getElementById('menuToggle').addEventListener('click', () => {
    sidebar.classList.toggle('open');
  });

  document.querySelectorAll('#sidebarNav .sb-btn').forEach(btn => {
    btn.addEventListener('click', () => switchTab(btn.dataset.tab));
  });

  // Boot check
  (async function init() {
    try {
      const me = await fetch('/api/auth/me').then(r => r.json());
      if (me.authenticated) {
        showAdmin();
        await loadBootstrap();
      } else {
        showLogin();
      }
    } catch {
      showLogin();
    }
  })();
})();
