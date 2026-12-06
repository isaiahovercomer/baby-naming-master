/* Language selection is independent of the naming data and recommendation rules. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.BNLanguage = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  function detectLanguage(languages, fallback) {
    const list = languages && languages.length ? languages : [fallback];
    return Array.from(list).some((tag) => typeof tag === 'string' && /^zh(?:-|$)/i.test(tag)) ? 'zh' : 'en';
  }
  function resolveLanguage(saved, languages, fallback) {
    return saved === 'zh' || saved === 'en' ? saved : detectLanguage(languages, fallback);
  }
  return { detectLanguage, resolveLanguage };
});
