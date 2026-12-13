document.querySelectorAll('[data-open]').forEach(function (btn) {
  btn.addEventListener('click', function () {
    var target = btn.getAttribute('data-open');
    chrome.tabs.create({ url: chrome.runtime.getURL(target) });
  });
});
