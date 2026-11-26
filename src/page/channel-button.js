(() => {
  const ACTION_CLASS = 'yhc-channel-action';

  YHC.injectStyle(`.${ACTION_CLASS} { margin-left: 8px; } yt-flexible-actions-view-model .${ACTION_CLASS} { margin-left: 0; }`);

  function musicChannel() {
    const channel = YHC.currentChannel();
    const container = YHC.musicArtistHeader()?.querySelector('.buttons');
    return channel?.id && container ? { channel, container } : null;
  }

  function youtubeChannel() {
    const channel = YHC.currentChannel();
    const browse = document.querySelector('ytd-browse[page-subtype="channels"]:not([hidden])') || document;
    const container = browse.querySelector('yt-page-header-view-model yt-flexible-actions-view-model, yt-flexible-actions-view-model');
    return channel && container ? { channel, container } : null;
  }

  const target = () => (location.hostname === 'music.youtube.com' ? musicChannel() : youtubeChannel());

  const channelKey = (channel) => channel.id || channel.handle;

  function createAction(container) {
    const action = document.createElement('div');
    const sibling = container.firstElementChild;
    action.className = `${sibling?.tagName === 'DIV' ? sibling.className : ''} ${ACTION_CLASS}`;
    const button = document.createElement('button');
    button.className = 'ytSpecButtonShapeNextHost ytSpecButtonShapeNextTonal ytSpecButtonShapeNextMono ytSpecButtonShapeNextSizeM';
    const label = document.createElement('div');
    label.className = 'ytSpecButtonShapeNextButtonTextContent';
    button.append(label);
    action.append(button);
    button.addEventListener('click', () => {
      const channel = action.yhcChannel;
      if (YHC.isHidden(channel)) YHC.show(channel);
      else YHC.hide(channel);
    });
    return action;
  }

  function render() {
    const current = target();
    for (const action of document.querySelectorAll(`.${ACTION_CLASS}`)) {
      if (!current || action.parentElement !== current.container || action.dataset.channel !== channelKey(current.channel)) action.remove();
    }
    if (!current?.container) return;
    let action = current.container.querySelector(`:scope > .${ACTION_CLASS}`);
    if (!action) {
      action = createAction(current.container);
      action.dataset.channel = channelKey(current.channel);
      current.container.append(action);
    }
    action.yhcChannel = current.channel;
    const label = YHC.translate(YHC.isHidden(current.channel) ? 'showChannel' : 'hideChannel');
    const text = action.querySelector('.ytSpecButtonShapeNextButtonTextContent');
    if (text.textContent !== label) text.textContent = label;
  }

  YHC.onRender(render);
})();
