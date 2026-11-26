const YHC = (() => {
  const CACHE_KEY = 'yhc-channels';
  const CHANNEL_ID = /^UC[\w-]{22}$/;
  const HIDDEN_ATTRIBUTE = 'data-yhc-hidden';
  const MAX_DEPTH = 40;

  const listeners = new Set();
  let channels = [];
  let hiddenIds = new Set();
  let hiddenHandles = new Set();

  const normalizeHandle = (handle) => handle.toLowerCase();

  function setChannels(list) {
    channels = list;
    hiddenIds = new Set(list.map((c) => c.id).filter(Boolean));
    hiddenHandles = new Set(list.map((c) => c.handle).filter(Boolean).map(normalizeHandle));
    listeners.forEach((listener) => listener());
  }

  function readCache() {
    try {
      return JSON.parse(localStorage.getItem(CACHE_KEY)) || [];
    } catch {
      return [];
    }
  }

  const isHidden = (channel) =>
    Boolean(channel) &&
    ((channel.id && hiddenIds.has(channel.id)) || (channel.handle && hiddenHandles.has(normalizeHandle(channel.handle))));

  const anyHidden = (list) => list.some(isHidden);

  const sameChannel = (a, b) =>
    (a.id && a.id === b.id) || (a.handle && b.handle && normalizeHandle(a.handle) === normalizeHandle(b.handle));

  const send = (type, channel) => window.postMessage({ yhc: type, channel }, location.origin);

  function hide({ id, handle, name }) {
    const channel = { id: id || null, handle: handle || null, name: name || handle || id };
    setChannels([...channels.filter((c) => !sameChannel(c, channel)), channel]);
    send('hide', channel);
  }

  function show(channel) {
    const stored = channels.find((c) => sameChannel(c, channel)) || channel;
    setChannels(channels.filter((c) => !sameChannel(c, stored)));
    send('show', stored);
  }

  function pathOf(url) {
    try {
      return decodeURIComponent(new URL(url, location.origin).pathname);
    } catch {
      return '';
    }
  }

  function channelFromUrl(url) {
    const path = pathOf(url);
    const handle = /^\/(@[^/]+)/.exec(path)?.[1] || null;
    const id = /^\/channel\/(UC[\w-]{22})/.exec(path)?.[1] || null;
    return handle || id ? { id, handle } : null;
  }

  function channelsIn(node, found = [], depth = 0) {
    if (!node || typeof node !== 'object' || depth > MAX_DEPTH) return found;
    const browse = node.browseEndpoint;
    if (browse && CHANNEL_ID.test(browse.browseId)) {
      found.push({ id: browse.browseId, handle: channelFromUrl(browse.canonicalBaseUrl || '')?.handle || null });
    }
    for (const key of ['channelId', 'externalChannelId']) {
      if (CHANNEL_ID.test(node[key])) {
        const handle = typeof node.displayName === 'string' && node.displayName.startsWith('@') ? node.displayName : null;
        found.push({ id: node[key], handle });
      }
    }
    for (const key in node) {
      const value = node[key];
      if (value && typeof value === 'object') channelsIn(value, found, depth + 1);
    }
    return found;
  }

  const textOf = (text) => text?.simpleText ?? text?.content ?? text?.runs?.map((run) => run.text).join('');

  function nameIn(node, id, depth = 0) {
    if (!node || typeof node !== 'object' || depth > MAX_DEPTH) return null;
    if (Array.isArray(node.runs)) {
      const run = node.runs.find((r) => r.navigationEndpoint?.browseEndpoint?.browseId === id);
      if (run) return run.text;
    }
    if (typeof node.content === 'string' && Array.isArray(node.commandRuns)) {
      const run = node.commandRuns.find((r) => r.onTap?.innertubeCommand?.browseEndpoint?.browseId === id);
      if (run) return node.content.substr(run.startIndex, run.length);
    }
    if (node.channelId === id && textOf(node.title)) return textOf(node.title);
    for (const key in node) {
      const name = nameIn(node[key], id, depth + 1);
      if (name) return name;
    }
    return null;
  }

  function bylineIn(node, depth = 0) {
    if (!node || typeof node !== 'object' || depth > MAX_DEPTH) return null;
    if (node.contentMetadataViewModel) return node.contentMetadataViewModel.metadataRows?.[0]?.metadataParts?.[0]?.text?.content || null;
    for (const key in node) {
      const byline = bylineIn(node[key], depth + 1);
      if (byline) return byline;
    }
    return null;
  }

  function dataOf(element) {
    if (!element) return null;
    for (const candidate of [element.data, element.__data?.data, element.rawProps?.data, element.componentProps?.data]) {
      let data = candidate;
      if (typeof data === 'function') {
        try {
          data = data();
        } catch {
          data = null;
        }
      }
      if (data && typeof data === 'object') return data;
    }
    return null;
  }

  const FREE_TEXT = '#content-text, #description-text, .metadata-snippet-container, #expander';

  function linkedChannels(element, selector = 'a[href]') {
    const found = [];
    for (const link of element.querySelectorAll(selector)) {
      if (link.closest(FREE_TEXT)) continue;
      const channel = channelFromUrl(link.getAttribute('href') || '');
      if (channel) found.push({ ...channel, name: link.textContent.trim() || null });
    }
    return found;
  }

  function describe(found, data) {
    const [primary] = found;
    const id = primary.id || found.find((c) => c.id && sameChannel(c, primary))?.id || null;
    const handle = primary.handle || found.find((c) => c.handle && id && c.id === id)?.handle || null;
    const candidate = { id, handle };
    const name =
      (id && nameIn(data, id)) ||
      bylineIn(data) ||
      found.find((c) => c.name && sameChannel(c, candidate))?.name ||
      handle ||
      id;
    return { id, handle, name };
  }

  const MUSIC_ARTIST_HEADERS = 'ytmusic-immersive-header-renderer, ytmusic-visual-header-renderer';

  function musicArtistHeader() {
    return [...document.querySelectorAll(MUSIC_ARTIST_HEADERS)].find((header) => header.checkVisibility()) || null;
  }

  function currentChannel() {
    const browse = document.querySelector('ytd-browse[page-subtype="channels"]:not([hidden])');
    const metadata = dataOf(browse)?.metadata?.channelMetadataRenderer;
    if (metadata) {
      return { id: metadata.externalId, handle: channelFromUrl(metadata.vanityChannelUrl || '')?.handle || null, name: metadata.title };
    }
    const fromUrl = channelFromUrl(location.pathname);
    const header = fromUrl && musicArtistHeader();
    const id = header && channelsIn(dataOf(header))[0]?.id;
    if (id) return { id, handle: fromUrl.handle, name: header.querySelector('.title')?.textContent.trim() || fromUrl.handle || id };
    return fromUrl;
  }

  const onHiddenChannelPage = () => isHidden(currentChannel());

  async function resolveHandle(handle) {
    const html = await fetch(`/${handle}`).then((response) => response.text());
    const id = /"externalId":"(UC[\w-]{22})"/.exec(html)?.[1];
    const title = /"channelMetadataRenderer":\{"title":"((?:[^"\\]|\\.)*)"/.exec(html)?.[1];
    if (!id) return null;
    return { id, name: title ? JSON.parse(`"${title}"`) : null };
  }

  function translate(key) {
    return YHC_I18N.translate(document.documentElement.lang || navigator.language, key);
  }

  function injectStyle(css) {
    const style = document.createElement('style');
    style.textContent = css;
    document.documentElement.append(style);
  }

  window.addEventListener('message', (event) => {
    if (event.source === window && event.data?.yhc === 'channels') setChannels(event.data.channels);
  });

  setChannels(readCache());

  return {
    HIDDEN_ATTRIBUTE,
    count: () => channels.length,
    onChange: (listener) => listeners.add(listener),
    isHidden,
    anyHidden,
    hide,
    show,
    channelsIn,
    linkedChannels,
    dataOf,
    describe,
    currentChannel,
    musicArtistHeader,
    onHiddenChannelPage,
    resolveHandle,
    translate,
    injectStyle,
  };
})();
