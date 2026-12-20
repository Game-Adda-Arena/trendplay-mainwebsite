/**
 * Google AdSense H5 Games Ads (Ad Placement API) rewarded-ad wrapper.
 * Coins are granted ONLY when `requestRewardedAd` resolves with `{ status: 'viewed' }`.
 */

const AD_TIMEOUT_MS = 6000;

function loadAdSenseScript(adClientId) {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return Promise.resolve(false);
  }
  if (typeof window.adBreak === 'function') return Promise.resolve(true);

  return new Promise((resolve) => {
    const existing = document.querySelector('script[data-tp-adsense="1"]');
    if (existing) {
      setTimeout(() => resolve(typeof window.adBreak === 'function'), 800);
      return;
    }

    window.adsbygoogle = window.adsbygoogle || [];
    window.adConfig = window.adConfig || function adConfig(o) { window.adsbygoogle.push(o); };
    window.adBreak = window.adBreak || function adBreak(o) { window.adsbygoogle.push(o); };

    const script = document.createElement('script');
    script.async = true;
    script.crossOrigin = 'anonymous';
    script.dataset.tpAdsense = '1';
    script.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${encodeURIComponent(adClientId)}`;
    script.onload = () => {
      try {
        window.adConfig({ preloadAdBreaks: 'on', sound: 'on' });
      } catch {
        // ignore config errors
      }
      resolve(true);
    };
    script.onerror = () => resolve(false);
    document.head.appendChild(script);
  });
}

export async function requestRewardedAd(settings = {}) {
  const enabled = Boolean(settings?.rewardedAdsEnabled);
  const adClientId = String(settings?.adClientId || '').trim();

  if (!enabled || !/^ca-pub-\d+$/.test(adClientId)) {
    return { status: 'no_ad' };
  }

  const loaded = await loadAdSenseScript(adClientId);
  if (!loaded || typeof window === 'undefined' || typeof window.adBreak !== 'function') {
    return { status: 'no_ad' };
  }

  return new Promise((resolve) => {
    let settled = false;
    const finish = (status) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      resolve({ status });
    };

    const timer = setTimeout(() => finish('no_ad'), AD_TIMEOUT_MS);

    try {
      window.adBreak({
        type: 'reward',
        name: 'trendplay_shop_coins',
        beforeReward: (showAdFn) => {
          try {
            showAdFn();
          } catch {
            finish('no_ad');
          }
        },
        adDismissed: () => finish('dismissed'),
        adViewed: () => finish('viewed'),
        adBreakDone: (placementInfo) => {
          if (!settled) {
            const st = placementInfo?.breakStatus;
            if (st === 'viewed') finish('viewed');
            else if (st === 'dismissed') finish('dismissed');
            else finish('no_ad');
          }
        }
      });
    } catch {
      finish('no_ad');
    }
  });
}
