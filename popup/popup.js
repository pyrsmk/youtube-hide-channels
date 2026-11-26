const PREFIX = 'channel:';

const elements = {
  title: document.getElementById('title'),
  count: document.getElementById('count'),
  search: document.getElementById('search'),
  list: document.getElementById('channels'),
  empty: document.getElementById('empty'),
  template: document.getElementById('channel'),
};

let entries = [];
let translate = (key) => YHC_I18N.translate(navigator.language, key);

const channelUrl = (channel) =>
  channel.id ? `https://www.youtube.com/channel/${channel.id}` : `https://www.youtube.com/${channel.handle}`;

function matches(entry, query) {
  const haystack = `${entry.channel.name || ''} ${entry.channel.handle || ''}`.toLowerCase();
  return haystack.includes(query);
}

function render() {
  const query = elements.search.value.trim().toLowerCase();
  const visible = entries.filter((entry) => matches(entry, query));
  elements.count.textContent = entries.length ? String(entries.length) : '';
  elements.search.hidden = entries.length < 2;
  elements.empty.hidden = entries.length > 0;
  elements.list.replaceChildren(
    ...visible.map(({ key, channel }) => {
      const row = elements.template.content.firstElementChild.cloneNode(true);
      const name = row.querySelector('.name');
      name.textContent = channel.name || channel.handle || channel.id;
      name.href = channelUrl(channel);
      row.querySelector('.handle').textContent = channel.handle && channel.handle !== channel.name ? channel.handle : '';
      const button = row.querySelector('.show');
      button.textContent = translate('show');
      button.addEventListener('click', () => chrome.storage.sync.remove(key));
      return row;
    }),
  );
}

async function load() {
  const stored = await chrome.storage.sync.get(null);
  entries = Object.entries(stored)
    .filter(([key]) => key.startsWith(PREFIX))
    .map(([key, channel]) => ({ key, channel }))
    .sort((a, b) => (a.channel.name || '').localeCompare(b.channel.name || '', undefined, { sensitivity: 'base' }));
  render();
}

async function init() {
  const { language } = await chrome.storage.local.get('language');
  if (language) translate = (key) => YHC_I18N.translate(language, key);
  document.documentElement.lang = language || navigator.language;
  elements.title.textContent = translate('hiddenChannels');
  elements.empty.textContent = translate('noHiddenChannels');
  elements.search.placeholder = translate('search');
  elements.search.addEventListener('input', render);
  chrome.storage.onChanged.addListener((_changes, area) => {
    if (area === 'sync') load();
  });
  await load();
}

init();
