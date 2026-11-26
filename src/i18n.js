const YHC_I18N = (() => {
  const messages = {
    en: { hideChannel: 'Hide channel', showChannel: 'Show channel', hiddenChannels: 'Hidden channels', noHiddenChannels: 'No hidden channels.', show: 'Show', search: 'Search' },
    fr: { hideChannel: 'Masquer la chaîne', showChannel: 'Afficher la chaîne', hiddenChannels: 'Chaînes masquées', noHiddenChannels: 'Aucune chaîne masquée.', show: 'Afficher', search: 'Rechercher' },
    es: { hideChannel: 'Ocultar canal', showChannel: 'Mostrar canal', hiddenChannels: 'Canales ocultos', noHiddenChannels: 'No hay canales ocultos.', show: 'Mostrar', search: 'Buscar' },
    de: { hideChannel: 'Kanal ausblenden', showChannel: 'Kanal einblenden', hiddenChannels: 'Ausgeblendete Kanäle', noHiddenChannels: 'Keine ausgeblendeten Kanäle.', show: 'Einblenden', search: 'Suchen' },
    it: { hideChannel: 'Nascondi canale', showChannel: 'Mostra canale', hiddenChannels: 'Canali nascosti', noHiddenChannels: 'Nessun canale nascosto.', show: 'Mostra', search: 'Cerca' },
    pt: { hideChannel: 'Ocultar canal', showChannel: 'Mostrar canal', hiddenChannels: 'Canais ocultos', noHiddenChannels: 'Nenhum canal oculto.', show: 'Mostrar', search: 'Pesquisar' },
    nl: { hideChannel: 'Kanaal verbergen', showChannel: 'Kanaal weergeven', hiddenChannels: 'Verborgen kanalen', noHiddenChannels: 'Geen verborgen kanalen.', show: 'Weergeven', search: 'Zoeken' },
    pl: { hideChannel: 'Ukryj kanał', showChannel: 'Pokaż kanał', hiddenChannels: 'Ukryte kanały', noHiddenChannels: 'Brak ukrytych kanałów.', show: 'Pokaż', search: 'Szukaj' },
    ru: { hideChannel: 'Скрыть канал', showChannel: 'Показать канал', hiddenChannels: 'Скрытые каналы', noHiddenChannels: 'Нет скрытых каналов.', show: 'Показать', search: 'Поиск' },
    tr: { hideChannel: 'Kanalı gizle', showChannel: 'Kanalı göster', hiddenChannels: 'Gizlenen kanallar', noHiddenChannels: 'Gizlenen kanal yok.', show: 'Göster', search: 'Ara' },
    ja: { hideChannel: 'チャンネルを非表示', showChannel: 'チャンネルを表示', hiddenChannels: '非表示のチャンネル', noHiddenChannels: '非表示のチャンネルはありません。', show: '表示', search: '検索' },
    ko: { hideChannel: '채널 숨기기', showChannel: '채널 표시', hiddenChannels: '숨긴 채널', noHiddenChannels: '숨긴 채널이 없습니다.', show: '표시', search: '검색' },
    'zh-CN': { hideChannel: '隐藏频道', showChannel: '显示频道', hiddenChannels: '已隐藏的频道', noHiddenChannels: '没有已隐藏的频道。', show: '显示', search: '搜索' },
    'zh-TW': { hideChannel: '隱藏頻道', showChannel: '顯示頻道', hiddenChannels: '已隱藏的頻道', noHiddenChannels: '沒有已隱藏的頻道。', show: '顯示', search: '搜尋' },
  };

  function catalog(language) {
    const tag = (language || '').toLowerCase();
    if (tag.startsWith('zh')) return /hant|tw|hk|mo/.test(tag) ? messages['zh-TW'] : messages['zh-CN'];
    return messages[tag.split('-')[0]] || messages.en;
  }

  return {
    translate: (language, key) => catalog(language)[key],
  };
})();
