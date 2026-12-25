import type { Translation } from './catalog.ts';

/** Spanish from Spain. */
export const es: Translation = {
  messages: {
    'app.opening': 'Abriendo IPTV…',
    'app.crashed':
      'Se ha producido un error inesperado en la interfaz. Tu catálogo guardado no se ha restablecido.',

    'exit.title': '¿Cerrar IPTV?',
    'exit.message':
      'Tu catálogo está guardado en este dispositivo. Las importaciones en curso se detendrán y podrás reiniciarlas la próxima vez.',
    'exit.preview':
      'Cierra esta pestaña del navegador para salir de la vista previa de desarrollo.',
    'exit.stay': 'Seguir viendo',
    'exit.close': 'Cerrar IPTV',

    'nav.label': 'Navegación principal',
    'nav.channels': 'TV en directo',
    'nav.guide': 'Guía de TV',
    'nav.countries': 'Países',
    'nav.favorites': 'Favoritos',
    'nav.sources': 'Fuentes',
    'nav.settings': 'Ajustes',

    'shell.local': 'Biblioteca local',
    'shell.library': 'TU BIBLIOTECA',
    'shell.tagline': 'HECHO PARA TU PANTALLA',
    'shell.yourChannels': 'Tus canales.',
    'shell.yourGuide': 'Tu guía.',
    'shell.explore': 'Flechas para explorar.',
    'shell.watch': 'Intro para ver.',
    'shell.preview':
      'Vista previa de desarrollo · {channels} canales sintéticos · Las importaciones y la reproducción nativas están desactivadas.',

    'settings.title': 'Ajustes',
    'settings.language': 'Idioma',
    'settings.automatic': 'Automático',
    'settings.current': 'Ahora: {language}',
    'settings.hint': 'Automático usa el primero de los idiomas de tu dispositivo que IPTV admite.',
    'settings.saveFailed':
      'No se ha podido guardar tu idioma. Seguirá activo hasta que cierres IPTV.',

    'common.loading': 'Cargando tu biblioteca…',
    'common.retry': 'Reintentar',
    'common.closeDialog': 'Cerrar cuadro de diálogo',
    'common.manageSources': 'Gestionar fuentes',
    'common.pageActions': 'Acciones de la página',

    'filters.label': 'Filtros de canales',
    'filters.search': 'Buscar canales',
    'filters.searchPlaceholder': 'Busca en tus canales',
    'filters.source': 'Fuente',
    'filters.allSources': 'Todas las fuentes',
    'filters.group': 'Grupo',
    'filters.allGroups': 'Todos los grupos',

    'channels.eyebrow': 'ENCUENTRA ALGO BUENO',
    'channels.count': {
      one: '{count} canal en tu biblioteca',
      many: '{count} de canales en tu biblioteca',
      other: '{count} canales en tu biblioteca',
    },
    'channels.waiting': 'Tu próximo canal está aquí.',
    'channels.reload': 'Volver a cargar el catálogo',
    'channels.actions': 'Acciones del canal',
    'channels.empty': 'Tu biblioteca empieza aquí.',
    'channels.emptyHint': 'Añade una fuente M3U o borra los filtros para encontrar canales.',
    'channels.grid': 'Cuadrícula de canales',
    'channels.play': 'Reproducir {name}',
    'channels.withGuide': 'GUÍA',
    'channels.withoutGuide': 'CANAL',
    'channels.hintExplore': 'Flechas para explorar',
    'channels.hintWatch': 'Intro para ver',
    'channels.hintActions': 'Menú / M para acciones',
    'channels.hintBack': 'Atrás para volver',
    'channels.variants': {
      one: '{count} variante de emisión',
      many: '{count} de variantes de emisión',
      other: '{count} variantes de emisión',
    },
    'channels.guideMatched': 'Guía asignada',
    'channels.guideMissing': 'Sin guía asignada',
    'channels.watch': 'Ver canal',

    'favorites.eyebrow': 'TU SELECCIÓN',
    'favorites.empty': 'Ten a mano tus favoritos.',
    'favorites.emptyHint': 'Usa «Acciones del canal» para guardar los canales que más ves.',
    'favorites.add': 'Añadir a favoritos',
    'favorites.remove': 'Quitar de favoritos',

    'guide.eyebrow': 'PLANIFICA LO QUE VAS A VER',
    'guide.timezone': '{date} · Horas en la zona horaria de tu dispositivo',
    'guide.window': 'Franja horaria de la guía',
    'guide.previous': 'Tres horas anteriores',
    'guide.now': 'Ahora',
    'guide.next': 'Tres horas siguientes',
    'guide.opening': 'Abriendo la guía…',
    'guide.empty': 'Tu guía te está esperando.',
    'guide.emptyHint':
      'Añade una lista de reproducción y una guía XMLTV en «Fuentes», o borra los filtros de canales.',
    'guide.channel': 'CANAL',
    'guide.loading': 'Cargando la guía…',
    'guide.noData': 'Sin datos de guía · Ver en directo',
    'guide.programme': '{title}, {time}. Ver {channel} en directo.',
    'guide.range': '{start} – {end}',
    'guide.untitled': 'Programa sin título',
    'guide.explore': 'Explora tu guía de TV',
    'guide.help':
      'Arriba y abajo mantienen la hora que has elegido. Izquierda y derecha recorren los programas. Intro abre el canal en directo.',

    'countries.eyebrow': 'UN MUNDO DE CANALES',
    'countries.hint': 'Explora los países que aparecen en tus fuentes.',
    'countries.search': 'Buscar países',
    'countries.searchPlaceholder': 'Busca un país',
    'countries.count': {
      one: '{count} canal',
      many: '{count} de canales',
      other: '{count} canales',
    },
    'countries.noMatch': 'No hay países que coincidan.',
    'countries.empty': 'Añade un país a tu fuente.',
    'countries.emptyHint':
      'Los países proceden de las etiquetas de país M3U, de las selecciones de iptv-org o del país predeterminado de una fuente.',

    'sources.eyebrow': 'HAZLO TUYO',
    'sources.hint': 'Trae tus propias listas de reproducción. Mantén el control de tu biblioteca.',
    'sources.empty': 'Un nuevo comienzo.',
    'sources.emptyHint':
      'Añade la URL M3U de un proveedor o una selección de iptv-org y, si quieres, una guía XMLTV. IPTV no incluye canales ni cuentas.',
    'sources.kindPlaylist': 'Lista M3U',
    'sources.withGuide': 'Guía configurada',
    'sources.withoutGuide': 'Sin guía configurada',
    'sources.updated': 'Actualizada: {date}',
    'sources.neverUpdated': 'Aún no hay ninguna importación correcta',
    'sources.importing': 'Importación en curso',
    'sources.progress': {
      one: '{phase} · {count} registro',
      many: '{phase} · {count} de registros',
      other: '{phase} · {count} registros',
    },
    'sources.unchanged': 'El catálogo anterior no ha cambiado.',
    'sources.cancelled': 'Importación cancelada. El catálogo anterior no ha cambiado.',
    'sources.cancel': 'Cancelar importación',
    'sources.refresh': 'Actualizar',
    'sources.remove': 'Eliminar',
    'sources.removeTitle': '¿Eliminar {name}?',
    'sources.removeMessage':
      'Se eliminarán sus canales locales, su guía y los favoritos asociados. La lista de reproducción del proveedor no cambia.',
    'sources.keep': 'Conservar fuente',
    'sources.removeConfirm': 'Eliminar fuente',
    'sources.notesTitle': 'Pensado para una biblioteca fiable',
    'sources.notesImports':
      'Las importaciones se ejecutan fuera de la interfaz. Los cambios de la lista y de la guía se ven a la vez, y solo después de una importación correcta. Las fuentes se actualizan aproximadamente cada seis horas mientras IPTV está abierto.',
    'sources.notesGuide':
      'Las guías se procesan en el orden en que las introduces. Los ID de TVG exactos tienen prioridad; las coincidencias de nombre ambiguas quedan sin asignar.',
    'sources.notesOrg':
      'Las fuentes de iptv-org importan las listas oficiales ya preparadas o una selección local de los conjuntos de datos JSON públicos. Los ID de sus canales siguen la convención ChannelId@FeedId, así que puedes añadir una guía XMLTV compatible como en cualquier otra fuente.',
    'phase.waiting': 'En espera',
    'phase.playlist': 'Leyendo la lista',
    'phase.metadata': 'Cargando los datos de iptv-org',
    'phase.selection': 'Seleccionando canales',
    'phase.epg': 'Leyendo la guía',
    'phase.activating': 'Guardando el catálogo',
    'phase.ready': 'Lista',

    'form.eyebrow': 'AMPLÍA TU BIBLIOTECA',
    'form.title': 'Nueva fuente',
    'form.type': 'Tipo de fuente',
    'form.typePlaylist': 'Lista M3U propia',
    'form.typeOrg': 'Catálogo público de iptv-org',
    'form.name': 'Nombre de la fuente',
    'form.namePlaceholder': 'La lista de mi salón',
    'form.namePlaceholderOrg': 'iptv-org · España',
    'form.playlist': 'URL de la lista M3U',
    'form.guides': 'URL de las guías XMLTV',
    'form.guidesHint': 'Opcional · una por línea, hasta cuatro',
    'form.country': 'País predeterminado',
    'form.countryHint': 'Opcional · dos letras, como DE o TR',
    'form.hosts': 'Servidores CDN autorizados',
    'form.hostsHint': 'Opcional · nombres de servidor exactos, uno por línea',
    'form.http': 'Permitir HTTP sin cifrar para esta fuente',
    'form.httpOrg':
      'Incluir emisiones HTTP sin cifrar (gran parte de las emisiones de iptv-org usa HTTP simple)',
    'form.lan': 'Permitir direcciones LAN privadas para esta fuente',
    'form.certificates': 'Aceptar certificados TLS sin verificar para las emisiones de esta fuente',
    'form.trust':
      'Activa estas opciones solo para proveedores y dispositivos de tu red doméstica en los que confíes. Los certificados sin verificar no son más seguros que el HTTP simple. Las direcciones de bucle local, de enlace local y de metadatos siempre están bloqueadas.',
    'form.trustOrg':
      'Las emisiones de iptv-org están en muchos servidores públicos, así que esta fuente puede acceder a cualquier dirección pública por HTTPS, y por HTTP solo si lo activas. Las emisiones públicas suelen usar certificados caducados o autofirmados; acéptalos solo si no te importaría recibir una emisión alterada. Las direcciones de bucle local, privadas, de enlace local y de metadatos siguen bloqueadas.',
    'form.saving': 'Guardando la fuente…',
    'form.submit': 'Añadir fuente e importar',
    'form.privacy':
      'Las URL y las cabeceras de los proveedores se cifran en este dispositivo. Añade solo fuentes a las que tengas permiso para acceder.',

    'validation.required': 'Rellena este campo.',
    'validation.url': 'Introduce una dirección completa que empiece por https:// o http://.',
    'validation.country': 'Usa dos letras, como DE.',
    'validation.hours': 'Los metadatos de iptv-org se pueden actualizar cada 1 a 168 horas.',

    'org.method': 'Método de selección',
    'org.methodPlaylist': 'Listas oficiales (país, categoría, idioma…)',
    'org.methodCatalogue': 'Selección propia de los conjuntos de datos JSON',
    'org.playlistHelp':
      'Descarga las listas ya preparadas que publica iptv-org. Las listas por país siguen la cobertura de emisión, no el origen del canal. Varias selecciones se combinan en una sola fuente.',
    'org.catalogueHelp':
      'Descarga los conjuntos de datos públicos de canales, señales, emisiones y geografía y aplica una única regla fija: el modo de país, las categorías y los idiomas se combinan con Y; los valores de un mismo campo, con O. Los canales para adultos, bloqueados o cerrados y las emisiones con la etiqueta «Geo-blocked» o «Not 24/7» se excluyen de forma predeterminada.',
    'org.listsLoading': 'Cargando las listas de países, categorías e idiomas de iptv-org…',
    'org.listsFailed':
      'No se han podido cargar las listas de iptv-org. Escribe los códigos directamente (por ejemplo, DE, news, deu).',
    'org.pick': 'Añadir…',
    'org.countriesAdd': 'Añadir países',
    'org.countriesHint':
      'Opcional · countries/{code}.m3u; GB equivale a UK; INT y UNDEFINED son especiales',
    'org.countriesHintRequired': 'Obligatorio · códigos de dos letras, GB se acepta como UK',
    'org.mode': 'Modo de país',
    'org.modeStrict': 'Cobertura directa (país, subdivisión, ciudad)',
    'org.modeRegions': 'Cobertura con regiones (EU, EUR…)',
    'org.modeOrigin': 'Origen: canales de los países seleccionados',
    'org.international': 'Incluir señales mundiales e internacionales (r/WW, r/INT)',
    'org.categories': 'Categorías',
    'org.categoriesAdd': 'Añadir categorías',
    'org.categoriesHint': 'Opcional · categories/{id}.m3u',
    'org.categoriesHintAny': 'Opcional · cualquiera de ellas',
    'org.languages': 'Idiomas',
    'org.languagesAdd': 'Añadir idiomas',
    'org.languagesHint': 'Opcional · languages/{code}.m3u con códigos ISO 639-3',
    'org.languagesHintCodes': 'Opcional · códigos ISO 639-3 como deu, tur, eng',
    'org.regions': 'Regiones',
    'org.regionsAdd': 'Añadir regiones',
    'org.regionsHint': 'Opcional · regions/{code}.m3u',
    'org.subdivisions': 'Subdivisiones',
    'org.subdivisionsHint':
      'Opcional · códigos ISO 3166-2 como DE-NW o GB-WLS, tal como se publican',
    'org.cities': 'Ciudades',
    'org.citiesHint': 'Opcional · códigos de ciudad como USNYC',
    'org.files': 'Listas de origen',
    'org.filesHint': 'Opcional · nombres de archivo de iptv-org como us_pluto',
    'org.master': 'Lista general',
    'org.masterHint': 'Opcional · una lista grande',
    'org.masterNone': 'Ninguna',
    'org.masterAll': 'index.m3u · todos los canales',
    'org.masterCountry': 'index.country.m3u · agrupados por país',
    'org.masterCategory': 'index.category.m3u · agrupados por categoría',
    'org.masterLanguage': 'index.language.m3u · agrupados por idioma',
    'org.playlists': 'Listas que se importarán: {list}',
    'org.playlistsInvalid': 'No válidas: {list}',
    'org.noPlaylists':
      'Elige al menos un país, una categoría, un idioma, una región, una subdivisión, una ciudad, una lista de origen o una lista general.',
    'org.excludeGeo': 'Excluir emisiones con la etiqueta «Geo-blocked»',
    'org.excludeNot247': 'Excluir emisiones con la etiqueta «Not 24/7»',
    'org.labelsPlaylist':
      'Las listas oficiales llevan estas etiquetas en el nombre del canal, por ejemplo «[Not 24/7]». Esas entradas se omiten al importar.',
    'org.labelsCatalogue':
      'Las etiquetas proceden de los datos de emisiones de iptv-org. Un canal se mantiene si otra de sus emisiones no tiene etiqueta.',
    'org.excludeAdult': 'Excluir canales para adultos (NSFW)',
    'org.excludeBlocked': 'Excluir canales bloqueados (DMCA, NSFW)',
    'org.excludeClosed': 'Excluir canales cerrados',
    'org.alternatives': 'Conservar cada emisión alternativa como variante',
    'org.hints': 'Pasar los datos de referrer y user-agent a la reproducción',
    'org.group': 'Agrupar canales por',
    'org.groupBoth': 'País / Categoría',
    'org.groupCountry': 'País',
    'org.groupCategory': 'Categoría',
    'org.hours': 'Actualizar los metadatos cada',
    'org.hoursHint': 'Horas · de 1 a 168',
    'org.aliases': 'Alias de países',
    'org.aliasesHint': 'Opcional · uno por línea, como GB=UK',
    'org.api': 'URL base de la API',
    'org.playlistBase': 'URL base de las listas',
    'org.baseHint': 'Avanzado · déjalo vacío para usar {url}',
    'org.errorAliases': 'Escribe un alias de país por línea, como GB=UK.',
    'org.errorBase': 'Las URL base de iptv-org deben ser direcciones HTTPS simples.',
    'org.errorNoPlaylist': 'Selecciona al menos una lista oficial de iptv-org.',
    'org.errorTooMany': 'Selecciona como máximo 32 listas oficiales por fuente.',
    'org.errorNoCountry': 'Selecciona al menos un país para elegir canales del catálogo.',
    'org.errorCountryCode': '«{code}» no es un código de país de dos letras.',
    'org.errorCategoryId': '«{code}» no es un ID de categoría.',
    'org.errorLanguageCode': '«{code}» no es un código de idioma de tres letras.',
    'org.errorRegionCode': '«{code}» no es un código de región válido.',
    'org.errorSubdivisionCode': '«{code}» no es un código de subdivisión válido.',
    'org.errorCityCode': '«{code}» no es un código de ciudad válido.',
    'org.errorFileName': '«{code}» no es un nombre válido de lista de origen.',

    'player.label': 'Reproductor',
    'player.video': 'Reproductor de vídeo de IPTV',
    'player.openingChannel': 'Abriendo canal',
    'player.preparing': 'Abriendo una sesión de reproducción segura…',
    'player.buffering': 'Cargando…',
    'player.reconnecting': 'Volviendo a conectar con la emisión…',
    'player.native': 'Reproduciendo en el reproductor nativo…',
    'player.nextVariant':
      'La emisión {from} no se ha iniciado. Probando la emisión {to} de {total}…',
    'player.noFullscreen': 'La pantalla completa no está disponible en este WebView.',
    'player.start': 'Reproducir canal',
    'player.retry': 'Reintentar canal',
    'player.tryVariant': 'Probar emisión {number}',
    'player.backToChannels': 'Volver a los canales',
    'player.back': 'Atrás',
    'player.liveTv': 'TV EN DIRECTO',
    'player.watching': 'ESTÁS VIENDO',
    'player.live': 'EN DIRECTO',
    'player.controls': 'Controles de reproducción',
    'player.position': 'Posición',
    'player.play': 'Reproducir',
    'player.pause': 'Pausa',
    'player.rewind': 'Retroceder 10 segundos',
    'player.forward': 'Avanzar 10 segundos',
    'player.goLive': 'Ir al directo',
    'player.mute': 'Silenciar',
    'player.unmute': 'Activar sonido',
    'player.volume': 'Volumen',
    'player.time': '{current} / {total}',
    'player.behind': '{time} por detrás del directo',
    'player.atLive': 'En directo',
    'player.stream': 'Emisión',
    'player.variant': 'Variante de emisión',
    'player.variantOption': '{number} de {total}',
    'player.audio': 'Audio',
    'player.audioTrack': 'Pista de audio',
    'player.audioNumber': 'Audio {number}',
    'player.subtitles': 'Subtítulos',
    'player.subtitlesNumber': 'Subtítulos {number}',
    'player.subtitlesOff': 'Desactivados',
    'player.fullscreen': 'Pantalla completa',
    'player.exitFullscreen': 'Salir de pantalla completa',

    'playback.codec':
      'Este dispositivo no puede descodificar esta emisión (códec o contenedor no compatible). Prueba otra variante de emisión u otro canal.',
    'playback.format':
      'El reproductor de este dispositivo no admite el formato de esta emisión. Prueba otra variante de emisión u otro canal.',
    'playback.lost':
      'La conexión con la emisión se ha perdido o ha sido rechazada. Reinténtalo o prueba otra variante de emisión.',
    'playback.policy':
      'Las reglas de red de esta fuente han bloqueado una dirección de emisión. Revisa los ajustes de HTTP y certificados de la fuente.',
    'playback.protected':
      'Esta emisión está protegida (DRM) y no se puede reproducir aquí. Prueba otra variante de emisión u otro canal.',
    'playback.tooLarge': 'La lista de esta emisión supera el límite de tamaño del reproductor.',
    'playback.stopped':
      'La reproducción se ha detenido de forma inesperada. Reinténtalo o prueba otra variante de emisión.',
    'playback.gesture': 'Pulsa «Reproducir» para iniciar este canal.',
    'playback.notStarted':
      'Este dispositivo no ha podido iniciar la emisión. Prueba otra variante de emisión.',
    'playback.notResumed': 'No se ha podido reanudar la emisión. Reintenta el canal.',
    'playback.noMpegts':
      'La reproducción de MPEG-TS no está disponible en el WebView de este sistema.',
    'playback.noHls': 'La reproducción de HLS no está disponible en el WebView de este sistema.',

    'native.retry': 'Reintentar',
    'native.close': 'Cerrar reproductor',
    'native.ended': 'La emisión en directo ha terminado.',
    'native.lost': 'La conexión con la emisión se ha perdido o ha sido rechazada.',
    'native.format': 'Este dispositivo no admite el formato de esta emisión.',
    'native.codec': 'Este dispositivo no puede descodificar esta emisión.',
    'native.audio': 'Este dispositivo no puede reproducir el audio de esta emisión.',
    'native.drm': 'Esta emisión está protegida (DRM) y no se puede reproducir aquí.',
    'native.stopped': 'La reproducción se ha detenido de forma inesperada.',

    'menu.about': 'Acerca de IPTV',
    'menu.services': 'Servicios',
    'menu.hide': 'Ocultar IPTV',
    'menu.hideOthers': 'Ocultar otros',
    'menu.quit': 'Salir de IPTV',
    'menu.file': 'Archivo',
    'menu.closeWindow': 'Cerrar ventana',
    'menu.edit': 'Edición',
    'menu.undo': 'Deshacer',
    'menu.redo': 'Rehacer',
    'menu.cut': 'Cortar',
    'menu.copy': 'Copiar',
    'menu.paste': 'Pegar',
    'menu.selectAll': 'Seleccionar todo',
    'menu.view': 'Visualización',
    'menu.fullscreen': 'Activar o desactivar pantalla completa',
    'menu.window': 'Ventana',
    'menu.minimize': 'Minimizar',
    'menu.zoom': 'Zoom',
    'menu.help': 'Ayuda',

    'error.internal': 'No se ha podido completar la operación. Inténtalo de nuevo.',
    'error.contract': 'La aplicación ha devuelto una respuesta incompatible.',
    'error.runtime': 'Inicia IPTV con la aplicación Tauri, no como un sitio web independiente.',
    'error.preview':
      'Esta es una vista previa de solo lectura. Inicia la aplicación Tauri para importar, guardar y reproducir.',
  },
  native: {
    'The local key store is damaged or unreadable.':
      'El almacén de claves local está dañado o no se puede leer.',
    'The source is not available. Check its URL, connection and approved CDN hosts.':
      'La fuente no está disponible. Comprueba su URL, la conexión y los servidores CDN autorizados.',
    'This network address or redirect is not permitted by the source policy.':
      'Las reglas de la fuente no permiten esta dirección de red o redirección.',
    'The configured resource limit was exceeded.':
      'Se ha superado el límite de recursos configurado.',
    'The operation was cancelled.': 'La operación se ha cancelado.',
    'Another import is already active for this source.':
      'Ya hay otra importación en curso para esta fuente.',
    'The catalogue changed. Reload this window of results.':
      'El catálogo ha cambiado. Vuelve a cargar estos resultados.',
    'The requested item is no longer available.': 'El elemento solicitado ya no está disponible.',
    'This stream format is not supported by this player.':
      'Este reproductor no admite el formato de esta emisión.',
    'Local storage could not complete the operation.':
      'El almacenamiento local no ha podido completar la operación.',
    'The native player could not start.': 'No se ha podido iniciar el reproductor nativo.',
    'The stream did not respond or refused the request. It may be offline, geo-blocked or need another variant.':
      'La emisión no ha respondido o ha rechazado la petición. Puede que esté fuera de línea, bloqueada por región o que necesite otra variante.',
    "A stream address was blocked by this source's network policy (unencrypted HTTP, an unverified certificate, a private address or an unsupported redirect). Adjust the source's permissions if its streams need them.":
      'Las reglas de red de esta fuente han bloqueado una dirección de emisión (HTTP sin cifrar, un certificado sin verificar, una dirección privada o una redirección no admitida). Ajusta los permisos de la fuente si sus emisiones los necesitan.',
    'The database was created by an unsupported application version.':
      'La base de datos se creó con una versión de la aplicación no compatible.',
    'Invalid identifier.': 'Identificador no válido.',
    'Invalid country filter.': 'Filtro de país no válido.',
    'An EPG override requires both feed and channel IDs.':
      'Una asignación manual de EPG necesita el ID de la guía y el del canal.',
    'A channel has more than 32 stream variants; use unique names or TVG IDs.':
      'Un canal tiene más de 32 variantes de emisión. Usa nombres únicos o ID de TVG.',
    'A source URL is invalid.': 'Una URL de la fuente no es válida.',
    'CDN hosts must be exact hostnames, without paths or ports.':
      'Los servidores CDN deben ser nombres exactos, sin rutas ni puertos.',
    'Use token-based URLs rather than URL user-info credentials.':
      'Usa URL con token en lugar de credenciales dentro de la URL.',
    'Use a source name and at most four EPG URLs.':
      'Indica un nombre de fuente y como máximo cuatro URL de EPG.',
    'The default country must be a two-letter country code.':
      'El país predeterminado debe ser un código de país de dos letras.',
    'iptv-org sources use public hosts only; LAN access and CDN lists do not apply.':
      'Las fuentes de iptv-org solo usan servidores públicos. El acceso LAN y las listas de CDN no se aplican.',
    'Playlist input was interrupted or too large.':
      'La lista se ha interrumpido o es demasiado grande.',
    'Playlists must be UTF-8.': 'Las listas deben estar en UTF-8.',
    'A playlist must start with #EXTM3U.': 'Una lista debe empezar por #EXTM3U.',
    'This is a media manifest, not a channel catalogue.':
      'Esto es un manifiesto multimedia, no un catálogo de canales.',
    'A playlist entry has no stream URL.': 'Una entrada de la lista no tiene URL de emisión.',
    'An EXTINF entry has no channel name.': 'Una entrada EXTINF no tiene nombre de canal.',
    'A channel name is empty or too long.':
      'El nombre de un canal está vacío o es demasiado largo.',
    'Invalid tvg-shift.': 'Valor de tvg-shift no válido.',
    'tvg-shift must be within 24 hours.': 'tvg-shift no puede superar las 24 horas.',
    'A stream URL has no EXTINF metadata.': 'Una URL de emisión no tiene metadatos EXTINF.',
    'A channel has an invalid stream URL.': 'Un canal tiene una URL de emisión no válida.',
    'The playlist is empty or incomplete; the previous catalogue was preserved.':
      'La lista está vacía o incompleta. Se ha conservado el catálogo anterior.',
    'Unsafe provider header.': 'Cabecera de proveedor no segura.',
    'Unterminated playlist attribute.': 'Un atributo de la lista no está cerrado.',
    'The XMLTV document is malformed or exceeds a limit.':
      'El documento XMLTV está mal formado o supera un límite.',
    'Invalid XML encoding.': 'Codificación XML no válida.',
    'XMLTV must use UTF-8.': 'XMLTV debe usar UTF-8.',
    'XML document types and external entities are not accepted.':
      'No se aceptan tipos de documento XML ni entidades externas.',
    'XMLTV needs one tv root element.': 'XMLTV necesita un único elemento raíz «tv».',
    'Invalid XMLTV attributes.': 'Atributos XMLTV no válidos.',
    'Invalid XMLTV attribute text.': 'Texto de atributo XMLTV no válido.',
    'An EPG channel has no ID.': 'Un canal de la EPG no tiene ID.',
    'A programme has no channel ID.': 'Un programa no tiene ID de canal.',
    'A programme has no start time.': 'Un programa no tiene hora de inicio.',
    'A programme has no stop time; an explicit end is required.':
      'Un programa no tiene hora de fin. Hay que indicarla de forma explícita.',
    'Invalid programme interval.': 'Intervalo de programa no válido.',
    'Unknown XML entities are not allowed.': 'No se permiten entidades XML desconocidas.',
    'Invalid XMLTV nesting.': 'Anidamiento XMLTV no válido.',
    'The XMLTV feed contains no valid channels.': 'La guía XMLTV no contiene canales válidos.',
    'Invalid XMLTV timestamp.': 'Marca de tiempo XMLTV no válida.',
    'XMLTV timestamps require second precision and a numeric UTC offset.':
      'Las marcas de tiempo XMLTV necesitan segundos y un desfase UTC numérico.',
    'Invalid HLS manifest.': 'Manifiesto HLS no válido.',
    'Invalid HLS URI attribute.': 'Atributo URI de HLS no válido.',
    'Invalid DASH manifest.': 'Manifiesto DASH no válido.',
    'Invalid DASH XML.': 'XML de DASH no válido.',
    'Refresh iptv-org metadata between every hour and every week.':
      'Los metadatos de iptv-org se pueden actualizar entre cada hora y cada semana.',
    'Country selections must be two-letter country codes.':
      'Los países deben indicarse con códigos de dos letras.',
    'Country aliases map one two-letter code to another.':
      'Los alias de países relacionan un código de dos letras con otro.',
    'Category IDs are lowercase slugs such as news.':
      'Los ID de categoría son nombres cortos en minúsculas, como news.',
    'Languages use three-letter ISO 639-3 codes such as deu.':
      'Los idiomas usan códigos ISO 639-3 de tres letras, como deu.',
    'Group the playlist by distinct dimensions.': 'Agrupa la lista por criterios distintos.',
    'Select at least one official iptv-org playlist.':
      'Selecciona al menos una lista oficial de iptv-org.',
    'Select at least one country for an iptv-org catalogue selection.':
      'Selecciona al menos un país para elegir canales del catálogo de iptv-org.',
    'The iptv-org base URL is invalid.': 'La URL base de iptv-org no es válida.',
    'iptv-org base URLs must be plain HTTPS origins, optionally with a path.':
      'Las URL base de iptv-org deben ser direcciones HTTPS simples; pueden incluir una ruta.',
    'Master playlists do not take a code.': 'Las listas generales no llevan código.',
    'Use a two-letter country code, INT or UNDEFINED for country playlists.':
      'Usa un código de país de dos letras, INT o UNDEFINED para las listas por país.',
    'Region codes are short identifiers such as EUR.':
      'Los códigos de región son identificadores cortos, como EUR.',
    'Subdivisions use ISO 3166-2 codes such as DE-NW.':
      'Las subdivisiones usan códigos ISO 3166-2, como DE-NW.',
    'City codes are identifiers such as USNYC.':
      'Los códigos de ciudad son identificadores como USNYC.',
    'Source playlists are named like us_pluto.':
      'Las listas de origen tienen nombres como us_pluto.',
    'The iptv-org data is malformed or exceeds a limit.':
      'Los datos de iptv-org están mal formados o superan un límite.',
    'Unknown or missing country selection; check the iptv-org country list.':
      'La selección de países falta o es desconocida. Consulta la lista de países de iptv-org.',
    "Every stream in the selected playlists was excluded by this source's address policy or label filters; allow HTTP or relax the filters and refresh.":
      'Las reglas de direcciones o los filtros de etiquetas de esta fuente han excluido todas las emisiones de las listas seleccionadas. Permite HTTP o relaja los filtros y actualiza.',
    'The selected iptv-org playlists contain no channels; the previous catalogue was preserved.':
      'Las listas de iptv-org seleccionadas no contienen canales. Se ha conservado el catálogo anterior.',
    'No iptv-org streams match this selection; the previous catalogue was preserved.':
      'Ninguna emisión de iptv-org coincide con esta selección. Se ha conservado el catálogo anterior.',
  },
};
