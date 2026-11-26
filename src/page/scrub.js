(() => {
  const ITEM_KEYS = new Set([
    'richItemRenderer',
    'lockupViewModel',
    'videoRenderer',
    'compactVideoRenderer',
    'gridVideoRenderer',
    'videoWithContextRenderer',
    'playlistVideoRenderer',
    'playlistPanelVideoRenderer',
    'playlistPanelVideoWrapperRenderer',
    'endScreenVideoRenderer',
    'endScreenPlaylistRenderer',
    'reelItemRenderer',
    'shortsLockupViewModel',
    'movieRenderer',
    'channelRenderer',
    'gridChannelRenderer',
    'compactChannelRenderer',
    'officialCardViewModel',
    'playlistRenderer',
    'gridPlaylistRenderer',
    'compactPlaylistRenderer',
    'radioRenderer',
    'gridRadioRenderer',
    'compactRadioRenderer',
    'postRenderer',
    'backstagePostThreadRenderer',
    'sharedPostRenderer',
    'commentThreadRenderer',
    'commentViewModel',
    'commentRenderer',
    'guideEntryRenderer',
    'notificationRenderer',
    'musicResponsiveListItemRenderer',
    'musicTwoRowItemRenderer',
    'musicMultiRowListItemRenderer',
    'musicCardShelfRenderer',
  ]);
  const SHELF = /(Shelf|CardList)(Renderer|ViewModel)$|^richSectionRenderer$/;
  const MAX_DEPTH = 40;

  function itemKey(node) {
    for (const key in node) if (ITEM_KEYS.has(key)) return key;
    return null;
  }

  const isCurrentlyPlaying = (body) =>
    body.selected === true || Object.values(body).some((value) => value?.playlistPanelVideoRenderer?.selected === true);

  function hiddenEntityKeys(root) {
    const keys = new Set();
    for (const mutation of root.frameworkUpdates?.entityBatchUpdate?.mutations || []) {
      if (mutation.payload && YHC.anyHidden(YHC.channelsIn(mutation.payload))) keys.add(mutation.entityKey);
    }
    return keys;
  }

  function referencesKey(node, keys, depth = 0) {
    if (!node || typeof node !== 'object' || depth > MAX_DEPTH) return false;
    for (const key in node) {
      const value = node[key];
      if (typeof value === 'string' ? keys.has(value) : referencesKey(value, keys, depth + 1)) return true;
    }
    return false;
  }

  const ownFields = ({ contents, ...fields }) => fields;

  function isHiddenItem(body, keys) {
    if (!body || typeof body !== 'object' || isCurrentlyPlaying(body)) return false;
    const own = ownFields(body);
    return YHC.anyHidden(YHC.channelsIn(own)) || (keys.size > 0 && referencesKey(own, keys));
  }

  const isShelf = (node) => !Array.isArray(node) && Object.keys(node).some((key) => SHELF.test(key));

  function countItems(node, depth = 0) {
    if (!node || typeof node !== 'object' || depth > MAX_DEPTH) return 0;
    if (!Array.isArray(node) && itemKey(node)) return 1;
    let count = 0;
    for (const key in node) count += countItems(node[key], depth + 1);
    return count;
  }

  function scrubShelf(shelf, keys) {
    const before = countItems(shelf);
    scrubTree(shelf, keys);
    return before > 0 && countItems(shelf) === 0;
  }

  function scrubEntry(entry, keys) {
    if (Array.isArray(entry)) {
      scrubTree(entry, keys);
      return false;
    }
    const key = itemKey(entry);
    if (key && isHiddenItem(entry[key], keys)) return true;
    if (!key && isShelf(entry)) return scrubShelf(entry, keys);
    scrubTree(entry, keys);
    return false;
  }

  function scrubTree(node, keys) {
    if (Array.isArray(node)) {
      for (let i = node.length - 1; i >= 0; i--) {
        const entry = node[i];
        if (entry && typeof entry === 'object' && scrubEntry(entry, keys)) node.splice(i, 1);
      }
      return;
    }
    for (const key in node) {
      const value = node[key];
      if (value && typeof value === 'object') scrubTree(value, keys);
    }
  }

  const ownedByHiddenChannel = (root) =>
    YHC.isHidden({ id: root.metadata?.channelMetadataRenderer?.externalId }) || YHC.anyHidden(YHC.channelsIn(root.header));

  const isContinuationOfHiddenChannelPage = (root) => !root.contents && !root.header && YHC.onHiddenChannelPage();

  function scrub(root) {
    if (!YHC.count() || !root || typeof root !== 'object' || !('responseContext' in root)) return root;
    try {
      if (!ownedByHiddenChannel(root) && !isContinuationOfHiddenChannelPage(root)) scrubTree(root, hiddenEntityKeys(root));
    } catch (error) {
      console.error('[YouTube Hide Channels]', error);
    }
    return root;
  }

  const parse = JSON.parse;
  JSON.parse = function () {
    return scrub(parse.apply(this, arguments));
  };

  const json = Response.prototype.json;
  Response.prototype.json = function () {
    return json.call(this).then(scrub);
  };

  let initialData;
  Object.defineProperty(window, 'ytInitialData', {
    configurable: true,
    get: () => initialData,
    set: (value) => {
      initialData = scrub(value);
    },
  });
})();
