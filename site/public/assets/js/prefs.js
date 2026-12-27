/* Runs in <head> before paint: mark JS as available and apply a stored theme and choice of pictures. Nothing else. */
(function () {
  document.documentElement.classList.add('js');
  try {
    var t = localStorage.getItem('cl-theme');
    if (t === 'light' || t === 'dark') document.documentElement.setAttribute('data-theme', t);
    if (localStorage.getItem('cl-art') === 'ai') document.documentElement.setAttribute('data-art', 'ai');
  } catch (e) {}
})();
