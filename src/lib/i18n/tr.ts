import type { Translation } from './catalog.ts';

export const tr: Translation = {
  messages: {
    'app.opening': 'IPTV açılıyor…',
    'app.crashed': 'Arayüzde beklenmeyen bir hata oluştu. Kayıtlı kataloğun sıfırlanmadı.',

    'exit.title': 'IPTV kapatılsın mı?',
    'exit.message':
      'Kataloğun bu cihazda kayıtlı. Süren içe aktarmalar durur; bir sonraki açılışta yeniden başlatabilirsin.',
    'exit.preview': 'Geliştirme önizlemesinden çıkmak için bu tarayıcı sekmesini kapat.',
    'exit.stay': 'İzlemeye devam et',
    'exit.close': 'IPTV’yi kapat',

    'nav.label': 'Ana gezinme',
    'nav.channels': 'Canlı TV',
    'nav.guide': 'TV rehberi',
    'nav.countries': 'Ülkeler',
    'nav.favorites': 'Favoriler',
    'nav.sources': 'Kaynaklar',
    'nav.settings': 'Ayarlar',

    'shell.preview':
      'Geliştirme önizlemesi · {channels} yapay kanal · Yerel içe aktarma ve oynatma kapalı.',

    'settings.title': 'Ayarlar',
    'settings.language': 'Dil',
    'settings.automatic': 'Otomatik',
    'settings.current': 'Şu an: {language}',
    'settings.hint':
      'Otomatik, cihazının dilleri arasından IPTV’nin desteklediği ilk dili kullanır.',
    'settings.saveFailed': 'Dilin kaydedilemedi. IPTV’yi kapatana kadar geçerli kalır.',
    'about.version': 'Sürüm {version}',
    'about.notes': 'Yenilikler',
    'about.empty': 'Bu sürüm için sürüm notu yok.',

    'common.loading': 'Kitaplığın yükleniyor…',
    'common.retry': 'Yeniden dene',
    'common.closeDialog': 'İletişim kutusunu kapat',
    'common.manageSources': 'Kaynakları yönet',
    'common.pageActions': 'Sayfa işlemleri',

    'filters.label': 'Kanal filtreleri',
    'filters.search': 'Kanal ara',
    'filters.searchPlaceholder': 'Kanallarında ara',
    'filters.source': 'Kaynak',
    'filters.allSources': 'Tüm kaynaklar',
    'filters.group': 'Grup',
    'filters.allGroups': 'Tüm gruplar',
    'filters.noMatch': 'Eşleşen kanal yok',
    'filters.noMatchHint': 'Yazımı kontrol et veya başka filtreler dene.',
    'filters.clear': 'Filtreleri temizle',

    'channels.count': {
      one: 'Kitaplığında {count} kanal var',
      other: 'Kitaplığında {count} kanal var',
    },
    'channels.waiting': 'Sıradaki kanalın burada.',
    'channels.reload': 'Kataloğu yeniden yükle',
    'channels.actions': 'Kanal işlemleri',
    'channels.empty': 'Kitaplığın burada başlıyor.',
    'channels.emptyHint': 'Kanal bulmak için bir M3U kaynağı ekle veya filtrelerini temizle.',
    'channels.grid': 'Kanal listesi',
    'channels.play': '{name} kanalını oynat',
    'channels.hintExplore': 'Keşfetmek için ok tuşları',
    'channels.hintWatch': 'İzlemek için Enter',
    'channels.hintActions': 'İşlemler için Menü / M',
    'channels.hintBack': 'Dönmek için Geri',
    'channels.variants': { one: '{count} yayın seçeneği', other: '{count} yayın seçeneği' },
    'channels.guideMatched': 'Rehber eşleşti',
    'channels.guideMissing': 'Rehber eşleşmesi yok',
    'channels.watch': 'Kanalı izle',

    'favorites.empty': 'Favorilerin hep elinin altında olsun.',
    'favorites.emptyHint': 'En çok izlediğin kanalları “Kanal işlemleri” ile kaydet.',
    'favorites.add': 'Favorilere ekle',
    'favorites.remove': 'Favorilerden çıkar',

    'guide.timezone': '{date} · Saatler cihazının saat dilimine göre',
    'guide.window': 'Rehberin zaman aralığı',
    'guide.previous': 'Daha erken',
    'guide.now': 'Şimdi',
    'guide.next': 'Daha geç',
    'guide.opening': 'Rehber açılıyor…',
    'guide.empty': 'Rehberin seni bekliyor.',
    'guide.emptyHint':
      '“Kaynaklar” bölümünde bir oynatma listesi ve XMLTV akışı ekle ya da kanal filtrelerini temizle.',
    'guide.loading': 'Rehber yükleniyor…',
    'guide.noData': 'Rehber verisi yok · Canlı izle',
    'guide.programme': '{title}, {time}. {channel} kanalını canlı izle.',
    'guide.range': '{start} – {end}',
    'guide.untitled': 'Adsız program',
    'guide.explore': 'TV rehberini keşfet',
    'guide.help':
      'Yukarı ve aşağı tuşları seçtiğin saati korur. Sol ve sağ tuşlarıyla programlar arasında gezin. Enter kanalı canlı açar.',

    'countries.hint': 'Kaynaklarında yer alan ülkeleri keşfet.',
    'countries.search': 'Ülke ara',
    'countries.searchPlaceholder': 'Bir ülke bul',
    'countries.count': { one: '{count} kanal', other: '{count} kanal' },
    'countries.noMatch': 'Eşleşen ülke yok.',
    'countries.empty': 'Kaynağına bir ülke ekle.',
    'countries.emptyHint':
      'Ülkeler; M3U ülke etiketlerinden, iptv-org seçimlerinden veya kaynağın varsayılan ülkesinden gelir.',

    'sources.hint': 'Kendi oynatma listelerini getir. Kitaplığının kontrolü sende kalsın.',
    'sources.empty': 'Yeni bir başlangıç.',
    'sources.emptyHint':
      'Bir sağlayıcının M3U URL’sini veya bir iptv-org seçimini ekle; istersen XMLTV rehberi de ekleyebilirsin. IPTV hazır kanal veya hesap içermez.',
    'sources.kindPlaylist': 'M3U oynatma listesi',
    'sources.withGuide': 'Rehber ayarlı',
    'sources.withoutGuide': 'Rehber ayarlı değil',
    'sources.updated': 'Güncellendi: {date}',
    'sources.neverUpdated': 'Henüz başarılı bir içe aktarma yok',
    'sources.importing': 'İçe aktarma sürüyor',
    'sources.progress': { one: '{phase} · {count} kayıt', other: '{phase} · {count} kayıt' },
    'sources.unchanged': 'Önceki katalog değişmedi.',
    'sources.cancelled': 'İçe aktarma iptal edildi. Önceki katalog değişmedi.',
    'sources.cancel': 'İçe aktarmayı iptal et',
    'sources.refresh': 'Yenile',
    'sources.remove': 'Kaldır',
    'sources.removeTitle': '{name} kaldırılsın mı?',
    'sources.removeMessage':
      'Bu işlem kaynağın yerel kanallarını, rehberini ve ilgili favorileri kaldırır. Sağlayıcının oynatma listesi değişmez.',
    'sources.keep': 'Kaynağı koru',
    'sources.removeConfirm': 'Kaynağı kaldır',
    'sources.notesTitle': 'Güvenilir bir kitaplık için',
    'sources.notesImports':
      'İçe aktarma arayüzün dışında çalışır. Oynatma listesi ve rehber değişiklikleri ancak başarılı bir içe aktarmadan sonra birlikte görünür. IPTV açıkken kaynaklar yaklaşık altı saatte bir yenilenir.',
    'sources.notesGuide':
      'Rehber akışları girildikleri sırayla işlenir. Tam eşleşen TVG kimlikleri önceliklidir; belirsiz ad eşleşmeleri atanmadan kalır.',
    'sources.notesOrg':
      'iptv-org kaynakları ya hazır resmî oynatma listelerini ya da herkese açık JSON veri kümelerinden yapılan yerel bir seçimi içe aktarır. Kanal kimlikleri ChannelId@FeedId biçimindedir; bu yüzden uygun bir XMLTV rehberini diğer kaynaklardaki gibi ekleyebilirsin.',
    'phase.waiting': 'Bekliyor',
    'phase.playlist': 'Oynatma listesi okunuyor',
    'phase.metadata': 'iptv-org verileri yükleniyor',
    'phase.selection': 'Kanallar seçiliyor',
    'phase.epg': 'Rehber okunuyor',
    'phase.activating': 'Katalog kaydediliyor',
    'phase.ready': 'Hazır',

    'form.title': 'Yeni kaynak',
    'form.type': 'Kaynak türü',
    'form.typePlaylist': 'Kendi M3U listem',
    'form.typeOrg': 'iptv-org herkese açık kataloğu',
    'form.name': 'Kaynak adı',
    'form.namePlaceholder': 'Salonumun oynatma listesi',
    'form.namePlaceholderOrg': 'iptv-org · Türkiye',
    'form.playlist': 'M3U oynatma listesi URL’si',
    'form.guides': 'XMLTV rehber URL’leri',
    'form.guidesHint': 'İsteğe bağlı · her satıra bir tane, en fazla dört',
    'form.country': 'Varsayılan ülke',
    'form.countryHint': 'İsteğe bağlı · DE veya TR gibi iki harf',
    'form.hosts': 'Onaylı CDN sunucuları',
    'form.hostsHint': 'İsteğe bağlı · tam sunucu adları, her satıra bir tane',
    'form.http': 'Bu kaynak için şifrelenmemiş HTTP’ye izin ver',
    'form.httpOrg':
      'Şifrelenmemiş HTTP yayınlarını dahil et (iptv-org yayınlarının büyük bölümü düz HTTP kullanır)',
    'form.lan': 'Bu kaynak için özel LAN adreslerine izin ver',
    'form.certificates': 'Bu kaynağın yayınlarında doğrulanmamış TLS sertifikalarını kabul et',
    'form.trust':
      'Bunları yalnızca güvendiğin sağlayıcılar ve ev ağındaki cihazlar için aç. Doğrulanmamış sertifikalar düz HTTP’den daha güvenli değildir. Geri döngü, bağlantı yerel ve meta veri adresleri her zaman engellenir.',
    'form.trustOrg':
      'iptv-org yayınları çok sayıda genel sunucuda bulunur. Bu yüzden bu kaynak her genel adrese HTTPS ile, HTTP ile ise yalnızca izin verirsen ulaşabilir. Herkese açık yayınlar sık sık süresi dolmuş veya kendinden imzalı sertifika kullanır; bunları yalnızca değiştirilmiş bir yayın senin için sorun olmayacaksa kabul et. Geri döngü, özel, bağlantı yerel ve meta veri adresleri engelli kalır.',
    'form.saving': 'Kaynak kaydediliyor…',
    'form.submit': 'Kaynağı ekle ve içe aktar',
    'form.privacy':
      'Sağlayıcı URL’leri ve üst bilgileri bu cihazda şifrelenir. Yalnızca erişim iznin olan kaynakları ekle.',

    'validation.required': 'Bu alanı doldur.',
    'validation.url': 'https:// veya http:// ile başlayan tam bir adres gir.',
    'validation.country': 'DE gibi iki harf kullan.',
    'validation.hours':
      'iptv-org meta verileri 1 ile 168 saat arasında bir sıklıkla yenilenebilir.',

    'org.method': 'Seçim yöntemi',
    'org.methodPlaylist': 'Resmî oynatma listeleri (ülke, kategori, dil…)',
    'org.methodCatalogue': 'JSON veri kümelerinden özel seçim',
    'org.playlistHelp':
      'iptv-org’un yayımladığı hazır oynatma listelerini indirir. Ülke listeleri kanalın kökenine değil, yayın alanına göredir. Birden çok seçim tek kaynakta birleşir.',
    'org.catalogueHelp':
      'Herkese açık kanal, akış, yayın ve coğrafya veri kümelerini indirir, ardından tek ve değişmez bir kural uygular: ülke modu, kategoriler ve diller VE ile, aynı alandaki değerler VEYA ile birleşir. Yetişkin kanalları, engelli ve kapanmış kanallar ile “Geo-blocked” veya “Not 24/7” etiketli yayınlar varsayılan olarak hariç tutulur.',
    'org.listsLoading': 'iptv-org ülke, kategori ve dil listeleri yükleniyor…',
    'org.listsFailed':
      'iptv-org listeleri yüklenemedi. Kodları doğrudan yaz (örneğin DE, news, deu).',
    'org.pick': 'Ekle…',
    'org.countriesAdd': 'Ülke ekle',
    'org.countriesHint':
      'İsteğe bağlı · countries/{code}.m3u; GB, UK olur; INT ve UNDEFINED özel değerlerdir',
    'org.countriesHintRequired': 'Zorunlu · iki harfli kodlar, GB yerine UK kabul edilir',
    'org.mode': 'Ülke modu',
    'org.modeStrict': 'Doğrudan yayın alanı (ülke, alt bölge, şehir)',
    'org.modeRegions': 'Bölgeler dahil yayın alanı (EU, EUR…)',
    'org.modeOrigin': 'Köken: seçilen ülkelerin kanalları',
    'org.international': 'Dünya geneli ve uluslararası akışları dahil et (r/WW, r/INT)',
    'org.categories': 'Kategoriler',
    'org.categoriesAdd': 'Kategori ekle',
    'org.categoriesHint': 'İsteğe bağlı · categories/{id}.m3u',
    'org.categoriesHintAny': 'İsteğe bağlı · bunlardan herhangi biri',
    'org.languages': 'Diller',
    'org.languagesAdd': 'Dil ekle',
    'org.languagesHint': 'İsteğe bağlı · ISO 639-3 kodlarıyla languages/{code}.m3u',
    'org.languagesHintCodes': 'İsteğe bağlı · deu, tur, eng gibi ISO 639-3 kodları',
    'org.regions': 'Bölgeler',
    'org.regionsAdd': 'Bölge ekle',
    'org.regionsHint': 'İsteğe bağlı · regions/{code}.m3u',
    'org.subdivisions': 'Alt bölgeler',
    'org.subdivisionsHint':
      'İsteğe bağlı · DE-NW veya GB-WLS gibi ISO 3166-2 kodları, yayımlandığı gibi kalır',
    'org.cities': 'Şehirler',
    'org.citiesHint': 'İsteğe bağlı · USNYC gibi şehir kodları',
    'org.files': 'Kaynak listeleri',
    'org.filesHint': 'İsteğe bağlı · us_pluto gibi iptv-org dosya adları',
    'org.master': 'Ana oynatma listesi',
    'org.masterHint': 'İsteğe bağlı · tek büyük liste',
    'org.masterNone': 'Yok',
    'org.masterAll': 'index.m3u · tüm kanallar',
    'org.masterCountry': 'index.country.m3u · ülkeye göre gruplu',
    'org.masterCategory': 'index.category.m3u · kategoriye göre gruplu',
    'org.masterLanguage': 'index.language.m3u · dile göre gruplu',
    'org.playlists': 'İçe aktarılacak listeler: {list}',
    'org.playlistsInvalid': 'Geçersiz: {list}',
    'org.noPlaylists':
      'En az bir ülke, kategori, dil, bölge, alt bölge, şehir, kaynak listesi veya ana liste seç.',
    'org.excludeGeo': '“Geo-blocked” etiketli yayınları hariç tut',
    'org.excludeNot247': '“Not 24/7” etiketli yayınları hariç tut',
    'org.labelsPlaylist':
      'Resmî listelerde bu etiketler kanal adında yer alır, örneğin “[Not 24/7]”. Bu kayıtlar içe aktarılırken atlanır.',
    'org.labelsCatalogue':
      'Etiketler iptv-org yayın kayıtlarından gelir. Etiketsiz başka bir yayını olan kanal listede kalır.',
    'org.excludeAdult': 'Yetişkin (NSFW) kanallarını hariç tut',
    'org.excludeBlocked': 'Engelli listesindeki kanalları hariç tut (DMCA, NSFW)',
    'org.excludeClosed': 'Kapanmış kanalları hariç tut',
    'org.alternatives': 'Her alternatif yayını seçenek olarak koru',
    'org.hints': 'Referrer ve user-agent bilgilerini oynatmaya aktar',
    'org.group': 'Kanalları grupla',
    'org.groupBoth': 'Ülke / Kategori',
    'org.groupCountry': 'Ülke',
    'org.groupCategory': 'Kategori',
    'org.hours': 'Meta veri yenileme aralığı',
    'org.hoursHint': 'Saat · 1 ile 168 arası',
    'org.aliases': 'Ülke takma adları',
    'org.aliasesHint': 'İsteğe bağlı · her satıra GB=UK gibi bir tane',
    'org.api': 'API temel URL’si',
    'org.playlistBase': 'Oynatma listesi temel URL’si',
    'org.baseHint': 'Gelişmiş · {url} için boş bırak',
    'org.errorAliases': 'Ülke takma adlarını her satıra bir tane olacak şekilde GB=UK gibi yaz.',
    'org.errorBase': 'iptv-org temel URL’leri düz HTTPS adresleri olmalı.',
    'org.errorNoPlaylist': 'En az bir resmî iptv-org oynatma listesi seç.',
    'org.errorTooMany': 'Kaynak başına en fazla 32 resmî oynatma listesi seç.',
    'org.errorNoCountry': 'Katalog seçimi için en az bir ülke seç.',
    'org.errorCountryCode': '“{code}” iki harfli bir ülke kodu değil.',
    'org.errorCategoryId': '“{code}” bir kategori kimliği değil.',
    'org.errorLanguageCode': '“{code}” üç harfli bir dil kodu değil.',
    'org.errorRegionCode': '“{code}” geçerli bir bölge kodu değil.',
    'org.errorSubdivisionCode': '“{code}” geçerli bir alt bölge kodu değil.',
    'org.errorCityCode': '“{code}” geçerli bir şehir kodu değil.',
    'org.errorFileName': '“{code}” geçerli bir kaynak listesi adı değil.',

    'player.label': 'Oynatıcı',
    'player.video': 'IPTV video oynatıcısı',
    'player.openingChannel': 'Kanal açılıyor',
    'player.preparing': 'Güvenli oynatma oturumu açılıyor…',
    'player.buffering': 'Arabelleğe alınıyor…',
    'player.reconnecting': 'Yayına yeniden bağlanılıyor…',
    'player.native': 'Yerel oynatıcıda oynatılıyor…',
    'player.nextVariant': '{from}. yayın başlamadı. {to}. yayın deneniyor (toplam {total})…',
    'player.noFullscreen': 'Tam ekran bu WebView’da kullanılamıyor.',
    'player.start': 'Kanalı oynat',
    'player.retry': 'Kanalı yeniden dene',
    'player.tryVariant': '{number}. yayını dene',
    'player.backToChannels': 'Kanallara dön',
    'player.back': 'Geri',
    'player.live': 'CANLI',
    'player.controls': 'Oynatma denetimleri',
    'player.position': 'Konum',
    'player.play': 'Oynat',
    'player.pause': 'Duraklat',
    'player.rewind': '10 saniye geri',
    'player.forward': '10 saniye ileri',
    'player.goLive': 'Canlıya geç',
    'player.mute': 'Sesi kapat',
    'player.unmute': 'Sesi aç',
    'player.volume': 'Ses düzeyi',
    'player.time': '{current} / {total}',
    'player.behind': 'Canlının {time} gerisinde',
    'player.atLive': 'Canlı',
    'player.stream': 'Yayın',
    'player.variant': 'Yayın seçeneği',
    'player.variantOption': '{number} / {total}',
    'player.audio': 'Ses',
    'player.audioTrack': 'Ses parçası',
    'player.audioNumber': 'Ses {number}',
    'player.subtitles': 'Altyazılar',
    'player.subtitlesNumber': 'Altyazı {number}',
    'player.subtitlesOff': 'Kapalı',
    'player.fullscreen': 'Tam ekran',
    'player.exitFullscreen': 'Tam ekrandan çık',

    'playback.codec':
      'Bu cihaz yayının kodunu çözemiyor (codec veya kapsayıcı desteklenmiyor). Başka bir yayın seçeneğini veya kanalı dene.',
    'playback.format':
      'Bu cihazın oynatıcısı yayın biçimini desteklemiyor. Başka bir yayın seçeneğini veya kanalı dene.',
    'playback.lost':
      'Yayın bağlantısı koptu veya reddedildi. Yeniden dene ya da başka bir yayın seçeneğine geç.',
    'playback.policy':
      'Kaynağın ağ kuralları bir yayın adresini engelledi. Kaynağın HTTP ve sertifika ayarlarını kontrol et.',
    'playback.protected':
      'Bu yayın korumalı (DRM) ve burada oynatılamaz. Başka bir yayın seçeneğini veya kanalı dene.',
    'playback.tooLarge': 'Bu yayının oynatma listesi, oynatıcının boyut sınırını aşıyor.',
    'playback.stopped':
      'Oynatma beklenmedik şekilde durdu. Yeniden dene ya da başka bir yayın seçeneğine geç.',
    'playback.gesture': 'Bu kanalı başlatmak için Oynat’a bas.',
    'playback.notStarted': 'Bu cihaz yayını başlatamadı. Başka bir yayın seçeneğini dene.',
    'playback.notResumed': 'Yayın sürdürülemedi. Kanalı yeniden dene.',
    'playback.noMpegts': 'MPEG-TS oynatma bu sistemin WebView bileşeninde kullanılamıyor.',
    'playback.noHls': 'HLS oynatma bu sistemin WebView bileşeninde kullanılamıyor.',

    'native.retry': 'Yeniden dene',
    'native.close': 'Oynatıcıyı kapat',
    'native.ended': 'Canlı yayın sona erdi.',
    'native.lost': 'Yayın bağlantısı koptu veya reddedildi.',
    'native.format': 'Bu cihaz bu yayın biçimini desteklemiyor.',
    'native.codec': 'Bu cihaz bu yayının kodunu çözemiyor.',
    'native.audio': 'Bu cihaz bu yayının sesini oynatamıyor.',
    'native.drm': 'Bu yayın korumalı (DRM) ve burada oynatılamaz.',
    'native.stopped': 'Oynatma beklenmedik şekilde durdu.',

    'menu.about': 'IPTV Hakkında',
    'menu.services': 'Servisler',
    'menu.hide': 'IPTV’yi Gizle',
    'menu.hideOthers': 'Diğerlerini Gizle',
    'menu.quit': 'IPTV’den Çık',
    'menu.file': 'Dosya',
    'menu.closeWindow': 'Pencereyi Kapat',
    'menu.edit': 'Düzen',
    'menu.undo': 'Geri Al',
    'menu.redo': 'Yinele',
    'menu.cut': 'Kes',
    'menu.copy': 'Kopyala',
    'menu.paste': 'Yapıştır',
    'menu.selectAll': 'Tümünü Seç',
    'menu.view': 'Görüntü',
    'menu.fullscreen': 'Tam Ekranı Aç/Kapat',
    'menu.window': 'Pencere',
    'menu.minimize': 'Küçült',
    'menu.zoom': 'Büyüt/Küçült',
    'menu.help': 'Yardım',

    'error.internal': 'İşlem tamamlanamadı. Yeniden dene.',
    'error.contract': 'Uygulama uyumsuz bir yanıt döndürdü.',
    'error.runtime': 'IPTV’yi bağımsız bir web sitesi olarak değil, Tauri uygulamasıyla başlat.',
    'error.preview':
      'Bu salt okunur bir önizleme. İçe aktarma, depolama ve oynatma için Tauri uygulamasını başlat.',
  },
  native: {
    'The local key store is damaged or unreadable.':
      'Yerel anahtar deposu hasarlı veya okunamıyor.',
    'The source is not available. Check its URL, connection and approved CDN hosts.':
      'Kaynağa ulaşılamıyor. URL’sini, bağlantını ve onaylı CDN sunucularını kontrol et.',
    'This network address or redirect is not permitted by the source policy.':
      'Kaynağın kuralları bu ağ adresine veya yönlendirmeye izin vermiyor.',
    'The configured resource limit was exceeded.': 'Ayarlanan kaynak sınırı aşıldı.',
    'The operation was cancelled.': 'İşlem iptal edildi.',
    'Another import is already active for this source.':
      'Bu kaynak için zaten başka bir içe aktarma sürüyor.',
    'The catalogue changed. Reload this window of results.':
      'Katalog değişti. Bu sonuçları yeniden yükle.',
    'The requested item is no longer available.': 'İstenen öğe artık mevcut değil.',
    'This stream format is not supported by this player.':
      'Bu oynatıcı bu yayın biçimini desteklemiyor.',
    'Local storage could not complete the operation.': 'Yerel depolama işlemi tamamlayamadı.',
    'The native player could not start.': 'Yerel oynatıcı başlatılamadı.',
    'The stream did not respond or refused the request. It may be offline, geo-blocked or need another variant.':
      'Yayın yanıt vermedi veya isteği reddetti. Çevrimdışı ya da bölgeye göre engelli olabilir veya başka bir seçenek gerekebilir.',
    "A stream address was blocked by this source's network policy (unencrypted HTTP, an unverified certificate, a private address or an unsupported redirect). Adjust the source's permissions if its streams need them.":
      'Kaynağın ağ kuralları bir yayın adresini engelledi (şifrelenmemiş HTTP, doğrulanmamış sertifika, özel adres veya desteklenmeyen yönlendirme). Yayınları gerektiriyorsa kaynağın izinlerini değiştir.',
    'The database was created by an unsupported application version.':
      'Veritabanı, desteklenmeyen bir uygulama sürümüyle oluşturulmuş.',
    'Invalid identifier.': 'Geçersiz tanımlayıcı.',
    'Invalid country filter.': 'Geçersiz ülke filtresi.',
    'An EPG override requires both feed and channel IDs.':
      'Elle EPG eşleştirmesi için hem akış hem kanal kimliği gerekir.',
    'A channel has more than 32 stream variants; use unique names or TVG IDs.':
      'Bir kanalın 32’den fazla yayın seçeneği var. Benzersiz adlar veya TVG kimlikleri kullan.',
    'A source URL is invalid.': 'Kaynak URL’lerinden biri geçersiz.',
    'CDN hosts must be exact hostnames, without paths or ports.':
      'CDN sunucuları, yol veya bağlantı noktası içermeyen tam sunucu adları olmalı.',
    'Use token-based URLs rather than URL user-info credentials.':
      'URL içinde kullanıcı bilgisi yerine belirteç içeren URL’ler kullan.',
    'Use a source name and at most four EPG URLs.':
      'Bir kaynak adı ve en fazla dört EPG URL’si kullan.',
    'The default country must be a two-letter country code.':
      'Varsayılan ülke iki harfli bir ülke kodu olmalı.',
    'iptv-org sources use public hosts only; LAN access and CDN lists do not apply.':
      'iptv-org kaynakları yalnızca genel sunucuları kullanır. LAN erişimi ve CDN listeleri burada geçerli değildir.',
    'Playlist input was interrupted or too large.':
      'Oynatma listesinin aktarımı kesildi veya liste çok büyük.',
    'Playlists must be UTF-8.': 'Oynatma listeleri UTF-8 olmalı.',
    'A playlist must start with #EXTM3U.': 'Oynatma listesi #EXTM3U ile başlamalı.',
    'This is a media manifest, not a channel catalogue.':
      'Bu bir medya bildirimi, kanal kataloğu değil.',
    'A playlist entry has no stream URL.': 'Oynatma listesindeki bir kaydın yayın URL’si yok.',
    'An EXTINF entry has no channel name.': 'Bir EXTINF kaydının kanal adı yok.',
    'A channel name is empty or too long.': 'Bir kanal adı boş veya çok uzun.',
    'Invalid tvg-shift.': 'Geçersiz tvg-shift değeri.',
    'tvg-shift must be within 24 hours.': 'tvg-shift 24 saat içinde olmalı.',
    'A stream URL has no EXTINF metadata.': 'Bir yayın URL’sinin EXTINF bilgisi yok.',
    'A channel has an invalid stream URL.': 'Bir kanalın yayın URL’si geçersiz.',
    'The playlist is empty or incomplete; the previous catalogue was preserved.':
      'Oynatma listesi boş veya eksik. Önceki katalog korundu.',
    'Unsafe provider header.': 'Güvenli olmayan sağlayıcı üst bilgisi.',
    'Unterminated playlist attribute.': 'Oynatma listesindeki bir öznitelik kapatılmamış.',
    'The XMLTV document is malformed or exceeds a limit.':
      'XMLTV belgesi bozuk veya bir sınırı aşıyor.',
    'Invalid XML encoding.': 'Geçersiz XML kodlaması.',
    'XMLTV must use UTF-8.': 'XMLTV, UTF-8 kullanmalı.',
    'XML document types and external entities are not accepted.':
      'XML belge türleri ve dış varlıklar kabul edilmez.',
    'XMLTV needs one tv root element.': 'XMLTV’de tek bir “tv” kök öğesi olmalı.',
    'Invalid XMLTV attributes.': 'Geçersiz XMLTV öznitelikleri.',
    'Invalid XMLTV attribute text.': 'Geçersiz XMLTV öznitelik metni.',
    'An EPG channel has no ID.': 'Bir EPG kanalının kimliği yok.',
    'A programme has no channel ID.': 'Bir programın kanal kimliği yok.',
    'A programme has no start time.': 'Bir programın başlangıç saati yok.',
    'A programme has no stop time; an explicit end is required.':
      'Bir programın bitiş saati yok. Bitiş açıkça belirtilmeli.',
    'Invalid programme interval.': 'Geçersiz program zaman aralığı.',
    'Unknown XML entities are not allowed.': 'Bilinmeyen XML varlıklarına izin verilmez.',
    'Invalid XMLTV nesting.': 'Geçersiz XMLTV iç içe yapısı.',
    'The XMLTV feed contains no valid channels.': 'XMLTV akışında geçerli kanal yok.',
    'Invalid XMLTV timestamp.': 'Geçersiz XMLTV zaman damgası.',
    'XMLTV timestamps require second precision and a numeric UTC offset.':
      'XMLTV zaman damgaları saniye ve sayısal bir UTC farkı içermeli.',
    'Invalid HLS manifest.': 'Geçersiz HLS bildirimi.',
    'Invalid HLS URI attribute.': 'Geçersiz HLS URI özniteliği.',
    'Invalid DASH manifest.': 'Geçersiz DASH bildirimi.',
    'Invalid DASH XML.': 'Geçersiz DASH XML’i.',
    'Refresh iptv-org metadata between every hour and every week.':
      'iptv-org meta verileri saatlik ile haftalık arasında bir sıklıkla yenilenebilir.',
    'Country selections must be two-letter country codes.':
      'Ülke seçimleri iki harfli ülke kodları olmalı.',
    'Country aliases map one two-letter code to another.':
      'Ülke takma adları iki harfli bir kodu başka bir kodla eşleştirir.',
    'Category IDs are lowercase slugs such as news.':
      'Kategori kimlikleri, news gibi küçük harfli kısa adlardır.',
    'Languages use three-letter ISO 639-3 codes such as deu.':
      'Diller, deu gibi üç harfli ISO 639-3 kodları kullanır.',
    'Group the playlist by distinct dimensions.':
      'Oynatma listesini birbirinden farklı ölçütlere göre grupla.',
    'Select at least one official iptv-org playlist.':
      'En az bir resmî iptv-org oynatma listesi seç.',
    'Select at least one country for an iptv-org catalogue selection.':
      'iptv-org katalog seçimi için en az bir ülke seç.',
    'The iptv-org base URL is invalid.': 'iptv-org temel URL’si geçersiz.',
    'iptv-org base URLs must be plain HTTPS origins, optionally with a path.':
      'iptv-org temel URL’leri düz HTTPS adresleri olmalı; yol eklenebilir.',
    'Master playlists do not take a code.': 'Ana oynatma listeleri kod almaz.',
    'Use a two-letter country code, INT or UNDEFINED for country playlists.':
      'Ülke listeleri için iki harfli bir ülke kodu, INT veya UNDEFINED kullan.',
    'Region codes are short identifiers such as EUR.':
      'Bölge kodları EUR gibi kısa tanımlayıcılardır.',
    'Subdivisions use ISO 3166-2 codes such as DE-NW.':
      'Alt bölgeler DE-NW gibi ISO 3166-2 kodları kullanır.',
    'City codes are identifiers such as USNYC.': 'Şehir kodları USNYC gibi tanımlayıcılardır.',
    'Source playlists are named like us_pluto.': 'Kaynak listeleri us_pluto gibi adlandırılır.',
    'The iptv-org data is malformed or exceeds a limit.':
      'iptv-org verileri bozuk veya bir sınırı aşıyor.',
    'Unknown or missing country selection; check the iptv-org country list.':
      'Ülke seçimi eksik veya bilinmiyor. iptv-org ülke listesini kontrol et.',
    "Every stream in the selected playlists was excluded by this source's address policy or label filters; allow HTTP or relax the filters and refresh.":
      'Kaynağın adres kuralları veya etiket filtreleri, seçilen listelerdeki tüm yayınları hariç tuttu. HTTP’ye izin ver veya filtreleri gevşet, ardından yenile.',
    'The selected iptv-org playlists contain no channels; the previous catalogue was preserved.':
      'Seçilen iptv-org oynatma listelerinde kanal yok. Önceki katalog korundu.',
    'No iptv-org streams match this selection; the previous catalogue was preserved.':
      'Bu seçime uyan iptv-org yayını yok. Önceki katalog korundu.',
  },
};
