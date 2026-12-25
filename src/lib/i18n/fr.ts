import type { Translation } from './catalog.ts';

export const fr: Translation = {
  messages: {
    'app.opening': 'Ouverture d’IPTV…',
    'app.crashed':
      'Une erreur inattendue s’est produite dans l’interface. Votre catalogue enregistré n’a pas été réinitialisé.',

    'exit.title': 'Fermer IPTV\u00a0?',
    'exit.message':
      'Votre catalogue est enregistré sur cet appareil. Les importations en cours s’arrêteront\u00a0; vous pourrez les relancer la prochaine fois.',
    'exit.preview': 'Fermez cet onglet du navigateur pour quitter l’aperçu de développement.',
    'exit.stay': 'Continuer à regarder',
    'exit.close': 'Fermer IPTV',

    'nav.label': 'Navigation principale',
    'nav.channels': 'TV en direct',
    'nav.guide': 'Guide TV',
    'nav.countries': 'Pays',
    'nav.favorites': 'Favoris',
    'nav.sources': 'Sources',
    'nav.settings': 'Réglages',

    'shell.local': 'Bibliothèque locale',
    'shell.library': 'VOTRE BIBLIOTHÈQUE',
    'shell.tagline': 'CONÇU POUR VOTRE ÉCRAN',
    'shell.yourChannels': 'Vos chaînes.',
    'shell.yourGuide': 'Votre guide.',
    'shell.explore': 'Flèches pour explorer.',
    'shell.watch': 'Entrée pour regarder.',
    'shell.preview':
      'Aperçu de développement · {channels} chaînes fictives · Les importations et la lecture natives sont désactivées.',

    'settings.title': 'Réglages',
    'settings.language': 'Langue',
    'settings.automatic': 'Automatique',
    'settings.current': 'Actuellement\u00a0: {language}',
    'settings.hint':
      'Automatique utilise la première des langues de votre appareil prise en charge par IPTV.',
    'settings.saveFailed':
      'Votre langue n’a pas pu être enregistrée. Elle reste active jusqu’à la fermeture d’IPTV.',

    'common.loading': 'Chargement de votre bibliothèque…',
    'common.retry': 'Réessayer',
    'common.closeDialog': 'Fermer la boîte de dialogue',
    'common.manageSources': 'Gérer les sources',
    'common.pageActions': 'Actions de la page',

    'filters.label': 'Filtres des chaînes',
    'filters.search': 'Rechercher des chaînes',
    'filters.searchPlaceholder': 'Recherchez parmi vos chaînes',
    'filters.source': 'Source',
    'filters.allSources': 'Toutes les sources',
    'filters.group': 'Groupe',
    'filters.allGroups': 'Tous les groupes',

    'channels.eyebrow': 'TROUVEZ VOTRE BONHEUR',
    'channels.count': {
      one: '{count} chaîne dans votre bibliothèque',
      many: '{count} de chaînes dans votre bibliothèque',
      other: '{count} chaînes dans votre bibliothèque',
    },
    'channels.waiting': 'Votre prochaine chaîne est ici.',
    'channels.reload': 'Recharger le catalogue',
    'channels.actions': 'Actions de la chaîne',
    'channels.empty': 'Votre bibliothèque commence ici.',
    'channels.emptyHint': 'Ajoutez une source M3U ou effacez vos filtres pour trouver des chaînes.',
    'channels.grid': 'Grille des chaînes',
    'channels.play': 'Lire {name}',
    'channels.withGuide': 'GUIDE',
    'channels.withoutGuide': 'CHAÎNE',
    'channels.hintExplore': 'Flèches pour explorer',
    'channels.hintWatch': 'Entrée pour regarder',
    'channels.hintActions': 'Menu / M pour les actions',
    'channels.hintBack': 'Retour pour revenir',
    'channels.variants': {
      one: '{count} variante du flux',
      many: '{count} de variantes du flux',
      other: '{count} variantes du flux',
    },
    'channels.guideMatched': 'Guide associé',
    'channels.guideMissing': 'Aucun guide associé',
    'channels.watch': 'Regarder la chaîne',

    'favorites.eyebrow': 'VOTRE SÉLECTION',
    'favorites.empty': 'Gardez vos favoris à portée de main.',
    'favorites.emptyHint':
      'Utilisez «\u00a0Actions de la chaîne\u00a0» pour enregistrer les chaînes que vous regardez le plus.',
    'favorites.add': 'Ajouter aux favoris',
    'favorites.remove': 'Retirer des favoris',

    'guide.eyebrow': 'PRÉPAREZ VOTRE SOIRÉE',
    'guide.timezone': '{date} · Heures dans le fuseau horaire de votre appareil',
    'guide.window': 'Plage horaire du guide',
    'guide.previous': 'Trois heures précédentes',
    'guide.now': 'Maintenant',
    'guide.next': 'Trois heures suivantes',
    'guide.opening': 'Ouverture du guide…',
    'guide.empty': 'Votre guide vous attend.',
    'guide.emptyHint':
      'Ajoutez une playlist et un flux XMLTV dans «\u00a0Sources\u00a0», ou effacez vos filtres de chaînes.',
    'guide.channel': 'CHAÎNE',
    'guide.loading': 'Chargement du guide…',
    'guide.noData': 'Aucune donnée de guide · Regarder en direct',
    'guide.programme': '{title}, {time}. Regarder {channel} en direct.',
    'guide.range': '{start} – {end}',
    'guide.untitled': 'Programme sans titre',
    'guide.explore': 'Explorez votre guide TV',
    'guide.help':
      'Haut et bas conservent l’heure choisie. Gauche et droite parcourent les programmes. Entrée ouvre la chaîne en direct.',

    'countries.eyebrow': 'UN MONDE DE CHAÎNES',
    'countries.hint': 'Explorez les pays présents dans vos sources.',
    'countries.search': 'Rechercher des pays',
    'countries.searchPlaceholder': 'Trouvez un pays',
    'countries.count': {
      one: '{count} chaîne',
      many: '{count} de chaînes',
      other: '{count} chaînes',
    },
    'countries.noMatch': 'Aucun pays correspondant.',
    'countries.empty': 'Ajoutez un pays à votre source.',
    'countries.emptyHint':
      'Les pays proviennent des balises de pays M3U, des sélections iptv-org ou du pays par défaut d’une source.',

    'sources.eyebrow': 'À VOTRE IMAGE',
    'sources.hint': 'Apportez vos propres playlists. Gardez le contrôle de votre bibliothèque.',
    'sources.empty': 'Un nouveau départ.',
    'sources.emptyHint':
      'Ajoutez l’URL M3U d’un fournisseur ou une sélection iptv-org et, si vous le souhaitez, un guide XMLTV. IPTV ne fournit ni chaînes ni comptes.',
    'sources.kindPlaylist': 'Playlist M3U',
    'sources.withGuide': 'Guide configuré',
    'sources.withoutGuide': 'Aucun guide configuré',
    'sources.updated': 'Mise à jour\u00a0: {date}',
    'sources.neverUpdated': 'Aucune importation réussie pour l’instant',
    'sources.importing': 'Importation en cours',
    'sources.progress': {
      one: '{phase} · {count} enregistrement',
      many: '{phase} · {count} d’enregistrements',
      other: '{phase} · {count} enregistrements',
    },
    'sources.unchanged': 'Le catalogue précédent est inchangé.',
    'sources.cancelled': 'Importation annulée. Le catalogue précédent est inchangé.',
    'sources.cancel': 'Annuler l’importation',
    'sources.refresh': 'Actualiser',
    'sources.remove': 'Supprimer',
    'sources.removeTitle': 'Supprimer {name}\u00a0?',
    'sources.removeMessage':
      'Ses chaînes locales, son guide et les favoris associés seront supprimés. La playlist du fournisseur reste inchangée.',
    'sources.keep': 'Conserver la source',
    'sources.removeConfirm': 'Supprimer la source',
    'sources.notesTitle': 'Conçu pour une bibliothèque fiable',
    'sources.notesImports':
      'Les importations s’exécutent en dehors de l’interface. Les modifications de la playlist et du guide apparaissent ensemble, uniquement après une importation réussie. Les sources sont actualisées toutes les six heures environ tant qu’IPTV est ouvert.',
    'sources.notesGuide':
      'Les guides sont traités dans l’ordre saisi. Les identifiants TVG exacts sont prioritaires\u00a0; les correspondances de nom ambiguës restent sans attribution.',
    'sources.notesOrg':
      'Les sources iptv-org importent soit les playlists officielles prêtes à l’emploi, soit une sélection locale issue des jeux de données JSON publics. Leurs identifiants de chaîne suivent la convention ChannelId@FeedId\u00a0: vous pouvez donc leur associer un guide XMLTV correspondant comme à toute autre source.',
    'phase.waiting': 'En attente',
    'phase.playlist': 'Lecture de la playlist',
    'phase.metadata': 'Chargement des données iptv-org',
    'phase.selection': 'Sélection des chaînes',
    'phase.epg': 'Lecture du guide',
    'phase.activating': 'Enregistrement du catalogue',
    'phase.ready': 'Terminé',

    'form.eyebrow': 'ENRICHISSEZ VOTRE BIBLIOTHÈQUE',
    'form.title': 'Nouvelle source',
    'form.type': 'Type de source',
    'form.typePlaylist': 'Playlist M3U personnelle',
    'form.typeOrg': 'Catalogue public iptv-org',
    'form.name': 'Nom de la source',
    'form.namePlaceholder': 'La playlist de mon salon',
    'form.namePlaceholderOrg': 'iptv-org · France',
    'form.playlist': 'URL de la playlist M3U',
    'form.guides': 'URL des guides XMLTV',
    'form.guidesHint': 'Facultatif · une par ligne, quatre au maximum',
    'form.country': 'Pays par défaut',
    'form.countryHint': 'Facultatif · deux lettres, par exemple DE ou TR',
    'form.hosts': 'Hôtes CDN autorisés',
    'form.hostsHint': 'Facultatif · noms d’hôte exacts, un par ligne',
    'form.http': 'Autoriser le HTTP non chiffré pour cette source',
    'form.httpOrg':
      'Inclure les flux HTTP non chiffrés (une grande partie des flux iptv-org utilisent le HTTP simple)',
    'form.lan': 'Autoriser les adresses LAN privées pour cette source',
    'form.certificates': 'Accepter les certificats TLS non vérifiés pour les flux de cette source',
    'form.trust':
      'Activez ces options uniquement pour les fournisseurs et les appareils de votre réseau domestique auxquels vous faites confiance. Les certificats non vérifiés ne sont pas plus sûrs que le HTTP simple. Les adresses de bouclage, de lien local et de métadonnées sont toujours bloquées.',
    'form.trustOrg':
      'Les flux iptv-org se trouvent sur de nombreux hôtes publics\u00a0: cette source peut donc atteindre toute adresse publique en HTTPS, et en HTTP uniquement si vous l’activez. Les flux publics utilisent souvent des certificats expirés ou autosignés\u00a0; acceptez-les seulement si un flux modifié ne vous poserait pas de problème. Les adresses de bouclage, privées, de lien local et de métadonnées restent bloquées.',
    'form.saving': 'Enregistrement de la source…',
    'form.submit': 'Ajouter la source et importer',
    'form.privacy':
      'Les URL et les en-têtes des fournisseurs sont chiffrés sur cet appareil. Ajoutez uniquement des sources auxquelles vous êtes autorisé à accéder.',

    'validation.required': 'Remplissez ce champ.',
    'validation.url': 'Saisissez une adresse complète commençant par https:// ou http://.',
    'validation.country': 'Utilisez deux lettres, par exemple DE.',
    'validation.hours':
      'Les métadonnées iptv-org peuvent être actualisées toutes les 1 à 168 heures.',

    'org.method': 'Méthode de sélection',
    'org.methodPlaylist': 'Playlists officielles (pays, catégorie, langue…)',
    'org.methodCatalogue': 'Sélection personnalisée dans les jeux de données JSON',
    'org.playlistHelp':
      'Télécharge les playlists prêtes à l’emploi publiées par iptv-org. Les playlists par pays suivent la zone de diffusion, pas l’origine de la chaîne. Plusieurs sélections sont réunies en une seule source.',
    'org.catalogueHelp':
      'Télécharge les jeux de données publics sur les chaînes, les signaux, les flux et la géographie, puis applique une règle unique et fixe\u00a0: le mode de pays, les catégories et les langues se combinent avec ET, les valeurs d’un même champ avec OU. Les chaînes pour adultes, bloquées ou fermées et les flux portant la mention «\u00a0Geo-blocked\u00a0» ou «\u00a0Not 24/7\u00a0» sont exclus par défaut.',
    'org.listsLoading': 'Chargement des listes de pays, de catégories et de langues d’iptv-org…',
    'org.listsFailed':
      'Les listes d’iptv-org n’ont pas pu être chargées. Saisissez directement les codes (par exemple DE, news, deu).',
    'org.pick': 'Ajouter…',
    'org.countriesAdd': 'Ajouter des pays',
    'org.countriesHint':
      'Facultatif · countries/{code}.m3u\u00a0; GB devient UK, INT et UNDEFINED sont des cas particuliers',
    'org.countriesHintRequired': 'Obligatoire · codes à deux lettres, GB est accepté comme UK',
    'org.mode': 'Mode de pays',
    'org.modeStrict': 'Diffusion directe (pays, subdivision, ville)',
    'org.modeRegions': 'Diffusion avec les régions (EU, EUR…)',
    'org.modeOrigin': 'Origine\u00a0: chaînes des pays sélectionnés',
    'org.international': 'Inclure les signaux mondiaux et internationaux (r/WW, r/INT)',
    'org.categories': 'Catégories',
    'org.categoriesAdd': 'Ajouter des catégories',
    'org.categoriesHint': 'Facultatif · categories/{id}.m3u',
    'org.categoriesHintAny': 'Facultatif · l’une d’entre elles suffit',
    'org.languages': 'Langues',
    'org.languagesAdd': 'Ajouter des langues',
    'org.languagesHint': 'Facultatif · languages/{code}.m3u avec des codes ISO 639-3',
    'org.languagesHintCodes': 'Facultatif · codes ISO 639-3 tels que deu, tur, eng',
    'org.regions': 'Régions',
    'org.regionsAdd': 'Ajouter des régions',
    'org.regionsHint': 'Facultatif · regions/{code}.m3u',
    'org.subdivisions': 'Subdivisions',
    'org.subdivisionsHint':
      'Facultatif · codes ISO 3166-2 tels que DE-NW ou GB-WLS, conservés tels quels',
    'org.cities': 'Villes',
    'org.citiesHint': 'Facultatif · codes de ville tels que USNYC',
    'org.files': 'Playlists d’origine',
    'org.filesHint': 'Facultatif · noms de fichier d’iptv-org tels que us_pluto',
    'org.master': 'Playlist générale',
    'org.masterHint': 'Facultatif · une grande playlist',
    'org.masterNone': 'Aucune',
    'org.masterAll': 'index.m3u · toutes les chaînes',
    'org.masterCountry': 'index.country.m3u · groupées par pays',
    'org.masterCategory': 'index.category.m3u · groupées par catégorie',
    'org.masterLanguage': 'index.language.m3u · groupées par langue',
    'org.playlists': 'Playlists à importer\u00a0: {list}',
    'org.playlistsInvalid': 'Non valides\u00a0: {list}',
    'org.noPlaylists':
      'Choisissez au moins un pays, une catégorie, une langue, une région, une subdivision, une ville, une playlist d’origine ou une playlist générale.',
    'org.excludeGeo': 'Exclure les flux portant la mention «\u00a0Geo-blocked\u00a0»',
    'org.excludeNot247': 'Exclure les flux portant la mention «\u00a0Not 24/7\u00a0»',
    'org.labelsPlaylist':
      'Les playlists officielles portent ces mentions dans le nom de la chaîne, par exemple «\u00a0[Not 24/7]\u00a0». Ces entrées sont ignorées à l’importation.',
    'org.labelsCatalogue':
      'Les mentions proviennent des données de flux d’iptv-org. Une chaîne est conservée si un autre de ses flux n’en porte pas.',
    'org.excludeAdult': 'Exclure les chaînes pour adultes (NSFW)',
    'org.excludeBlocked': 'Exclure les chaînes bloquées (DMCA, NSFW)',
    'org.excludeClosed': 'Exclure les chaînes fermées',
    'org.alternatives': 'Conserver chaque flux alternatif comme variante',
    'org.hints': 'Transmettre les indications referrer et user-agent à la lecture',
    'org.group': 'Regrouper les chaînes par',
    'org.groupBoth': 'Pays / Catégorie',
    'org.groupCountry': 'Pays',
    'org.groupCategory': 'Catégorie',
    'org.hours': 'Actualiser les métadonnées toutes les',
    'org.hoursHint': 'Heures · de 1 à 168',
    'org.aliases': 'Alias de pays',
    'org.aliasesHint': 'Facultatif · un par ligne, par exemple GB=UK',
    'org.api': 'URL de base de l’API',
    'org.playlistBase': 'URL de base des playlists',
    'org.baseHint': 'Avancé · laissez vide pour utiliser {url}',
    'org.errorAliases': 'Saisissez un alias de pays par ligne, par exemple GB=UK.',
    'org.errorBase': 'Les URL de base d’iptv-org doivent être de simples adresses HTTPS.',
    'org.errorNoPlaylist': 'Sélectionnez au moins une playlist officielle d’iptv-org.',
    'org.errorTooMany': 'Sélectionnez au maximum 32 playlists officielles par source.',
    'org.errorNoCountry':
      'Sélectionnez au moins un pays pour choisir des chaînes dans le catalogue.',
    'org.errorCountryCode': '«\u00a0{code}\u00a0» n’est pas un code de pays à deux lettres.',
    'org.errorCategoryId': '«\u00a0{code}\u00a0» n’est pas un identifiant de catégorie.',
    'org.errorLanguageCode': '«\u00a0{code}\u00a0» n’est pas un code de langue à trois lettres.',
    'org.errorRegionCode': '«\u00a0{code}\u00a0» n’est pas un code de région valide.',
    'org.errorSubdivisionCode': '«\u00a0{code}\u00a0» n’est pas un code de subdivision valide.',
    'org.errorCityCode': '«\u00a0{code}\u00a0» n’est pas un code de ville valide.',
    'org.errorFileName': '«\u00a0{code}\u00a0» n’est pas un nom valide de playlist d’origine.',

    'player.label': 'Lecteur',
    'player.video': 'Lecteur vidéo IPTV',
    'player.openingChannel': 'Ouverture de la chaîne',
    'player.preparing': 'Ouverture d’une session de lecture sécurisée…',
    'player.buffering': 'Mise en mémoire tampon…',
    'player.reconnecting': 'Reconnexion au flux…',
    'player.native': 'Lecture dans le lecteur natif…',
    'player.nextVariant': 'Le flux {from} n’a pas démarré. Essai du flux {to} sur {total}…',
    'player.noFullscreen': 'Le plein écran n’est pas disponible dans cette WebView.',
    'player.start': 'Lire la chaîne',
    'player.retry': 'Réessayer la chaîne',
    'player.tryVariant': 'Essayer le flux {number}',
    'player.backToChannels': 'Retour aux chaînes',
    'player.back': 'Retour',
    'player.liveTv': 'TV EN DIRECT',
    'player.watching': 'VOUS REGARDEZ',
    'player.live': 'EN DIRECT',
    'player.controls': 'Commandes de lecture',
    'player.position': 'Position',
    'player.play': 'Lecture',
    'player.pause': 'Pause',
    'player.rewind': 'Reculer de 10 secondes',
    'player.forward': 'Avancer de 10 secondes',
    'player.goLive': 'Revenir au direct',
    'player.mute': 'Couper le son',
    'player.unmute': 'Rétablir le son',
    'player.volume': 'Volume',
    'player.time': '{current} / {total}',
    'player.behind': '{time} de retard sur le direct',
    'player.atLive': 'En direct',
    'player.stream': 'Flux',
    'player.variant': 'Variante du flux',
    'player.variantOption': '{number} sur {total}',
    'player.audio': 'Audio',
    'player.audioTrack': 'Piste audio',
    'player.audioNumber': 'Audio {number}',
    'player.subtitles': 'Sous-titres',
    'player.subtitlesNumber': 'Sous-titres {number}',
    'player.subtitlesOff': 'Désactivés',
    'player.fullscreen': 'Plein écran',
    'player.exitFullscreen': 'Quitter le plein écran',

    'playback.codec':
      'Cet appareil ne peut pas décoder ce flux (codec ou conteneur non pris en charge). Essayez une autre variante du flux ou une autre chaîne.',
    'playback.format':
      'Le lecteur de cet appareil ne prend pas en charge le format de ce flux. Essayez une autre variante du flux ou une autre chaîne.',
    'playback.lost':
      'La connexion au flux a été perdue ou refusée. Réessayez ou choisissez une autre variante du flux.',
    'playback.policy':
      'Les règles réseau de cette source ont bloqué une adresse de flux. Vérifiez les réglages HTTP et de certificats de la source.',
    'playback.protected':
      'Ce flux est protégé (DRM) et ne peut pas être lu ici. Essayez une autre variante du flux ou une autre chaîne.',
    'playback.tooLarge': 'La playlist de ce flux dépasse la taille maximale du lecteur.',
    'playback.stopped':
      'La lecture s’est arrêtée de façon inattendue. Réessayez ou choisissez une autre variante du flux.',
    'playback.gesture': 'Appuyez sur «\u00a0Lecture\u00a0» pour démarrer cette chaîne.',
    'playback.notStarted':
      'Cet appareil n’a pas pu démarrer le flux. Essayez une autre variante du flux.',
    'playback.notResumed': 'La lecture du flux n’a pas pu reprendre. Réessayez la chaîne.',
    'playback.noMpegts': 'La lecture MPEG-TS n’est pas disponible dans la WebView de ce système.',
    'playback.noHls': 'La lecture HLS n’est pas disponible dans la WebView de ce système.',

    'native.retry': 'Réessayer',
    'native.close': 'Fermer le lecteur',
    'native.ended': 'Le flux en direct est terminé.',
    'native.lost': 'La connexion au flux a été perdue ou refusée.',
    'native.format': 'Cet appareil ne prend pas en charge le format de ce flux.',
    'native.codec': 'Cet appareil ne peut pas décoder ce flux.',
    'native.audio': 'Cet appareil ne peut pas lire l’audio de ce flux.',
    'native.drm': 'Ce flux est protégé (DRM) et ne peut pas être lu ici.',
    'native.stopped': 'La lecture s’est arrêtée de façon inattendue.',

    'menu.about': 'À propos d’IPTV',
    'menu.services': 'Services',
    'menu.hide': 'Masquer IPTV',
    'menu.hideOthers': 'Masquer les autres',
    'menu.quit': 'Quitter IPTV',
    'menu.file': 'Fichier',
    'menu.closeWindow': 'Fermer la fenêtre',
    'menu.edit': 'Édition',
    'menu.undo': 'Annuler',
    'menu.redo': 'Rétablir',
    'menu.cut': 'Couper',
    'menu.copy': 'Copier',
    'menu.paste': 'Coller',
    'menu.selectAll': 'Tout sélectionner',
    'menu.view': 'Présentation',
    'menu.fullscreen': 'Activer ou désactiver le plein écran',
    'menu.window': 'Fenêtre',
    'menu.minimize': 'Placer dans le Dock',
    'menu.zoom': 'Réduire/agrandir',
    'menu.help': 'Aide',

    'error.internal': 'L’opération n’a pas pu aboutir. Veuillez réessayer.',
    'error.contract': 'L’application a renvoyé une réponse incompatible.',
    'error.runtime': 'Lancez IPTV avec l’application Tauri, et non comme un site web autonome.',
    'error.preview':
      'Ceci est un aperçu en lecture seule. Lancez l’application Tauri pour l’importation, le stockage et la lecture.',
  },
  native: {
    'The local key store is damaged or unreadable.':
      'Le magasin de clés local est endommagé ou illisible.',
    'The source is not available. Check its URL, connection and approved CDN hosts.':
      'La source n’est pas disponible. Vérifiez son URL, la connexion et les hôtes CDN autorisés.',
    'This network address or redirect is not permitted by the source policy.':
      'Les règles de la source n’autorisent pas cette adresse réseau ou cette redirection.',
    'The configured resource limit was exceeded.':
      'La limite de ressources configurée a été dépassée.',
    'The operation was cancelled.': 'L’opération a été annulée.',
    'Another import is already active for this source.':
      'Une autre importation est déjà en cours pour cette source.',
    'The catalogue changed. Reload this window of results.':
      'Le catalogue a changé. Rechargez ces résultats.',
    'The requested item is no longer available.': 'L’élément demandé n’est plus disponible.',
    'This stream format is not supported by this player.':
      'Ce lecteur ne prend pas en charge le format de ce flux.',
    'Local storage could not complete the operation.':
      'Le stockage local n’a pas pu terminer l’opération.',
    'The native player could not start.': 'Le lecteur natif n’a pas pu démarrer.',
    'The stream did not respond or refused the request. It may be offline, geo-blocked or need another variant.':
      'Le flux n’a pas répondu ou a refusé la demande. Il est peut-être hors ligne, bloqué dans votre région ou nécessite une autre variante.',
    "A stream address was blocked by this source's network policy (unencrypted HTTP, an unverified certificate, a private address or an unsupported redirect). Adjust the source's permissions if its streams need them.":
      'Les règles réseau de cette source ont bloqué une adresse de flux (HTTP non chiffré, certificat non vérifié, adresse privée ou redirection non prise en charge). Modifiez les autorisations de la source si ses flux en ont besoin.',
    'The database was created by an unsupported application version.':
      'La base de données a été créée par une version non prise en charge de l’application.',
    'Invalid identifier.': 'Identifiant non valide.',
    'Invalid country filter.': 'Filtre de pays non valide.',
    'An EPG override requires both feed and channel IDs.':
      'Une association EPG manuelle nécessite l’identifiant du guide et celui de la chaîne.',
    'A channel has more than 32 stream variants; use unique names or TVG IDs.':
      'Une chaîne compte plus de 32 variantes de flux. Utilisez des noms uniques ou des identifiants TVG.',
    'A source URL is invalid.': 'Une URL de la source n’est pas valide.',
    'CDN hosts must be exact hostnames, without paths or ports.':
      'Les hôtes CDN doivent être des noms d’hôte exacts, sans chemin ni port.',
    'Use token-based URLs rather than URL user-info credentials.':
      'Utilisez des URL avec jeton plutôt que des identifiants dans l’URL.',
    'Use a source name and at most four EPG URLs.':
      'Indiquez un nom de source et au maximum quatre URL EPG.',
    'The default country must be a two-letter country code.':
      'Le pays par défaut doit être un code de pays à deux lettres.',
    'iptv-org sources use public hosts only; LAN access and CDN lists do not apply.':
      'Les sources iptv-org utilisent uniquement des hôtes publics. L’accès LAN et les listes CDN ne s’appliquent pas.',
    'Playlist input was interrupted or too large.':
      'La réception de la playlist a été interrompue ou la playlist est trop volumineuse.',
    'Playlists must be UTF-8.': 'Les playlists doivent être en UTF-8.',
    'A playlist must start with #EXTM3U.': 'Une playlist doit commencer par #EXTM3U.',
    'This is a media manifest, not a channel catalogue.':
      'Ceci est un manifeste multimédia, pas un catalogue de chaînes.',
    'A playlist entry has no stream URL.': 'Une entrée de la playlist n’a pas d’URL de flux.',
    'An EXTINF entry has no channel name.': 'Une entrée EXTINF n’a pas de nom de chaîne.',
    'A channel name is empty or too long.': 'Un nom de chaîne est vide ou trop long.',
    'Invalid tvg-shift.': 'Valeur tvg-shift non valide.',
    'tvg-shift must be within 24 hours.': 'tvg-shift doit rester dans une limite de 24 heures.',
    'A stream URL has no EXTINF metadata.': 'Une URL de flux n’a pas de métadonnées EXTINF.',
    'A channel has an invalid stream URL.': 'Une chaîne a une URL de flux non valide.',
    'The playlist is empty or incomplete; the previous catalogue was preserved.':
      'La playlist est vide ou incomplète. Le catalogue précédent a été conservé.',
    'Unsafe provider header.': 'En-tête de fournisseur non sûr.',
    'Unterminated playlist attribute.': 'Un attribut de la playlist n’est pas terminé.',
    'The XMLTV document is malformed or exceeds a limit.':
      'Le document XMLTV est mal formé ou dépasse une limite.',
    'Invalid XML encoding.': 'Encodage XML non valide.',
    'XMLTV must use UTF-8.': 'XMLTV doit utiliser UTF-8.',
    'XML document types and external entities are not accepted.':
      'Les types de document XML et les entités externes ne sont pas acceptés.',
    'XMLTV needs one tv root element.': 'XMLTV nécessite un seul élément racine «\u00a0tv\u00a0».',
    'Invalid XMLTV attributes.': 'Attributs XMLTV non valides.',
    'Invalid XMLTV attribute text.': 'Texte d’attribut XMLTV non valide.',
    'An EPG channel has no ID.': 'Une chaîne EPG n’a pas d’identifiant.',
    'A programme has no channel ID.': 'Un programme n’a pas d’identifiant de chaîne.',
    'A programme has no start time.': 'Un programme n’a pas d’heure de début.',
    'A programme has no stop time; an explicit end is required.':
      'Un programme n’a pas d’heure de fin. Elle doit être indiquée explicitement.',
    'Invalid programme interval.': 'Plage horaire de programme non valide.',
    'Unknown XML entities are not allowed.': 'Les entités XML inconnues ne sont pas autorisées.',
    'Invalid XMLTV nesting.': 'Imbrication XMLTV non valide.',
    'The XMLTV feed contains no valid channels.': 'Le flux XMLTV ne contient aucune chaîne valide.',
    'Invalid XMLTV timestamp.': 'Horodatage XMLTV non valide.',
    'XMLTV timestamps require second precision and a numeric UTC offset.':
      'Les horodatages XMLTV doivent comporter les secondes et un décalage UTC numérique.',
    'Invalid HLS manifest.': 'Manifeste HLS non valide.',
    'Invalid HLS URI attribute.': 'Attribut URI HLS non valide.',
    'Invalid DASH manifest.': 'Manifeste DASH non valide.',
    'Invalid DASH XML.': 'XML DASH non valide.',
    'Refresh iptv-org metadata between every hour and every week.':
      'Les métadonnées iptv-org peuvent être actualisées à une fréquence allant de l’heure à la semaine.',
    'Country selections must be two-letter country codes.':
      'Les pays doivent être indiqués par des codes à deux lettres.',
    'Country aliases map one two-letter code to another.':
      'Les alias de pays associent un code à deux lettres à un autre.',
    'Category IDs are lowercase slugs such as news.':
      'Les identifiants de catégorie sont des noms courts en minuscules, par exemple news.',
    'Languages use three-letter ISO 639-3 codes such as deu.':
      'Les langues utilisent des codes ISO 639-3 à trois lettres, par exemple deu.',
    'Group the playlist by distinct dimensions.':
      'Regroupez la playlist selon des critères distincts.',
    'Select at least one official iptv-org playlist.':
      'Sélectionnez au moins une playlist officielle d’iptv-org.',
    'Select at least one country for an iptv-org catalogue selection.':
      'Sélectionnez au moins un pays pour choisir des chaînes dans le catalogue iptv-org.',
    'The iptv-org base URL is invalid.': 'L’URL de base d’iptv-org n’est pas valide.',
    'iptv-org base URLs must be plain HTTPS origins, optionally with a path.':
      'Les URL de base d’iptv-org doivent être de simples adresses HTTPS, avec un chemin facultatif.',
    'Master playlists do not take a code.': 'Les playlists générales n’ont pas de code.',
    'Use a two-letter country code, INT or UNDEFINED for country playlists.':
      'Utilisez un code de pays à deux lettres, INT ou UNDEFINED pour les playlists par pays.',
    'Region codes are short identifiers such as EUR.':
      'Les codes de région sont de courts identifiants, par exemple EUR.',
    'Subdivisions use ISO 3166-2 codes such as DE-NW.':
      'Les subdivisions utilisent des codes ISO 3166-2, par exemple DE-NW.',
    'City codes are identifiers such as USNYC.':
      'Les codes de ville sont des identifiants tels que USNYC.',
    'Source playlists are named like us_pluto.':
      'Les playlists d’origine portent des noms tels que us_pluto.',
    'The iptv-org data is malformed or exceeds a limit.':
      'Les données iptv-org sont mal formées ou dépassent une limite.',
    'Unknown or missing country selection; check the iptv-org country list.':
      'La sélection de pays est absente ou inconnue. Consultez la liste des pays d’iptv-org.',
    "Every stream in the selected playlists was excluded by this source's address policy or label filters; allow HTTP or relax the filters and refresh.":
      'Les règles d’adresse ou les filtres de mentions de cette source ont exclu tous les flux des playlists sélectionnées. Autorisez le HTTP ou assouplissez les filtres, puis actualisez.',
    'The selected iptv-org playlists contain no channels; the previous catalogue was preserved.':
      'Les playlists iptv-org sélectionnées ne contiennent aucune chaîne. Le catalogue précédent a été conservé.',
    'No iptv-org streams match this selection; the previous catalogue was preserved.':
      'Aucun flux iptv-org ne correspond à cette sélection. Le catalogue précédent a été conservé.',
  },
};
