(() => {
  const PREFIX = 'channel:';
  const CACHE_KEY = 'yhc-channels';
  const storage = chrome.storage.sync;

  const idKey = (id) => PREFIX + id;
  const handleKey = (handle) => PREFIX + handle.toLowerCase();
  const storageKey = (channel) => (channel.id ? idKey(channel.id) : handleKey(channel.handle));

  async function publish() {
    const stored = await storage.get(null);
    const channels = Object.entries(stored)
      .filter(([key]) => key.startsWith(PREFIX))
      .map(([, channel]) => channel);
    try {
      localStorage.setItem(CACHE_KEY, JSON.stringify(channels));
    } catch {}
    window.postMessage({ yhc: 'channels', channels }, location.origin);
  }

  async function hide(channel) {
    await storage.set({ [storageKey(channel)]: { ...channel, hiddenAt: Date.now() } });
    if (channel.id && channel.handle) await storage.remove(handleKey(channel.handle));
  }

  function show(channel) {
    const keys = [channel.id && idKey(channel.id), channel.handle && handleKey(channel.handle)];
    return storage.remove(keys.filter(Boolean));
  }

  window.addEventListener('message', ({ source, data }) => {
    if (source !== window) return;
    if (data?.yhc === 'hide') hide(data.channel);
    if (data?.yhc === 'show') show(data.channel);
  });

  chrome.storage.onChanged.addListener((_changes, area) => {
    if (area === 'sync') publish();
  });

  document.addEventListener('DOMContentLoaded', () => {
    if (document.documentElement.lang) chrome.storage.local.set({ language: document.documentElement.lang });
  });

  publish();
})();
