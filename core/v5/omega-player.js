(function (window, document) {
  'use strict';

  /* =========================================================
     OMEGA PLAYER CORE CONFIG
  ========================================================== */

  const OMEGA_VERSION = '2.2.0';

  // Default configuration
  const DEFAULTS = {
    vastTag: 'https://pubads.g.doubleclick.net/gampad/ads?iu=/21849154601,22686359861/Ad.Plus-InPage-Video&description_url=hspnn.com&env=vp&impl=s&correlator=&tfcd=0&npa=0&ad_type=video&plcmt=1&gdfp_req=1&vpa=1&vpmute=1&output=vast&sz=400x300%7C640x480%7C1x1&unviewed_position_start=1',
    autoplay: true,
    muted: true,
    sticky: true
  };

  // External dependencies (CDN)
  const DEPENDENCIES = {
    videojs: 'https://vjs.zencdn.net/7.21.4/video.min.js',
    videojsCSS: 'https://vjs.zencdn.net/7.21.4/video-js.css',
    contribAds: 'https://cdn.jsdelivr.net/npm/videojs-contrib-ads@6.9.0/dist/videojs.ads.min.js',
    imaSDK: 'https://imasdk.googleapis.com/js/sdkloader/ima3.js',
    imaPlugin: 'https://cdn.jsdelivr.net/npm/videojs-ima@1.8.0/dist/videojs.ima.min.js',
    imaCSS: 'https://cdn.jsdelivr.net/npm/videojs-ima@1.8.0/dist/videojs.ima.css'
  };

  // Track loaded assets
  const loaded = new Set();

  /* =========================================================
     LOAD EXTERNAL SCRIPT
     Prevent duplicate load
  ========================================================== */
  function loadScript(src) {
    return new Promise((resolve, reject) => {
      if (loaded.has(src)) return resolve();

      const s = document.createElement('script');
      s.src = src;
      s.async = true;

      s.onload = () => {
        loaded.add(src);
        resolve();
      };

      s.onerror = reject;

      document.head.appendChild(s);
    });
  }

  /* =========================================================
     LOAD EXTERNAL CSS
  ========================================================== */
  function loadCSS(href) {
    if (loaded.has(href)) return;

    const l = document.createElement('link');
    l.rel = 'stylesheet';
    l.href = href;

    document.head.appendChild(l);
    loaded.add(href);
  }

  /* =========================================================
     ENSURE ALL DEPENDENCIES READY
  ========================================================== */
  async function ensureDeps() {
    loadCSS(DEPENDENCIES.videojsCSS);
    loadCSS(DEPENDENCIES.imaCSS);

    await loadScript(DEPENDENCIES.videojs);
    await loadScript(DEPENDENCIES.contribAds);
    await loadScript(DEPENDENCIES.imaSDK);
    await loadScript(DEPENDENCIES.imaPlugin);
  }

  /* =========================================================
     INJECT STICKY CSS (Once)
  ========================================================== */
  function injectStickyCSS() {
    if (document.getElementById('omega-sticky-style')) return;

    const style = document.createElement('style');
    style.id = 'omega-sticky-style';

    style.innerHTML = `
    .omega-sticky {
      position: fixed !important;
      bottom: 145px;
      right: 16px;
      z-index: 9999;
      width: 360px;
      height: 202px;
      background: #000;
      border-radius: 10px;
      overflow: invisible;
      box-shadow: 0 8px 24px rgba(0,0,0,.3);

      transform: translateY(30px) scale(.85);
      opacity: 0;

      transition:
        transform .35s cubic-bezier(.4,0,.2,1),
        opacity .25s ease;

      will-change: transform, opacity;
    }

    .omega-sticky-active {
      transform: translateY(0) scale(1);
      opacity: 1;
    }

    @media (max-width:768px) {
      .omega-sticky {
        width: 50vw !important;
        height: calc(50vw * 9 / 16) !important;
        right: 10px;
        bottom: 123px;
      }
    }

    .omega-close {
      position: absolute;
      top: -28px;   /* 🔥 keluar dari box */
      left: 0;      /* kiri atas */
      z-index: 10000;
      background: rgba(0,0,0,.85);
      color: #fff;
      font-size: 10px;
      padding: 6px 10px;
      cursor: pointer;
      border-radius: 6px;
      box-shadow: 0 4px 10px rgba(0,0,0,.25);
    }
  `;

    document.head.appendChild(style);
  }

  /* =========================================================
     CREATE VIDEO ELEMENT (MP4 Only)
  ========================================================== */
  function createVideo(id, source, poster) {
    const v = document.createElement('video');

    v.id = id;
    v.className = 'video-js vjs-big-play-centered';
    v.setAttribute('playsinline', true);
    v.setAttribute('preload', 'auto');
    v.setAttribute('controls', true);

    if (poster) v.poster = poster;

    const s = document.createElement('source');
    s.src = source;
    s.type = 'video/mp4';

    v.appendChild(s);

    return v;
  }

  /* =========================================================
     ENABLE STICKY BEHAVIOR
     - Floating when scroll past video
     - Close button disables sticky permanently
  ========================================================== */
  function enableSticky(container) {
    injectStickyCSS();

    let isSticky = false;
    let isClosed = false;

    // Sentinel marker
    const sentinel = document.createElement('div');
    sentinel.style.height = '1px';
    container.parentNode.insertBefore(sentinel, container);

    const observer = new IntersectionObserver(
      (entries) => {
        if (isClosed) return;

        const entry = entries[0];

        // 🔽 Scroll down → activate sticky
        if (!entry.isIntersecting && !isSticky) {
          container.classList.add('omega-sticky');

          // wait 1 frame → smooth animation
          requestAnimationFrame(() => {
            container.classList.add('omega-sticky-active');
          });

          addClose();
          isSticky = true;
        }

        // 🔼 Scroll up → restore
        if (entry.isIntersecting && isSticky) {
          container.classList.remove('omega-sticky-active');

          // wait animation end before removing base class
          setTimeout(() => {
            container.classList.remove('omega-sticky');
          }, 300);

          removeClose();
          isSticky = false;
        }
      },
      {
        threshold: 0,
        rootMargin: '0px'
      }
    );

    observer.observe(sentinel);

    function addClose() {
      if (container.querySelector('.omega-close')) return;

      const btn = document.createElement('div');
      btn.className = 'omega-close';
      btn.innerHTML = '✕';

      btn.onclick = function () {
        container.classList.remove('omega-sticky-active');

        setTimeout(() => {
          container.classList.remove('omega-sticky');
        }, 300);

        btn.remove();
        observer.disconnect();
        sentinel.remove();
        isSticky = false;
        isClosed = true;
      };

      container.appendChild(btn);
    }

    function removeClose() {
      const btn = container.querySelector('.omega-close');
      if (btn) btn.remove();
    }
  }

  /* =========================================================
     INIT PLAYER CORE
  ========================================================== */
  function initPlayer(opts) {
    const options = { ...DEFAULTS, ...opts };

    if (!options.container || !options.source) {
      console.error('OmegaPlayer: container & source required.');
      return;
    }

    const container = typeof options.container === 'string' ? document.getElementById(options.container) : options.container;

    if (!container) {
      console.error('OmegaPlayer: container not found.');
      return;
    }

    // Generate unique ID
    const id = 'omega-' + Math.random().toString(36).slice(2, 9);

    const video = createVideo(id, options.source, options.poster);

    container.innerHTML = '';
    container.appendChild(video);

    // Init Video.js
    const player = window.videojs(id, {
      fluid: true,
      responsive: true,
      autoplay: options.autoplay,
      muted: options.muted,
      controls: true,
      preload: 'auto'
    });

    // Init IMA Ads
    if (options.vastTag) {
      player.ima({
        adTagUrl: options.vastTag
      });
    }

    // Autoplay handling
    player.ready(function () {
      if (options.autoplay) {
        player.muted(options.muted);
        player.play().catch(() => {});
      }
    });

    // Error handler
    player.on('error', function () {
      console.warn('OmegaPlayer Error:', player.error());
    });

    // Sticky feature
    if (options.sticky) {
      enableSticky(container);
    }

    // Pause when tab hidden
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) player.pause();
    });

    return player;
  }

  /* =========================================================
     GLOBAL EXPORT
  ========================================================== */
  window.OmegaPlayer = {
    version: OMEGA_VERSION,
    init: async function (options) {
      await ensureDeps();
      return initPlayer(options);
    }
  };
})(window, document);
