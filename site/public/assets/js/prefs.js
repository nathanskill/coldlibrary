/* Runs in <head> before paint: mark JS as available, apply a stored theme and choice of pictures, and say whose day it is at the door. Nothing else. */
(function () {
  document.documentElement.classList.add('js');
  // Four pictures take turns on the front page, a day each; the first one has 1 January 2027.
  var d = new Date(), n = Math.round((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - Date.UTC(2027, 0, 1)) / 864e5);
  document.documentElement.setAttribute('data-door', String(((n % 4) + 4) % 4));
  try {
    var t = localStorage.getItem('cl-theme');
    if (t === 'light' || t === 'dark') document.documentElement.setAttribute('data-theme', t);
    if (localStorage.getItem('cl-art') === 'ai') document.documentElement.setAttribute('data-art', 'ai');
  } catch (e) {}
})();
