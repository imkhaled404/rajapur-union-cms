(function () {
  // 1. Scroll Reveal
  const reveals = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window && reveals.length) {
    const io = new IntersectionObserver(
      entries => {
        for (const e of entries) {
          if (e.isIntersecting) {
            e.target.classList.add('in');
            io.unobserve(e.target);
          }
        }
      },
      { threshold: 0.12 }
    );
    reveals.forEach(el => io.observe(el));
  } else {
    reveals.forEach(el => el.classList.add('in'));
  }

  // 2. Close mobile nav on link click
  const mobileNav = document.querySelector('.nav-mobile');
  if (mobileNav) {
    mobileNav.querySelectorAll('a').forEach(link => {
      link.addEventListener('click', () => {
        mobileNav.removeAttribute('open');
      });
    });
  }

  // 3. Native Lightbox for Gallery Photos
  const dialog = document.getElementById('galleryLightbox');
  const photoItems = Array.from(document.querySelectorAll('.g-item[data-photo]'));
  if (dialog && photoItems.length) {
    const lbImg = dialog.querySelector('.lb-img');
    const lbCap = dialog.querySelector('.lb-caption');
    let currentIndex = 0;

    function showAt(idx) {
      currentIndex = (idx + photoItems.length) % photoItems.length;
      const el = photoItems[currentIndex];
      lbImg.src = el.dataset.photo;
      lbImg.alt = el.dataset.caption || '';
      lbCap.textContent = el.dataset.caption || '';
    }

    photoItems.forEach((item, idx) => {
      item.addEventListener('click', () => {
        showAt(idx);
        dialog.showModal();
      });
      item.addEventListener('keydown', e => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          showAt(idx);
          dialog.showModal();
        }
      });
    });

    dialog.querySelector('.lb-close')?.addEventListener('click', () => dialog.close());
    dialog.querySelector('.lb-prev')?.addEventListener('click', () => showAt(currentIndex - 1));
    dialog.querySelector('.lb-next')?.addEventListener('click', () => showAt(currentIndex + 1));

    dialog.addEventListener('click', e => {
      if (e.target === dialog) dialog.close();
    });

    document.addEventListener('keydown', e => {
      if (!dialog.open) return;
      if (e.key === 'ArrowLeft') showAt(currentIndex - 1);
      if (e.key === 'ArrowRight') showAt(currentIndex + 1);
    });
  }

  // 4. Lazy-load YouTube embeds on click
  document.querySelectorAll('.g-item[data-yt]').forEach(tile => {
    tile.addEventListener('click', () => {
      const id = tile.dataset.yt;
      if (!id || tile.querySelector('iframe')) return;
      const iframe = document.createElement('iframe');
      iframe.src = `https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}?autoplay=1&rel=0`;
      iframe.title = tile.dataset.caption || 'Video';
      iframe.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture';
      iframe.allowFullscreen = true;
      tile.innerHTML = '';
      tile.appendChild(iframe);
    });
  });

  // 5. Public Contact Form submission
  const form = document.getElementById('citizenMessageForm');
  if (form) {
    const feedback = document.getElementById('formFeedback');
    const btn = form.querySelector('button[type="submit"]');
    const origText = btn ? btn.innerHTML : '';

    form.addEventListener('submit', async e => {
      e.preventDefault();
      if (feedback) {
        feedback.className = 'form-feedback';
        feedback.textContent = '';
      }
      const fd = new FormData(form);
      const payload = {
        name: String(fd.get('name') || '').trim(),
        phone: String(fd.get('phone') || '').trim(),
        message: String(fd.get('message') || '').trim(),
        lang: String(fd.get('lang') || 'bn')
      };

      if (btn) {
        btn.disabled = true;
        btn.textContent = payload.lang === 'en' ? 'Sending...' : 'পাঠানো হচ্ছে...';
      }

      try {
        const res = await fetch('/api/messages', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Error');
        if (feedback) {
          feedback.className = 'form-feedback ok';
          feedback.textContent =
            payload.lang === 'en'
              ? 'Thank you! Your message has been received.'
              : 'ধন্যবাদ! আপনার বার্তা সফলভাবে পাঠানো হয়েছে।';
        }
        form.reset();
      } catch (err) {
        if (feedback) {
          feedback.className = 'form-feedback err';
          feedback.textContent = err.message || (payload.lang === 'en' ? 'Could not send message.' : 'বার্তা পাঠানো যায়নি।');
        }
      } finally {
        if (btn) {
          btn.disabled = false;
          btn.innerHTML = origText;
        }
      }
    });
  }
})();
