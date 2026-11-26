(() => {
  const MENU_ITEM_CLASS = 'yhc-menu-item';
  const WATCH_DURATION_MS = 3000;
  const WATCH_INTERVAL_MS = 50;
  const TRIGGERS = 'button, [role="button"], yt-icon-button, tp-yt-paper-icon-button';
  const ICON_PATH =
    'M12 7c2.76 0 5 2.24 5 5 0 .65-.13 1.26-.36 1.83l2.92 2.92c1.51-1.26 2.7-2.89 3.43-4.75-1.73-4.39-6-7.5-11-7.5-1.4 0-2.74.25-3.98.7l2.16 2.16C10.74 7.13 11.35 7 12 7zM2 4.27l2.28 2.28.46.46C3.08 8.3 1.78 10.02 1 12c1.73 4.39 6 7.5 11 7.5 1.55 0 3.03-.3 4.38-.84l.42.42L19.73 22 21 20.73 3.27 3 2 4.27zM7.53 9.8l1.55 1.55c-.05.21-.08.43-.08.65 0 1.66 1.34 3 3 3 .22 0 .44-.03.65-.08l1.55 1.55c-.67.33-1.41.53-2.2.53-2.76 0-5-2.24-5-5 0-.79.2-1.53.53-2.2zm4.31-.78l3.15 3.15.02-.16c0-1.66-1.34-3-3-3l-.17.01z';

  YHC.injectStyle(`
    .${MENU_ITEM_CLASS}.yhc-row { display: flex; align-items: center; box-sizing: border-box; cursor: pointer; white-space: nowrap; }
    .${MENU_ITEM_CLASS}.yhc-row:hover { background: var(--yt-spec-10-percent-layer, rgba(128, 128, 128, 0.2)); }
    .${MENU_ITEM_CLASS}.yhc-row svg { display: block; flex: none; fill: currentColor; }
  `);

  function createIcon() {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('width', '24');
    svg.setAttribute('height', '24');
    svg.setAttribute('fill', 'currentColor');
    svg.style.cssText = 'pointer-events: none; display: block; width: 100%; height: 100%;';
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    path.setAttribute('d', ICON_PATH);
    svg.append(path);
    return svg;
  }

  function buildSheetItem(list) {
    const sample = list.querySelector('yt-list-item-view-model');
    if (!sample?.firstElementChild) return null;
    const item = document.createElement('div');
    item.className = sample.className;
    item.setAttribute('role', 'menuitem');
    item.append(sample.firstElementChild.cloneNode(true));
    const title = item.querySelector('.ytListItemViewModelTitle') || item.querySelector('button span');
    title.textContent = YHC.translate('hideChannel');
    item.querySelector('svg')?.replaceWith(createIcon());
    return item;
  }

  function copyStyle(target, source, properties) {
    if (!source) return;
    const computed = getComputedStyle(source);
    for (const property of properties) target.style.setProperty(property, computed.getPropertyValue(property));
  }

  function buildRowItem(list) {
    const sample = [...list.children].find((child) => child.querySelector('yt-icon') && child.querySelector('yt-formatted-string'));
    if (!sample) return null;
    const sampleRow = sample.querySelector('tp-yt-paper-item, a') || sample;
    const sampleIcon = sampleRow.querySelector('yt-icon');
    const sampleText = sampleRow.querySelector('yt-formatted-string');
    const item = document.createElement('div');
    item.className = 'yhc-row';
    item.setAttribute('role', 'menuitem');
    copyStyle(item, sampleRow, ['height', 'min-height', 'padding-top', 'padding-right', 'padding-bottom', 'padding-left', 'color']);
    const icon = document.createElement('span');
    icon.style.display = 'inline-flex';
    copyStyle(icon, sampleIcon, ['width', 'height', 'margin-top', 'margin-right', 'margin-bottom', 'margin-left', 'color']);
    icon.append(createIcon());
    const text = document.createElement('span');
    copyStyle(text, sampleText, ['font-family', 'font-size', 'font-weight', 'line-height', 'color', 'margin-left', 'margin-right']);
    text.textContent = YHC.translate('hideChannel');
    item.append(icon, text);
    return item;
  }

  function buildMobileItem() {
    const item = document.createElement('ytm-menu-item');
    const button = document.createElement('button');
    button.className = 'menu-item-button';
    const icon = document.createElement('c3-icon');
    const shape = document.createElement('span');
    shape.className = 'yt-icon-shape ytSpecIconShapeHost';
    shape.append(createIcon());
    icon.append(shape);
    const text = document.createElement('span');
    text.className = 'ytAttributedStringHost';
    text.textContent = YHC.translate('hideChannel');
    button.append(icon, text);
    item.append(button);
    return item;
  }

  const MENUS = [
    { selector: 'ytd-popup-container tp-yt-iron-dropdown yt-sheet-view-model yt-list-view-model', build: buildSheetItem },
    { selector: 'ytd-popup-container tp-yt-iron-dropdown ytd-menu-popup-renderer #items', build: buildRowItem },
    { selector: 'ytmusic-popup-container tp-yt-iron-dropdown ytmusic-menu-popup-renderer #items', build: buildRowItem },
    { selector: '.menu-container .menu-content', build: buildMobileItem },
  ];

  function openMenu() {
    for (const menu of MENUS) {
      const list = [...document.querySelectorAll(menu.selector)].find((element) => element.checkVisibility());
      if (list) return { list, build: menu.build };
    }
    return null;
  }

  let context = null;
  let watcher = null;

  function inject() {
    const menu = openMenu();
    if (!menu || menu.list.querySelector(`:scope > .${MENU_ITEM_CLASS}`)) return;
    const item = menu.build(menu.list);
    if (!item) return;
    item.classList.add(MENU_ITEM_CLASS);
    item.yhcChannel = context.channel;
    const cancel = menu.list.querySelector('.menu-cancel-button')?.closest('ytm-menu-item');
    menu.list.insertBefore(item, cancel || null);
    menu.list.closest('tp-yt-iron-dropdown')?.refit?.();
  }

  function watchMenu() {
    clearInterval(watcher);
    const startedAt = Date.now();
    watcher = setInterval(() => {
      inject();
      if (Date.now() - startedAt > WATCH_DURATION_MS) clearInterval(watcher);
    }, WATCH_INTERVAL_MS);
  }

  function channelOf(element) {
    for (let current = element; current; current = current.parentElement?.closest(YHC.ITEMS)) {
      const isComment = current.matches(YHC.COMMENTS);
      const found = isComment ? YHC.commentChannels(current) : YHC.itemChannels(current);
      if (found.length) return YHC.describe(found, isComment ? null : YHC.dataOf(current));
    }
    return null;
  }

  document.addEventListener(
    'click',
    (event) => {
      const element = event.target instanceof Element ? event.target : null;
      const item = element?.closest(TRIGGERS) && element.closest(`${YHC.ITEMS}, ${YHC.COMMENTS}`);
      const channel = item && channelOf(item);
      document.querySelectorAll(`.${MENU_ITEM_CLASS}`).forEach((stale) => stale.remove());
      context = channel ? { channel } : null;
      if (context) watchMenu();
      else clearInterval(watcher);
    },
    true,
  );

  function closeMenu(item) {
    const dropdown = item.closest('tp-yt-iron-dropdown');
    if (dropdown?.close) dropdown.close();
    else item.parentElement?.querySelector('.menu-cancel-button')?.closest('button')?.click();
  }

  async function activate(item) {
    const channel = item.yhcChannel;
    closeMenu(item);
    YHC.hide(channel);
    if (!channel.id && channel.handle) {
      const resolved = await YHC.resolveHandle(channel.handle);
      if (resolved) YHC.hide({ ...channel, ...resolved, name: resolved.name || channel.name });
    }
  }

  for (const type of ['pointerdown', 'pointerup', 'mousedown', 'mouseup', 'touchstart', 'touchend', 'click']) {
    window.addEventListener(
      type,
      (event) => {
        const item = event.target instanceof Element && event.target.closest(`.${MENU_ITEM_CLASS}`);
        if (!item) return;
        event.stopImmediatePropagation();
        if (type === 'click') {
          event.preventDefault();
          activate(item);
        }
      },
      true,
    );
  }
})();
