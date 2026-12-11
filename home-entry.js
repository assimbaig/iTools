// Keep existing bookmarks to the homepage directory and tool dialogs working.
function forwardLegacyToolLink() {
  const hash = location.hash;
  if (/^#[a-z0-9][a-z0-9-]*$/.test(hash) && !document.getElementById(hash.slice(1))) {
    location.replace('/directory.html' + location.search + (hash === '#featured' ? '' : hash));
  }
}

forwardLegacyToolLink();
addEventListener('hashchange', forwardLegacyToolLink);
