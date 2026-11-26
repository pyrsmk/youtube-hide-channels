(() => {
  const ITEMS = [
    'ytd-rich-item-renderer',
    'ytd-video-renderer',
    'ytd-compact-video-renderer',
    'ytd-grid-video-renderer',
    'ytd-playlist-video-renderer',
    'ytd-playlist-panel-video-renderer',
    'ytd-reel-item-renderer',
    'ytd-channel-renderer',
    'ytd-grid-channel-renderer',
    'ytd-playlist-renderer',
    'ytd-grid-playlist-renderer',
    'ytd-compact-playlist-renderer',
    'ytd-radio-renderer',
    'ytd-compact-radio-renderer',
    'ytd-post-renderer',
    'ytd-backstage-post-thread-renderer',
    'ytd-guide-entry-renderer',
    'ytd-notification-renderer',
    'yt-lockup-view-model',
    'yt-official-card-view-model',
    'ytm-rich-item-renderer',
    'ytm-video-with-context-renderer',
    'ytm-compact-video-renderer',
    'ytm-playlist-video-renderer',
    'ytm-playlist-panel-video-renderer',
    'ytm-compact-channel-renderer',
    'ytm-compact-playlist-renderer',
    'ytm-compact-radio-renderer',
    'ytm-post-renderer',
    'ytm-backstage-post-thread-renderer',
    'ytm-shorts-lockup-view-model',
    'ytm-shorts-lockup-view-model-v2',
    'ytmusic-responsive-list-item-renderer',
    'ytmusic-two-row-item-renderer',
    'ytmusic-multi-row-list-item-renderer',
    'ytmusic-player-queue-item',
  ].join(', ');
  const COMMENTS = 'ytd-comment-view-model, ytm-comment-view-model';
  const COMMENT_AUTHOR = '#header-author a[href], #author-thumbnail a[href]';
  const COMMENT_THREADS = 'ytd-comment-thread-renderer, ytm-comment-thread-renderer';
  const THROTTLE_MS = 300;
  const { HIDDEN_ATTRIBUTE } = YHC;

  YHC.injectStyle(`[${HIDDEN_ATTRIBUTE}] { display: none !important; }`);

  const isCurrentlyPlaying = (element) => element.hasAttribute('selected');

  const itemChannels = (element) => [...YHC.channelsIn(YHC.dataOf(element)), ...YHC.linkedChannels(element)];

  const commentChannels = (element) => YHC.linkedChannels(element, COMMENT_AUTHOR);

  function commentTarget(comment) {
    const thread = comment.closest(COMMENT_THREADS);
    return thread && thread.querySelector(COMMENTS) === comment ? thread : comment;
  }

  function hiddenElements() {
    const targets = new Set();
    for (const element of document.querySelectorAll(ITEMS)) {
      if (!isCurrentlyPlaying(element) && YHC.anyHidden(itemChannels(element))) targets.add(element);
    }
    for (const comment of document.querySelectorAll(COMMENTS)) {
      if (YHC.anyHidden(commentChannels(comment))) targets.add(commentTarget(comment));
    }
    return targets;
  }

  const renderers = [];

  function reconcile() {
    const targets = YHC.count() && !YHC.onHiddenChannelPage() ? hiddenElements() : new Set();
    for (const element of document.querySelectorAll(`[${HIDDEN_ATTRIBUTE}]`)) {
      if (!targets.has(element)) element.removeAttribute(HIDDEN_ATTRIBUTE);
    }
    for (const element of targets) element.setAttribute(HIDDEN_ATTRIBUTE, '');
    renderers.forEach((render) => render());
  }

  let scheduled = false;
  function schedule() {
    if (scheduled) return;
    scheduled = true;
    setTimeout(() => {
      scheduled = false;
      reconcile();
    }, THROTTLE_MS);
  }

  const addsComponents = (records) =>
    records.some((record) => [...record.addedNodes].some((node) => node.nodeType === Node.ELEMENT_NODE && node.tagName.includes('-')));

  new MutationObserver((records) => {
    if (addsComponents(records)) schedule();
  }).observe(document, { childList: true, subtree: true });

  for (const event of ['yt-navigate-finish', 'yt-page-data-updated', 'state-navigateend', 'popstate']) {
    window.addEventListener(event, schedule);
  }
  YHC.onChange(reconcile);

  Object.assign(YHC, {
    ITEMS,
    COMMENTS,
    itemChannels,
    commentChannels,
    onRender: (render) => renderers.push(render),
  });
})();
