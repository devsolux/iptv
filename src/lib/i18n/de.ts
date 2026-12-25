import type { Translation } from './catalog.ts';

export const de: Translation = {
  messages: {
    'app.opening': 'IPTV wird geöffnet …',
    'app.crashed':
      'In der Oberfläche ist ein unerwarteter Fehler aufgetreten. Dein gespeicherter Katalog wurde nicht zurückgesetzt.',

    'exit.title': 'IPTV schließen?',
    'exit.message':
      'Dein Katalog ist lokal gespeichert. Laufende Importe werden beendet und lassen sich beim nächsten Mal neu starten.',
    'exit.preview': 'Schließe diesen Browser-Tab, um die Entwicklungsvorschau zu verlassen.',
    'exit.stay': 'Weiter ansehen',
    'exit.close': 'IPTV schließen',

    'nav.label': 'Hauptnavigation',
    'nav.channels': 'Live-TV',
    'nav.guide': 'TV-Programm',
    'nav.countries': 'Länder',
    'nav.favorites': 'Favoriten',
    'nav.sources': 'Quellen',
    'nav.settings': 'Einstellungen',

    'shell.local': 'Lokale Bibliothek',
    'shell.library': 'DEINE BIBLIOTHEK',
    'shell.tagline': 'FÜR DEINEN BILDSCHIRM',
    'shell.yourChannels': 'Deine Sender.',
    'shell.yourGuide': 'Dein Programm.',
    'shell.explore': 'Mit den Pfeiltasten umsehen.',
    'shell.watch': 'Mit Enter ansehen.',
    'shell.preview':
      'Entwicklungsvorschau · {channels} künstliche Sender · Native Importe und Wiedergabe sind deaktiviert.',

    'settings.title': 'Einstellungen',
    'settings.language': 'Sprache',
    'settings.automatic': 'Automatisch',
    'settings.current': 'Derzeit {language}',
    'settings.hint': 'Automatisch verwendet die erste Sprache deines Geräts, die IPTV unterstützt.',
    'settings.saveFailed':
      'Deine Sprache konnte nicht gespeichert werden und bleibt nur aktiv, bis du IPTV schließt.',

    'common.loading': 'Deine Bibliothek wird geladen …',
    'common.retry': 'Erneut versuchen',
    'common.closeDialog': 'Dialog schließen',
    'common.manageSources': 'Quellen verwalten',
    'common.pageActions': 'Seitenaktionen',

    'filters.label': 'Senderfilter',
    'filters.search': 'Sender suchen',
    'filters.searchPlaceholder': 'Durchsuche deine Sender',
    'filters.source': 'Quelle',
    'filters.allSources': 'Alle Quellen',
    'filters.group': 'Gruppe',
    'filters.allGroups': 'Alle Gruppen',

    'channels.eyebrow': 'FINDE ETWAS GUTES',
    'channels.count': {
      one: '{count} Sender in deiner Bibliothek',
      other: '{count} Sender in deiner Bibliothek',
    },
    'channels.waiting': 'Hier wartet dein nächster Sender.',
    'channels.reload': 'Katalog neu laden',
    'channels.actions': 'Senderaktionen',
    'channels.empty': 'Hier beginnt deine Bibliothek.',
    'channels.emptyHint':
      'Füge eine M3U-Quelle hinzu oder setze deine Filter zurück, um Sender zu finden.',
    'channels.grid': 'Senderübersicht',
    'channels.play': '{name} abspielen',
    'channels.withGuide': 'PROGRAMM',
    'channels.withoutGuide': 'SENDER',
    'channels.hintExplore': 'Pfeiltasten zum Umsehen',
    'channels.hintWatch': 'Enter zum Ansehen',
    'channels.hintActions': 'Menü / M für Aktionen',
    'channels.hintBack': 'Zurück zum Verlassen',
    'channels.variants': { one: '{count} Stream-Variante', other: '{count} Stream-Varianten' },
    'channels.guideMatched': 'Programm zugeordnet',
    'channels.guideMissing': 'Kein Programm zugeordnet',
    'channels.watch': 'Sender ansehen',

    'favorites.eyebrow': 'DEINE AUSWAHL',
    'favorites.empty': 'Behalte deine Favoriten griffbereit.',
    'favorites.emptyHint':
      'Speichere über „Senderaktionen“ die Sender, die du am häufigsten siehst.',
    'favorites.add': 'Zu Favoriten hinzufügen',
    'favorites.remove': 'Aus Favoriten entfernen',

    'guide.eyebrow': 'PLANE DEINEN FERNSEHABEND',
    'guide.timezone': '{date} · Zeiten in der Zeitzone deines Geräts',
    'guide.window': 'Zeitfenster des Programms',
    'guide.previous': 'Drei Stunden zurück',
    'guide.now': 'Jetzt',
    'guide.next': 'Drei Stunden vor',
    'guide.opening': 'Das Programm wird geöffnet …',
    'guide.empty': 'Hier erscheint dein Programm.',
    'guide.emptyHint':
      'Füge unter „Quellen“ eine Playlist und einen XMLTV-Feed hinzu oder setze deine Senderfilter zurück.',
    'guide.channel': 'SENDER',
    'guide.loading': 'Programm wird geladen …',
    'guide.noData': 'Keine Programmdaten · Live ansehen',
    'guide.programme': '{title}, {time}. {channel} live ansehen.',
    'guide.range': '{start} – {end}',
    'guide.untitled': 'Sendung ohne Titel',
    'guide.explore': 'Entdecke dein TV-Programm',
    'guide.help':
      'Mit „Hoch“ und „Runter“ behältst du die gewählte Zeit bei. Mit „Links“ und „Rechts“ wechselst du die Sendung. Enter zeigt den Sender live.',

    'countries.eyebrow': 'EINE WELT VOLLER SENDER',
    'countries.hint': 'Entdecke die Länder, die in deinen Quellen vorkommen.',
    'countries.search': 'Länder suchen',
    'countries.searchPlaceholder': 'Finde ein Land',
    'countries.count': { one: '{count} Sender', other: '{count} Sender' },
    'countries.noMatch': 'Kein passendes Land gefunden.',
    'countries.empty': 'Füge deiner Quelle ein Land hinzu.',
    'countries.emptyHint':
      'Länder stammen aus M3U-Länderangaben, aus einer iptv-org-Auswahl oder aus dem Standardland einer Quelle.',

    'sources.eyebrow': 'GANZ NACH DEINEM GESCHMACK',
    'sources.hint': 'Nutze deine eigenen Playlists. Behalte die Kontrolle über deine Bibliothek.',
    'sources.empty': 'Ein neuer Anfang.',
    'sources.emptyHint':
      'Füge die M3U-URL eines Anbieters oder eine iptv-org-Auswahl hinzu, auf Wunsch auch ein XMLTV-Programm. IPTV enthält keine Sender und keine Konten.',
    'sources.kindPlaylist': 'M3U-Playlist',
    'sources.withGuide': 'Programm eingerichtet',
    'sources.withoutGuide': 'Kein Programm eingerichtet',
    'sources.updated': 'Aktualisiert: {date}',
    'sources.neverUpdated': 'Noch kein erfolgreicher Import',
    'sources.importing': 'Import läuft',
    'sources.progress': {
      one: '{phase} · {count} Eintrag',
      other: '{phase} · {count} Einträge',
    },
    'sources.unchanged': 'Der bisherige Katalog ist unverändert.',
    'sources.cancelled': 'Import abgebrochen. Der bisherige Katalog ist unverändert.',
    'sources.cancel': 'Import abbrechen',
    'sources.refresh': 'Aktualisieren',
    'sources.remove': 'Entfernen',
    'sources.removeTitle': '{name} entfernen?',
    'sources.removeMessage':
      'Damit werden die lokalen Sender, das Programm und die zugehörigen Favoriten entfernt. Die Playlist des Anbieters bleibt unverändert.',
    'sources.keep': 'Quelle behalten',
    'sources.removeConfirm': 'Quelle entfernen',
    'sources.notesTitle': 'Für eine zuverlässige Bibliothek',
    'sources.notesImports':
      'Importe laufen außerhalb der Oberfläche. Änderungen an Playlist und Programm werden erst nach einem erfolgreichen Import gemeinsam sichtbar. Quellen werden etwa alle sechs Stunden aktualisiert, solange IPTV läuft.',
    'sources.notesGuide':
      'Programm-Feeds werden in der eingegebenen Reihenfolge verarbeitet. Exakte TVG-IDs haben Vorrang; mehrdeutige Namenstreffer bleiben ohne Zuordnung.',
    'sources.notesOrg':
      'iptv-org-Quellen importieren entweder die offiziellen fertigen Playlists oder eine lokale Auswahl aus den öffentlichen JSON-Datensätzen. Die Sender-IDs folgen dem Schema ChannelId@FeedId, sodass du ein passendes XMLTV-Programm wie bei jeder anderen Quelle zuordnen kannst.',
    'phase.waiting': 'Wartet',
    'phase.playlist': 'Playlist wird gelesen',
    'phase.metadata': 'iptv-org-Daten werden geladen',
    'phase.selection': 'Sender werden ausgewählt',
    'phase.epg': 'Programm wird gelesen',
    'phase.activating': 'Katalog wird gespeichert',
    'phase.ready': 'Fertig',

    'form.eyebrow': 'ERWEITERE DEINE BIBLIOTHEK',
    'form.title': 'Neue Quelle',
    'form.type': 'Art der Quelle',
    'form.typePlaylist': 'Eigene M3U-Playlist',
    'form.typeOrg': 'Öffentlicher Katalog von iptv-org',
    'form.name': 'Name der Quelle',
    'form.namePlaceholder': 'Meine Wohnzimmer-Playlist',
    'form.namePlaceholderOrg': 'iptv-org · Deutschland',
    'form.playlist': 'URL der M3U-Playlist',
    'form.guides': 'URLs der XMLTV-Programme',
    'form.guidesHint': 'Optional · eine pro Zeile, höchstens vier',
    'form.country': 'Standardland',
    'form.countryHint': 'Optional · zwei Buchstaben, zum Beispiel DE oder TR',
    'form.hosts': 'Freigegebene CDN-Hosts',
    'form.hostsHint': 'Optional · exakte Hostnamen, einer pro Zeile',
    'form.http': 'Unverschlüsseltes HTTP für diese Quelle erlauben',
    'form.httpOrg':
      'Unverschlüsselte HTTP-Streams einbeziehen (viele iptv-org-Streams nutzen einfaches HTTP)',
    'form.lan': 'Private LAN-Adressen für diese Quelle erlauben',
    'form.certificates': 'Ungeprüfte TLS-Zertifikate für die Streams dieser Quelle akzeptieren',
    'form.trust':
      'Aktiviere dies nur für Anbieter und Geräte im Heimnetz, denen du vertraust. Ungeprüfte Zertifikate sind nicht sicherer als einfaches HTTP. Loopback-, Link-Local- und Metadaten-Adressen sind immer gesperrt.',
    'form.trustOrg':
      'iptv-org-Streams liegen auf vielen öffentlichen Hosts. Deshalb darf diese Quelle jede öffentliche Adresse über HTTPS erreichen, über HTTP nur, wenn du es aktivierst. Öffentliche Streams nutzen oft abgelaufene oder selbst signierte Zertifikate; akzeptiere sie nur, wenn ein veränderter Stream für dich kein Problem wäre. Loopback-, private, Link-Local- und Metadaten-Adressen bleiben gesperrt.',
    'form.saving': 'Quelle wird gespeichert …',
    'form.submit': 'Quelle hinzufügen und importieren',
    'form.privacy':
      'URLs und Header der Anbieter werden lokal verschlüsselt. Füge nur Quellen hinzu, auf die du zugreifen darfst.',

    'validation.required': 'Fülle dieses Feld aus.',
    'validation.url': 'Gib eine vollständige Adresse ein, die mit https:// oder http:// beginnt.',
    'validation.country': 'Verwende zwei Buchstaben, zum Beispiel DE.',
    'validation.hours': 'Die iptv-org-Metadaten lassen sich alle 1 bis 168 Stunden aktualisieren.',

    'org.method': 'Art der Auswahl',
    'org.methodPlaylist': 'Offizielle Playlists (Land, Kategorie, Sprache …)',
    'org.methodCatalogue': 'Eigene Auswahl aus den JSON-Datensätzen',
    'org.playlistHelp':
      'Lädt die fertigen Playlists, die iptv-org veröffentlicht. Länder-Playlists richten sich nach dem Sendegebiet, nicht nach der Herkunft der Sender. Mehrere Auswahlen werden zu einer Quelle zusammengeführt.',
    'org.catalogueHelp':
      'Lädt die öffentlichen Datensätze zu Sendern, Feeds, Streams und Regionen und wendet dann eine feste Regel an: Ländermodus, Kategorien und Sprachen werden mit UND verknüpft, Werte innerhalb eines Feldes mit ODER. Sender für Erwachsene, gesperrte und eingestellte Sender sowie Streams mit der Kennzeichnung „Geo-blocked“ oder „Not 24/7“ sind standardmäßig ausgeschlossen.',
    'org.listsLoading': 'Die Länder-, Kategorie- und Sprachlisten von iptv-org werden geladen …',
    'org.listsFailed':
      'Die Listen von iptv-org konnten nicht geladen werden. Gib die Codes direkt ein (zum Beispiel DE, news, deu).',
    'org.pick': 'Hinzufügen …',
    'org.countriesAdd': 'Länder hinzufügen',
    'org.countriesHint':
      'Optional · countries/{code}.m3u; GB wird zu UK, INT und UNDEFINED sind Sonderfälle',
    'org.countriesHintRequired':
      'Erforderlich · Codes aus zwei Buchstaben, GB wird als UK akzeptiert',
    'org.mode': 'Ländermodus',
    'org.modeStrict': 'Direktes Sendegebiet (Land, Landesteil, Stadt)',
    'org.modeRegions': 'Sendegebiet mit Regionen (EU, EUR …)',
    'org.modeOrigin': 'Herkunft: Sender aus den gewählten Ländern',
    'org.international': 'Weltweite und internationale Feeds einbeziehen (r/WW, r/INT)',
    'org.categories': 'Kategorien',
    'org.categoriesAdd': 'Kategorien hinzufügen',
    'org.categoriesHint': 'Optional · categories/{id}.m3u',
    'org.categoriesHintAny': 'Optional · eine davon genügt',
    'org.languages': 'Sprachen',
    'org.languagesAdd': 'Sprachen hinzufügen',
    'org.languagesHint': 'Optional · languages/{code}.m3u mit ISO-639-3-Codes',
    'org.languagesHintCodes': 'Optional · ISO-639-3-Codes wie deu, tur, eng',
    'org.regions': 'Regionen',
    'org.regionsAdd': 'Regionen hinzufügen',
    'org.regionsHint': 'Optional · regions/{code}.m3u',
    'org.subdivisions': 'Landesteile',
    'org.subdivisionsHint':
      'Optional · ISO-3166-2-Codes wie DE-NW oder GB-WLS, unverändert übernommen',
    'org.cities': 'Städte',
    'org.citiesHint': 'Optional · Stadtcodes wie USNYC',
    'org.files': 'Quell-Playlists',
    'org.filesHint': 'Optional · Dateinamen von iptv-org wie us_pluto',
    'org.master': 'Gesamt-Playlist',
    'org.masterHint': 'Optional · eine große Playlist',
    'org.masterNone': 'Keine',
    'org.masterAll': 'index.m3u · alle Sender',
    'org.masterCountry': 'index.country.m3u · nach Land gruppiert',
    'org.masterCategory': 'index.category.m3u · nach Kategorie gruppiert',
    'org.masterLanguage': 'index.language.m3u · nach Sprache gruppiert',
    'org.playlists': 'Zu importierende Playlists: {list}',
    'org.playlistsInvalid': 'Ungültig: {list}',
    'org.noPlaylists':
      'Wähle mindestens ein Land, eine Kategorie, eine Sprache, eine Region, einen Landesteil, eine Stadt, eine Quell- oder eine Gesamt-Playlist.',
    'org.excludeGeo': 'Streams mit der Kennzeichnung „Geo-blocked“ ausschließen',
    'org.excludeNot247': 'Streams mit der Kennzeichnung „Not 24/7“ ausschließen',
    'org.labelsPlaylist':
      'Offizielle Playlists tragen diese Kennzeichnungen im Sendernamen, zum Beispiel „[Not 24/7]“. Solche Einträge werden beim Import übersprungen.',
    'org.labelsCatalogue':
      'Die Kennzeichnungen stammen aus den Stream-Daten von iptv-org. Ein Sender bleibt erhalten, wenn ein anderer seiner Streams keine Kennzeichnung hat.',
    'org.excludeAdult': 'Sender für Erwachsene (NSFW) ausschließen',
    'org.excludeBlocked': 'Gesperrte Sender (DMCA, NSFW) ausschließen',
    'org.excludeClosed': 'Eingestellte Sender ausschließen',
    'org.alternatives': 'Jeden alternativen Stream als Variante behalten',
    'org.hints': 'Referrer- und User-Agent-Angaben an die Wiedergabe weitergeben',
    'org.group': 'Sender gruppieren nach',
    'org.groupBoth': 'Land / Kategorie',
    'org.groupCountry': 'Land',
    'org.groupCategory': 'Kategorie',
    'org.hours': 'Metadaten aktualisieren alle',
    'org.hoursHint': 'Stunden · 1 bis 168',
    'org.aliases': 'Länder-Aliasse',
    'org.aliasesHint': 'Optional · pro Zeile eine Angabe wie GB=UK',
    'org.api': 'Basis-URL der API',
    'org.playlistBase': 'Basis-URL der Playlists',
    'org.baseHint': 'Erweitert · leer lassen für {url}',
    'org.errorAliases': 'Gib Länder-Aliasse einzeln pro Zeile an, zum Beispiel GB=UK.',
    'org.errorBase': 'Basis-URLs von iptv-org müssen einfache HTTPS-Adressen sein.',
    'org.errorNoPlaylist': 'Wähle mindestens eine offizielle iptv-org-Playlist aus.',
    'org.errorTooMany': 'Wähle höchstens 32 offizielle Playlists pro Quelle aus.',
    'org.errorNoCountry': 'Wähle mindestens ein Land für die Auswahl aus dem Katalog.',
    'org.errorCountryCode': '„{code}“ ist kein Ländercode aus zwei Buchstaben.',
    'org.errorCategoryId': '„{code}“ ist keine Kategorie-ID.',
    'org.errorLanguageCode': '„{code}“ ist kein Sprachcode aus drei Buchstaben.',
    'org.errorRegionCode': '„{code}“ ist kein gültiger Regionscode.',
    'org.errorSubdivisionCode': '„{code}“ ist kein gültiger Code für einen Landesteil.',
    'org.errorCityCode': '„{code}“ ist kein gültiger Stadtcode.',
    'org.errorFileName': '„{code}“ ist kein gültiger Name einer Quell-Playlist.',

    'player.label': 'Player',
    'player.video': 'IPTV-Videoplayer',
    'player.openingChannel': 'Sender wird geöffnet',
    'player.preparing': 'Sichere Wiedergabe wird vorbereitet …',
    'player.buffering': 'Wird gepuffert …',
    'player.reconnecting': 'Verbindung zum Stream wird wiederhergestellt …',
    'player.native': 'Wiedergabe im nativen Player …',
    'player.nextVariant':
      'Stream {from} ist nicht gestartet. Stream {to} von {total} wird versucht …',
    'player.noFullscreen': 'Vollbild ist in dieser WebView nicht verfügbar.',
    'player.start': 'Sender abspielen',
    'player.retry': 'Sender erneut versuchen',
    'player.tryVariant': 'Stream {number} versuchen',
    'player.backToChannels': 'Zurück zu den Sendern',
    'player.back': 'Zurück',
    'player.liveTv': 'LIVE-TV',
    'player.watching': 'DU SIEHST GERADE',
    'player.live': 'LIVE',
    'player.controls': 'Wiedergabesteuerung',
    'player.position': 'Position',
    'player.play': 'Abspielen',
    'player.pause': 'Pause',
    'player.rewind': '10 Sekunden zurück',
    'player.forward': '10 Sekunden vor',
    'player.goLive': 'Zu live',
    'player.mute': 'Stummschalten',
    'player.unmute': 'Ton einschalten',
    'player.volume': 'Lautstärke',
    'player.time': '{current} / {total}',
    'player.behind': '{time} hinter live',
    'player.atLive': 'Live',
    'player.stream': 'Stream',
    'player.variant': 'Stream-Variante',
    'player.variantOption': '{number} von {total}',
    'player.audio': 'Ton',
    'player.audioTrack': 'Tonspur',
    'player.audioNumber': 'Tonspur {number}',
    'player.subtitles': 'Untertitel',
    'player.subtitlesNumber': 'Untertitel {number}',
    'player.subtitlesOff': 'Aus',
    'player.fullscreen': 'Vollbild',
    'player.exitFullscreen': 'Vollbild beenden',

    'playback.codec':
      'Dieses Gerät kann den Stream nicht decodieren (Codec oder Container nicht unterstützt). Versuche eine andere Stream-Variante oder einen anderen Sender.',
    'playback.format':
      'Der Player dieses Geräts unterstützt das Format dieses Streams nicht. Versuche eine andere Stream-Variante oder einen anderen Sender.',
    'playback.lost':
      'Die Verbindung zum Stream wurde unterbrochen oder abgelehnt. Versuche es erneut oder nimm eine andere Stream-Variante.',
    'playback.policy':
      'Die Netzwerkregeln dieser Quelle haben eine Stream-Adresse gesperrt. Prüfe die HTTP- und Zertifikatseinstellungen der Quelle.',
    'playback.protected':
      'Dieser Stream ist geschützt (DRM) und kann hier nicht abgespielt werden. Versuche eine andere Stream-Variante oder einen anderen Sender.',
    'playback.tooLarge': 'Die Playlist dieses Streams überschreitet die Größengrenze des Players.',
    'playback.stopped':
      'Die Wiedergabe wurde unerwartet beendet. Versuche es erneut oder nimm eine andere Stream-Variante.',
    'playback.gesture': 'Drücke auf „Abspielen“, um diesen Sender zu starten.',
    'playback.notStarted':
      'Dieses Gerät konnte den Stream nicht starten. Versuche eine andere Stream-Variante.',
    'playback.notResumed':
      'Der Stream konnte nicht fortgesetzt werden. Versuche den Sender erneut.',
    'playback.noMpegts': 'MPEG-TS-Wiedergabe ist in der WebView dieses Systems nicht verfügbar.',
    'playback.noHls': 'HLS-Wiedergabe ist in der WebView dieses Systems nicht verfügbar.',

    'native.retry': 'Erneut versuchen',
    'native.close': 'Player schließen',
    'native.ended': 'Der Livestream ist beendet.',
    'native.lost': 'Die Verbindung zum Stream wurde unterbrochen oder abgelehnt.',
    'native.format': 'Dieses Gerät unterstützt das Format dieses Streams nicht.',
    'native.codec': 'Dieses Gerät kann diesen Stream nicht decodieren.',
    'native.audio': 'Dieses Gerät kann den Ton dieses Streams nicht abspielen.',
    'native.drm': 'Dieser Stream ist geschützt (DRM) und kann hier nicht abgespielt werden.',
    'native.stopped': 'Die Wiedergabe wurde unerwartet beendet.',

    'menu.about': 'Über IPTV',
    'menu.services': 'Dienste',
    'menu.hide': 'IPTV ausblenden',
    'menu.hideOthers': 'Andere ausblenden',
    'menu.quit': 'IPTV beenden',
    'menu.file': 'Ablage',
    'menu.closeWindow': 'Fenster schließen',
    'menu.edit': 'Bearbeiten',
    'menu.undo': 'Widerrufen',
    'menu.redo': 'Wiederholen',
    'menu.cut': 'Ausschneiden',
    'menu.copy': 'Kopieren',
    'menu.paste': 'Einsetzen',
    'menu.selectAll': 'Alles auswählen',
    'menu.view': 'Darstellung',
    'menu.fullscreen': 'Vollbild ein/aus',
    'menu.window': 'Fenster',
    'menu.minimize': 'Im Dock ablegen',
    'menu.zoom': 'Zoomen',
    'menu.help': 'Hilfe',

    'error.internal': 'Der Vorgang konnte nicht abgeschlossen werden. Versuche es erneut.',
    'error.contract': 'Die Anwendung hat eine unpassende Antwort geliefert.',
    'error.runtime': 'Starte IPTV mit der Tauri-Anwendung, nicht als eigenständige Website.',
    'error.preview':
      'Dies ist eine reine Lesevorschau. Starte die Tauri-Anwendung für Importe, Speicherung und Wiedergabe.',
  },
  native: {
    'The local key store is damaged or unreadable.':
      'Der lokale Schlüsselspeicher ist beschädigt oder nicht lesbar.',
    'The source is not available. Check its URL, connection and approved CDN hosts.':
      'Die Quelle ist nicht erreichbar. Prüfe ihre URL, die Verbindung und die freigegebenen CDN-Hosts.',
    'This network address or redirect is not permitted by the source policy.':
      'Die Regeln der Quelle erlauben diese Netzwerkadresse oder Weiterleitung nicht.',
    'The configured resource limit was exceeded.':
      'Die eingestellte Ressourcengrenze wurde überschritten.',
    'The operation was cancelled.': 'Der Vorgang wurde abgebrochen.',
    'Another import is already active for this source.':
      'Für diese Quelle läuft bereits ein anderer Import.',
    'The catalogue changed. Reload this window of results.':
      'Der Katalog hat sich geändert. Lade diese Ergebnisse neu.',
    'The requested item is no longer available.':
      'Das angeforderte Element ist nicht mehr verfügbar.',
    'This stream format is not supported by this player.':
      'Dieser Player unterstützt das Format dieses Streams nicht.',
    'Local storage could not complete the operation.':
      'Der lokale Speicher konnte den Vorgang nicht abschließen.',
    'The native player could not start.': 'Der native Player konnte nicht gestartet werden.',
    'The stream did not respond or refused the request. It may be offline, geo-blocked or need another variant.':
      'Der Stream hat nicht geantwortet oder die Anfrage abgelehnt. Er ist vielleicht offline, regional gesperrt oder braucht eine andere Variante.',
    "A stream address was blocked by this source's network policy (unencrypted HTTP, an unverified certificate, a private address or an unsupported redirect). Adjust the source's permissions if its streams need them.":
      'Die Netzwerkregeln dieser Quelle haben eine Stream-Adresse gesperrt (unverschlüsseltes HTTP, ein ungeprüftes Zertifikat, eine private Adresse oder eine nicht unterstützte Weiterleitung). Passe die Berechtigungen der Quelle an, wenn ihre Streams das brauchen.',
    'The database was created by an unsupported application version.':
      'Die Datenbank stammt aus einer nicht unterstützten Version der Anwendung.',
    'Invalid identifier.': 'Ungültige Kennung.',
    'Invalid country filter.': 'Ungültiger Länderfilter.',
    'An EPG override requires both feed and channel IDs.':
      'Eine manuelle EPG-Zuordnung braucht eine Feed-ID und eine Sender-ID.',
    'A channel has more than 32 stream variants; use unique names or TVG IDs.':
      'Ein Sender hat mehr als 32 Stream-Varianten. Verwende eindeutige Namen oder TVG-IDs.',
    'A source URL is invalid.': 'Eine URL der Quelle ist ungültig.',
    'CDN hosts must be exact hostnames, without paths or ports.':
      'CDN-Hosts müssen exakte Hostnamen ohne Pfad und Port sein.',
    'Use token-based URLs rather than URL user-info credentials.':
      'Verwende URLs mit Token statt Zugangsdaten in der URL.',
    'Use a source name and at most four EPG URLs.':
      'Gib einen Namen für die Quelle und höchstens vier EPG-URLs an.',
    'The default country must be a two-letter country code.':
      'Das Standardland muss ein Ländercode aus zwei Buchstaben sein.',
    'iptv-org sources use public hosts only; LAN access and CDN lists do not apply.':
      'iptv-org-Quellen nutzen nur öffentliche Hosts. LAN-Zugriff und CDN-Listen gelten hier nicht.',
    'Playlist input was interrupted or too large.':
      'Die Übertragung der Playlist wurde unterbrochen oder war zu groß.',
    'Playlists must be UTF-8.': 'Playlists müssen UTF-8 verwenden.',
    'A playlist must start with #EXTM3U.': 'Eine Playlist muss mit #EXTM3U beginnen.',
    'This is a media manifest, not a channel catalogue.':
      'Dies ist ein Medienmanifest und kein Senderkatalog.',
    'A playlist entry has no stream URL.': 'Ein Playlist-Eintrag hat keine Stream-URL.',
    'An EXTINF entry has no channel name.': 'Ein EXTINF-Eintrag hat keinen Sendernamen.',
    'A channel name is empty or too long.': 'Ein Sendername ist leer oder zu lang.',
    'Invalid tvg-shift.': 'Ungültiger Wert für tvg-shift.',
    'tvg-shift must be within 24 hours.': 'tvg-shift muss innerhalb von 24 Stunden liegen.',
    'A stream URL has no EXTINF metadata.': 'Eine Stream-URL hat keine EXTINF-Angaben.',
    'A channel has an invalid stream URL.': 'Ein Sender hat eine ungültige Stream-URL.',
    'The playlist is empty or incomplete; the previous catalogue was preserved.':
      'Die Playlist ist leer oder unvollständig. Der bisherige Katalog bleibt erhalten.',
    'Unsafe provider header.': 'Unsicherer Header des Anbieters.',
    'Unterminated playlist attribute.': 'Ein Playlist-Attribut ist nicht abgeschlossen.',
    'The XMLTV document is malformed or exceeds a limit.':
      'Das XMLTV-Dokument ist fehlerhaft oder überschreitet eine Grenze.',
    'Invalid XML encoding.': 'Ungültige XML-Codierung.',
    'XMLTV must use UTF-8.': 'XMLTV muss UTF-8 verwenden.',
    'XML document types and external entities are not accepted.':
      'XML-Dokumenttypen und externe Entitäten werden nicht akzeptiert.',
    'XMLTV needs one tv root element.': 'XMLTV braucht genau ein Wurzelelement „tv“.',
    'Invalid XMLTV attributes.': 'Ungültige XMLTV-Attribute.',
    'Invalid XMLTV attribute text.': 'Ungültiger Text in einem XMLTV-Attribut.',
    'An EPG channel has no ID.': 'Ein EPG-Sender hat keine ID.',
    'A programme has no channel ID.': 'Eine Sendung hat keine Sender-ID.',
    'A programme has no start time.': 'Eine Sendung hat keine Anfangszeit.',
    'A programme has no stop time; an explicit end is required.':
      'Eine Sendung hat keine Endzeit. Ein ausdrückliches Ende ist erforderlich.',
    'Invalid programme interval.': 'Ungültiger Zeitraum einer Sendung.',
    'Unknown XML entities are not allowed.': 'Unbekannte XML-Entitäten sind nicht erlaubt.',
    'Invalid XMLTV nesting.': 'Ungültige XMLTV-Verschachtelung.',
    'The XMLTV feed contains no valid channels.': 'Der XMLTV-Feed enthält keine gültigen Sender.',
    'Invalid XMLTV timestamp.': 'Ungültiger XMLTV-Zeitstempel.',
    'XMLTV timestamps require second precision and a numeric UTC offset.':
      'XMLTV-Zeitstempel brauchen Sekunden und eine numerische UTC-Abweichung.',
    'Invalid HLS manifest.': 'Ungültiges HLS-Manifest.',
    'Invalid HLS URI attribute.': 'Ungültiges URI-Attribut in HLS.',
    'Invalid DASH manifest.': 'Ungültiges DASH-Manifest.',
    'Invalid DASH XML.': 'Ungültiges DASH-XML.',
    'Refresh iptv-org metadata between every hour and every week.':
      'Die iptv-org-Metadaten lassen sich stündlich bis wöchentlich aktualisieren.',
    'Country selections must be two-letter country codes.':
      'Länder müssen als Ländercodes aus zwei Buchstaben angegeben sein.',
    'Country aliases map one two-letter code to another.':
      'Länder-Aliasse ordnen einem Code aus zwei Buchstaben einen anderen zu.',
    'Category IDs are lowercase slugs such as news.':
      'Kategorie-IDs sind Kurznamen in Kleinbuchstaben, zum Beispiel news.',
    'Languages use three-letter ISO 639-3 codes such as deu.':
      'Sprachen verwenden ISO-639-3-Codes aus drei Buchstaben, zum Beispiel deu.',
    'Group the playlist by distinct dimensions.':
      'Gruppiere die Playlist nach unterschiedlichen Merkmalen.',
    'Select at least one official iptv-org playlist.':
      'Wähle mindestens eine offizielle iptv-org-Playlist aus.',
    'Select at least one country for an iptv-org catalogue selection.':
      'Wähle mindestens ein Land für die Auswahl aus dem iptv-org-Katalog.',
    'The iptv-org base URL is invalid.': 'Die Basis-URL von iptv-org ist ungültig.',
    'iptv-org base URLs must be plain HTTPS origins, optionally with a path.':
      'Basis-URLs von iptv-org müssen einfache HTTPS-Adressen sein, auf Wunsch mit Pfad.',
    'Master playlists do not take a code.': 'Gesamt-Playlists haben keinen Code.',
    'Use a two-letter country code, INT or UNDEFINED for country playlists.':
      'Verwende für Länder-Playlists einen Ländercode aus zwei Buchstaben, INT oder UNDEFINED.',
    'Region codes are short identifiers such as EUR.': 'Regionscodes sind kurze Kennungen wie EUR.',
    'Subdivisions use ISO 3166-2 codes such as DE-NW.':
      'Landesteile verwenden ISO-3166-2-Codes wie DE-NW.',
    'City codes are identifiers such as USNYC.': 'Stadtcodes sind Kennungen wie USNYC.',
    'Source playlists are named like us_pluto.': 'Quell-Playlists haben Namen wie us_pluto.',
    'The iptv-org data is malformed or exceeds a limit.':
      'Die iptv-org-Daten sind fehlerhaft oder überschreiten eine Grenze.',
    'Unknown or missing country selection; check the iptv-org country list.':
      'Die Länderauswahl fehlt oder ist unbekannt. Prüfe die Länderliste von iptv-org.',
    "Every stream in the selected playlists was excluded by this source's address policy or label filters; allow HTTP or relax the filters and refresh.":
      'Die Adressregeln oder Kennzeichnungsfilter dieser Quelle haben alle Streams der gewählten Playlists ausgeschlossen. Erlaube HTTP oder lockere die Filter und aktualisiere dann.',
    'The selected iptv-org playlists contain no channels; the previous catalogue was preserved.':
      'Die gewählten iptv-org-Playlists enthalten keine Sender. Der bisherige Katalog bleibt erhalten.',
    'No iptv-org streams match this selection; the previous catalogue was preserved.':
      'Kein iptv-org-Stream passt zu dieser Auswahl. Der bisherige Katalog bleibt erhalten.',
  },
};
