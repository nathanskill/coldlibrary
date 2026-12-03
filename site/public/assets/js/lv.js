/* Linkvertise trial, 2026-12-03 to 12-17, collection pages only (see AD_PAGES in site/build.mjs).
   Off-site links pass an ad page first; the domains below never do. To remove: revert the commit that added this file. */
(function () {
  if (typeof window.linkvertise !== 'function') return;
  window.linkvertise(11083857, { whitelist: [], blacklist: [
    'niubang.ai', 'niubang.org', 'nb.market', 'eaea.ai', 'eaea.me', 'eaxau.com', 'eaxau.net', 'hypermatch.org', 'nblab.org', 'mql0.com',
    'fanyong.ai', 'coldlibrary.com', 'xauboss.com', 'eadragon.com', 'eapick.com', 'guanjing.org', 'whop.com', 'sell.app', 'mysellauth.com',
    'sellhub.cx', 't.me', 'telegram.org', 'x.com', 'twitter.com', 'youtube.com', 'qq.com', 'tronscan.org', 'etherscan.io', 'bscscan.com',
    'polygonscan.com', 'basescan.org',
    // this site's own preview host and its source repository
    'coldlibrary.vercel.app', 'github.com/nathanskill/',
  ] });
})();
