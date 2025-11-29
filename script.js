// ============================================
// Base de Datos de Canciones
// ============================================
const songDatabase = [
  {
    id: 'dmd', 
    title: 'Dime Donde Estás', 
    artist: 'Ejemplo Band',
    key: 'C',
    raw: `[C]Dime [G]dónde [Am]estás
[C]Que te [G]vengo a [Am]buscar
[F]Y quiero verte [G]hoy
[C]No puedo más es[G]perar
[Am]Cada día sin [F]ti
[G]Es un día que [C]perdí`
  },
  {
    id: 'rcm', 
    title: 'Rosas en Mi Corazón', 
    artist: 'Autor X',
    key: 'Am',
    raw: `[Am]Rosas en mi [G]corazón
[F]Llevan tu [E]olor
[Am]Cuando te po[G]ngo en mi can[F]ción
[E]Siento que es[Am]tás aquí
[Dm]Y no me [E]quiero ir
[Am]Nunca de este lu[G]gar`
  },
  {
    id: 'smn', 
    title: 'Suenan Mis Notas', 
    artist: 'Solistas',
    key: 'G',
    raw: `[G]Suenan mis [D]notas al [Em]amar
[C]Y se van a[Am]unque no [D]quieran
[G]Cada acorde [D]es una ver[Em]dad
[C]Que mi alma [Am]te reve[D]la`
  },
  {
    id: 'jpss',
    title: 'Juntos Para Siempre',
    artist: 'Los Románticos',
    key: 'D',
    raw: `[D]Juntos para [A]siempre tú y [Bm]yo
[G]Bajo las es[D]trellas del [A]amor
[D]Nada nos po[A]drá sepa[Bm]rar
[G]Este senti[A]miento es inmortal [D]hoy`
  },
  {
    id: 'cdv',
    title: 'Caminos de Vida',
    artist: 'Folk Urbano',
    key: 'Em',
    raw: `[Em]Caminos de [D]vida que [C]andamos
[G]Historias que [D]nunca olvi[Em]damos
[C]Cada paso [G]es una can[D]ción
[Em]Que canta mi cora[C]zón`
  }
];

// ============================================
// Estado de la Aplicación
// ============================================
let songs = [];
let currentSong = null;
let transposeSteps = 0;
let favorites = [];
let musicianMode = false;
let editingId = null;

// ============================================
// Funciones de Almacenamiento Persistente
// ============================================

/**
 * Guarda las canciones en localStorage
 */
function saveSongsToStorage() {
  try {
    localStorage.setItem('songCodeSongs', JSON.stringify(songs));
    localStorage.setItem('songCodeFavorites', JSON.stringify(favorites));
  } catch (e) {
    console.error('Error guardando en localStorage:', e);
  }
}

/**
 * Carga las canciones desde localStorage
 */
function loadSongsFromStorage() {
  try {
    const savedSongs = localStorage.getItem('songCodeSongs');
    const savedFavorites = localStorage.getItem('songCodeFavorites');
    
    if (savedSongs) {
      songs = JSON.parse(savedSongs);
    } else {
      // Primera vez: usar base de datos inicial
      songs = songDatabase.map(s => ({
        ...s,
        abbreviations: generateAbbreviations(s.title)
      }));
      saveSongsToStorage();
    }
    
    if (savedFavorites) {
      favorites = JSON.parse(savedFavorites);
    }
  } catch (e) {
    console.error('Error cargando desde localStorage:', e);
    songs = songDatabase.map(s => ({
      ...s,
      abbreviations: generateAbbreviations(s.title)
    }));
  }
}

// ============================================
// Constantes para Transposición
// ============================================
const NOTES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const ALT_NOTES = {
  'Db': 'C#',
  'Eb': 'D#',
  'Gb': 'F#',
  'Ab': 'G#',
  'Bb': 'A#'
};

// ============================================
// Funciones de Utilidad
// ============================================

/**
 * Escapa caracteres HTML para prevenir XSS
 */
function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str || '';
  return div.innerHTML;
}

/**
 * Añade automáticamente tildes a las vocales en palabras comunes
 */
function autoAddAccents(text) {
  // Mapa de palabras comunes que llevan tilde
  const accentMap = {
    // Pronombres y adverbios interrogativos/exclamativos
    'como': 'cómo', 'donde': 'dónde', 'cuando': 'cuándo', 'cual': 'cuál',
    'quien': 'quién', 'que': 'qué', 'porque': 'porqué',
    
    // Verbos comunes
    'esta': 'está', 'estas': 'estás', 'estare': 'estaré', 'estaria': 'estaría',
    'sere': 'seré', 'seria': 'sería', 'ire': 'iré', 'iras': 'irás',
    'vendre': 'vendré', 'saldre': 'saldré', 'tendre': 'tendré',
    'podre': 'podré', 'pondre': 'pondré', 'habre': 'habré',
    'dare': 'daré', 'hare': 'haré', 'dire': 'diré',
    'llego': 'llegó', 'paso': 'pasó', 'quedo': 'quedó',
    'amo': 'amó', 'canto': 'cantó', 'bailo': 'bailó',
    
    // Pronombres
    'tu': 'tú', 'mi': 'mí', 'si': 'sí', 'el': 'él',
    'te': 'té', 'de': 'dé', 'se': 'sé',
    
    // Sustantivos y adjetivos comunes
    'corazon': 'corazón', 'razon': 'razón', 'cancion': 'canción',
    'acion': 'ación', 'pasion': 'pasión', 'ilusion': 'ilusión',
    'emocion': 'emoción', 'amor': 'amor', 'dolor': 'dolor',
    'mas': 'más', 'tambien': 'también', 'jamas': 'jamás',
    'despues': 'después', 'ademas': 'además', 'quiza': 'quizá',
    'quizas': 'quizás', 'alla': 'allá', 'aca': 'acá',
    'ahi': 'ahí', 'asi': 'así', 'aun': 'aún',
    'solo': 'sólo', 'cafe': 'café', 'menu': 'menú',
    
    // Palabras específicas de canciones
    'musica': 'música', 'melodia': 'melodía', 'armonia': 'armonía',
    'poesia': 'poesía', 'dia': 'día', 'frio': 'frío',
    'rio': 'río', 'mio': 'mío', 'tio': 'tío',
    'pais': 'país', 'raiz': 'raíz', 'baul': 'baúl'
  };
  
  // No modificar texto dentro de corchetes (acordes)
  const parts = text.split(/(\[[^\]]+\])/g);
  
  return parts.map(part => {
    // Si es un acorde, no modificar
    if (/^\[[^\]]+\]$/.test(part)) {
      return part;
    }
    
    // Dividir en palabras
    let result = part;
    
    // Aplicar tildes a palabras completas (con límites de palabra)
    Object.entries(accentMap).forEach(([without, with_]) => {
      // Buscar la palabra con límites (inicio, fin, espacio, puntuación)
      const regex = new RegExp(`\\b${without}\\b`, 'gi');
      result = result.replace(regex, (match) => {
        // Mantener mayúsculas/minúsculas originales
        if (match[0] === match[0].toUpperCase()) {
          return with_.charAt(0).toUpperCase() + with_.slice(1);
        }
        return with_;
      });
    });
    
    return result;
  }).join('');
}

/**
 * Detecta patrones de acordes en líneas y los formatea correctamente
 */
function autoDetectChords(text) {
  const lines = text.split('\n');
  const result = [];
  
  // Patrones de acordes comunes
  const chordPattern = /\b([CDEFGAB][#b]?(?:m|maj|min|sus|dim|aug|add|[0-9])*)\b/g;
  
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    
    // Si la línea ya tiene corchetes, no modificar
    if (line.includes('[') && line.includes(']')) {
      result.push(line);
      continue;
    }
    
    // Si la línea está vacía, mantenerla
    if (!line) {
      result.push('');
      continue;
    }
    
    // Detectar si la línea contiene solo acordes (línea corta con pocas palabras)
    const words = line.split(/\s+/);
    const matches = line.match(chordPattern);
    
    // Si más del 50% son acordes y hay pocos caracteres, es una línea de acordes
    if (matches && words.length <= 6 && line.length < 40) {
      const chordMatches = words.filter(w => /^[CDEFGAB][#b]?(?:m|maj|min|sus|dim|aug|add|[0-9])*$/.test(w));
      
      if (chordMatches.length / words.length > 0.5) {
        // Es una línea de acordes, formatear
        const formatted = line.replace(chordPattern, '[$1]');
        result.push(formatted);
        continue;
      }
    }
    
    // Si hay acordes mezclados con letra, intentar separarlos
    if (matches && matches.length > 0) {
      let formatted = line;
      
      // Buscar patrones como "C Hola" o "Am mundo"
      formatted = formatted.replace(/\b([CDEFGAB][#b]?(?:m|maj|min|sus|dim|aug|add|[0-9])*)\s+/g, '[$1]');
      
      result.push(formatted);
    } else {
      // Es letra normal
      result.push(line);
    }
  }
  
  return result.join('\n');
}

/**
 * Analiza la canción y sugiere acordes basados en el tono
 */
function suggestChordsForKey(text, key) {
  // Progresiones comunes para cada tonalidad
  const progressions = {
    'C': ['C', 'F', 'G', 'Am', 'Dm', 'Em'],
    'D': ['D', 'G', 'A', 'Bm', 'Em', 'F#m'],
    'E': ['E', 'A', 'B', 'C#m', 'F#m', 'G#m'],
    'F': ['F', 'Bb', 'C', 'Dm', 'Gm', 'Am'],
    'G': ['G', 'C', 'D', 'Em', 'Am', 'Bm'],
    'A': ['A', 'D', 'E', 'F#m', 'Bm', 'C#m'],
    'B': ['B', 'E', 'F#', 'G#m', 'C#m', 'D#m'],
    'Am': ['Am', 'Dm', 'E', 'F', 'C', 'G'],
    'Em': ['Em', 'Am', 'B', 'C', 'G', 'D'],
    'Dm': ['Dm', 'Gm', 'A', 'Bb', 'F', 'C']
  };
  
  const chords = progressions[key] || progressions['C'];
  const lines = text.split('\n');
  const result = [];
  
  let chordIndex = 0;
  
  for (let line of lines) {
    if (line.trim() && !line.includes('[')) {
      // Agregar un acorde al inicio de cada línea de letra
      const chord = chords[chordIndex % chords.length];
      result.push(`[${chord}]${line}`);
      chordIndex++;
    } else {
      result.push(line);
    }
  }
  
  return result.join('\n');
}

/**
 * Genera abreviaturas automáticas para una canción
 */
function generateAbbreviations(title) {
  const clean = title.toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z\s]/g, '');
  
  const words = clean.split(/\s+/).filter(Boolean);
  const initials = words.map(w => w[0]).join('');
  const consonants = clean.replace(/[aeiou\s]/g, '').slice(0, 5);
  const compact = clean.replace(/\s+/g, '');
  
  return [initials, consonants, compact, title.toLowerCase()];
}

/**
 * Genera un ID único basado en el título
 */
function generateId(title) {
  return title.toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]/g, '')
    .slice(0, 10);
}

// ============================================
// Funciones de Transposición
// ============================================

/**
 * Transpone un acorde por N semitonos
 */
function transposeChord(chord, steps) {
  if (!chord || !chord.trim()) return '';
  
  const match = chord.match(/^([A-Ga-g][#b]?)(.*)$/);
  if (!match) return chord;
  
  let root = match[1].toUpperCase();
  const suffix = match[2];
  
  // Normalizar alteraciones
  if (ALT_NOTES[root]) {
    root = ALT_NOTES[root];
  }
  
  const idx = NOTES.indexOf(root);
  if (idx === -1) return chord;
  
  const newIdx = (idx + steps + 120) % 12;
  return NOTES[newIdx] + suffix;
}

// ============================================
// Funciones de Búsqueda
// ============================================

/**
 * Busca canciones por título, artista, ID o abreviaturas
 */
function searchSongs(query) {
  if (!query || !query.trim()) return songs;
  
  const q = query.toLowerCase().trim();
  
  return songs.filter(song => {
    return song.title.toLowerCase().includes(q) ||
           song.artist.toLowerCase().includes(q) ||
           song.id.includes(q) ||
           song.abbreviations.some(abbr => abbr.includes(q) || q.includes(abbr));
  });
}

// ============================================
// Funciones de Renderizado
// ============================================

/**
 * Renderiza la lista de canciones
 */
function renderSongList(songsToShow) {
  const container = document.getElementById('songList');
  const count = document.getElementById('songCount');
  
  count.textContent = `${songsToShow.length} canciones`;
  container.innerHTML = '';
  
  if (songsToShow.length === 0) {
    container.innerHTML = `
      <div style="padding:20px;text-align:center;color:var(--muted)">
        No se encontraron canciones
      </div>
    `;
    return;
  }
  
  songsToShow.forEach(song => {
    const div = document.createElement('div');
    div.className = 'song-item';
    
    if (currentSong && currentSong.id === song.id) {
      div.classList.add('active');
    }
    
    const isFav = favorites.includes(song.id);
    
    div.innerHTML = `
      <div class="title">${isFav ? '⭐ ' : ''}${escapeHtml(song.title)}</div>
      <div class="meta">${escapeHtml(song.artist)} · ${song.key} · ${song.id}</div>
    `;
    
    div.onclick = () => openSong(song.id);
    container.appendChild(div);
  });
}

/**
 * Abre una canción para visualización
 */
function openSong(songId) {
  const song = songs.find(s => s.id === songId);
  if (!song) return;
  
  currentSong = song;
  transposeSteps = 0;
  renderSong();
  updateFavoriteButton();
  
  // Actualizar estado activo en la lista
  renderSongList(searchSongs(document.getElementById('searchInput').value));
}

/**
 * Renderiza la canción actual en el visor
 */
function renderSong() {
  if (!currentSong) return;
  
  const titleEl = document.getElementById('songTitle');
  const metaEl = document.getElementById('songMeta');
  const lyricsEl = document.getElementById('lyricsContainer');
  
  titleEl.textContent = `${currentSong.title} — ${currentSong.artist}`;
  
  const transposedKey = transposeChord(currentSong.key, transposeSteps);
  metaEl.textContent = `Tono: ${transposedKey} ${transposeSteps !== 0 ? `(${transposeSteps > 0 ? '+' : ''}${transposeSteps})` : ''} · ID: ${currentSong.id}`;
  
  lyricsEl.innerHTML = renderLyrics(currentSong.raw, transposeSteps);
}

/**
 * Renderiza la letra con acordes transpuestos
 */
function renderLyrics(raw, steps) {
  const lines = raw.split('\n');
  
  return lines.map(line => {
    if (!line.trim()) {
      return '<div class="lyrics-line"><br></div>';
    }
    
    const tokens = line.split(/(\[[^\]]+\])/g).filter(Boolean);
    const chords = [];
    const lyrics = [];
    
    tokens.forEach(token => {
      if (/^\[[^\]]+\]$/.test(token)) {
        const chord = token.slice(1, -1);
        chords.push(transposeChord(chord, steps));
      } else {
        lyrics.push(token);
        if (chords.length < lyrics.length) {
          chords.push('');
        }
      }
    });
    
    // Asegurar alineación
    while (chords.length < lyrics.length) {
      chords.push('');
    }
    
    const chordHtml = chords.map(c => 
      `<span class="chord">${escapeHtml(c || ' ')}</span>`
    ).join('');
    
    const lyricHtml = lyrics.map(l => escapeHtml(l)).join('');
    
    return `<div class="lyrics-line">
      <div class="chord-row">${chordHtml}</div>
      <div class="lyric-row">${lyricHtml}</div>
    </div>`;
  }).join('');
}

// ============================================
// Funciones de Favoritos
// ============================================

/**
 * Alterna el estado de favorito de la canción actual
 */
function toggleFavorite() {
  if (!currentSong) return;
  
  const idx = favorites.indexOf(currentSong.id);
  if (idx === -1) {
    favorites.push(currentSong.id);
  } else {
    favorites.splice(idx, 1);
  }
  
  // Guardar favoritos
  saveSongsToStorage();
  
  updateFavoriteButton();
  renderSongList(searchSongs(document.getElementById('searchInput').value));
}

/**
 * Actualiza el botón de favoritos
 */
function updateFavoriteButton() {
  const btn = document.getElementById('favoriteBtn');
  if (currentSong && favorites.includes(currentSong.id)) {
    btn.classList.add('active');
    btn.title = 'Quitar de favoritos';
  } else {
    btn.classList.remove('active');
    btn.title = 'Añadir a favoritos';
  }
}

/**
 * Muestra solo las canciones favoritas
 */
function showFavorites() {
  const favSongs = songs.filter(s => favorites.includes(s.id));
  renderSongList(favSongs);
}

// ============================================
// Funciones del Modal
// ============================================

/**
 * Abre el modal para añadir o editar
 */
function openModal(songId = null) {
  const modal = document.getElementById('songModal');
  const modalTitle = document.getElementById('modalTitle');
  
  editingId = songId;
  
  if (songId) {
    // Modo edición
    const song = songs.find(s => s.id === songId);
    if (!song) return;
    
    modalTitle.textContent = 'Editar Canción';
    document.getElementById('inputTitle').value = song.title;
    document.getElementById('inputArtist').value = song.artist;
    document.getElementById('inputKey').value = song.key;
    document.getElementById('inputId').value = song.id;
    document.getElementById('inputLyrics').value = song.raw;
  } else {
    // Modo añadir
    modalTitle.textContent = 'Añadir Nueva Canción';
    document.getElementById('inputTitle').value = '';
    document.getElementById('inputArtist').value = '';
    document.getElementById('inputKey').value = 'C';
    document.getElementById('inputId').value = '';
    document.getElementById('inputLyrics').value = '';
  }
  
  modal.classList.add('active');
}

/**
 * Cierra el modal
 */
function closeModal() {
  document.getElementById('songModal').classList.remove('active');
  editingId = null;
}

/**
 * Abre el modal de confirmación para eliminar
 */
function openDeleteModal() {
  if (!currentSong) {
    alert('Por favor selecciona una canción primero');
    return;
  }
  
  // Cerrar el menú flotante
  document.getElementById('floatingMenu').classList.remove('active');
  
  const modal = document.getElementById('deleteModal');
  const songName = document.getElementById('deleteSongName');
  
  songName.textContent = `"${currentSong.title}" de ${currentSong.artist}`;
  modal.classList.add('active');
}

/**
 * Cierra el modal de eliminación
 */
function closeDeleteModal() {
  document.getElementById('deleteModal').classList.remove('active');
}

/**
 * Elimina la canción actual
 */
function deleteSong() {
  if (!currentSong) return;
  
  const songId = currentSong.id;
  const songTitle = currentSong.title;
  
  // Eliminar de la lista de canciones
  songs = songs.filter(s => s.id !== songId);
  
  // Eliminar de favoritos si está
  favorites = favorites.filter(id => id !== songId);
  
  // Guardar cambios
  saveSongsToStorage();
  
  // Cerrar modal
  closeDeleteModal();
  
  // Limpiar vista actual
  currentSong = null;
  document.getElementById('songTitle').textContent = 'Selecciona una canción';
  document.getElementById('songMeta').textContent = '';
  document.getElementById('lyricsContainer').innerHTML = `
    <div class="empty-state">
      <div class="empty-state-icon">🎸</div>
      <div>La canción "${songTitle}" ha sido eliminada</div>
      <div style="margin-top:12px; font-size:0.9rem">
        Selecciona otra canción de la lista
      </div>
    </div>
  `;
  
  // Actualizar lista
  renderSongList(songs);
  
  // Abrir primera canción si existe
  if (songs.length > 0) {
    setTimeout(() => {
      openSong(songs[0].id);
    }, 1500);
  }
}

/**
 * Guarda la canción (nueva o editada)
 */
function saveSong() {
  const title = document.getElementById('inputTitle').value.trim();
  const artist = document.getElementById('inputArtist').value.trim();
  const key = document.getElementById('inputKey').value;
  let id = document.getElementById('inputId').value.trim();
  let raw = document.getElementById('inputLyrics').value.trim();
  
  // Validación
  if (!title || !artist || !raw) {
    alert('Por favor completa todos los campos obligatorios');
    return;
  }
  
  // Aplicar tildes automáticas a la letra
  raw = autoAddAccents(raw);
  
  // Detectar y agregar acordes automáticamente si no hay muchos
  const chordCount = (raw.match(/\[/g) || []).length;
  if (chordCount < 3) {
    // Si hay pocos acordes, intentar detectarlos y agregar más basados en el tono
    raw = autoDetectChords(raw);
    
    // Si aún no hay suficientes acordes, sugerir basados en la tonalidad
    const newChordCount = (raw.match(/\[/g) || []).length;
    if (newChordCount < 5) {
      const suggestion = confirm('¿Quieres que agreguemos acordes sugeridos basados en el tono ' + key + '?');
      if (suggestion) {
        raw = suggestChordsForKey(raw, key);
      }
    }
  }
  
  // Generar ID si está vacío
  if (!id) {
    id = generateId(title);
  }
  
  // Verificar que el ID no exista (excepto si estamos editando)
  if (!editingId && songs.some(s => s.id === id)) {
    alert('Ya existe una canción con este ID. Por favor usa otro.');
    return;
  }
  
  const song = {
    id,
    title,
    artist,
    key,
    raw,
    abbreviations: generateAbbreviations(title)
  };
  
  if (editingId) {
    // Actualizar canción existente
    const idx = songs.findIndex(s => s.id === editingId);
    if (idx !== -1) {
      songs[idx] = song;
      if (currentSong && currentSong.id === editingId) {
        currentSong = song;
        renderSong();
      }
    }
  } else {
    // Añadir nueva canción
    songs.push(song);
  }
  
  // Guardar en localStorage
  saveSongsToStorage();
  
  closeModal();
  renderSongList(songs);
  
  // Abrir la canción si es nueva
  if (!editingId) {
    openSong(id);
  }
}

// ============================================
// Event Listeners
// ============================================

document.addEventListener('DOMContentLoaded', () => {
  // Cargar canciones guardadas desde localStorage
  loadSongsFromStorage();
  
  // Búsqueda
  document.getElementById('searchBtn').onclick = () => {
    const query = document.getElementById('searchInput').value;
    renderSongList(searchSongs(query));
  };
  
  document.getElementById('searchInput').addEventListener('keyup', (e) => {
    if (e.key === 'Enter') {
      document.getElementById('searchBtn').click();
    }
  });
  
  // Controles de lista
  document.getElementById('showAllBtn').onclick = () => {
    document.getElementById('searchInput').value = '';
    renderSongList(songs);
  };
  
  document.getElementById('favoritesBtn').onclick = showFavorites;
  
  document.getElementById('addSongBtn').onclick = () => openModal();
  
  // Menú flotante
  const menuToggle = document.getElementById('menuToggle');
  const floatingMenu = document.getElementById('floatingMenu');
  const closeMenu = document.getElementById('closeMenu');
  
  menuToggle.onclick = (e) => {
    e.stopPropagation();
    floatingMenu.classList.toggle('active');
  };
  
  closeMenu.onclick = () => {
    floatingMenu.classList.remove('active');
  };
  
  // Cerrar menú al hacer clic fuera
  document.addEventListener('click', (e) => {
    if (!floatingMenu.contains(e.target) && e.target !== menuToggle) {
      floatingMenu.classList.remove('active');
    }
  });
  
  // Transposición desde el menú
  document.getElementById('transposeUpMenu').onclick = () => {
    transposeSteps++;
    renderSong();
  };
  
  document.getElementById('transposeDownMenu').onclick = () => {
    transposeSteps--;
    renderSong();
  };
  
  // Botón de agregar acordes automáticamente
  document.getElementById('autoAddChords').onclick = () => {
    const textarea = document.getElementById('inputLyrics');
    const key = document.getElementById('inputKey').value;
    let text = textarea.value;
    
    if (!text.trim()) {
      alert('Por favor escribe primero la letra de la canción');
      return;
    }
    
    // Aplicar detección automática
    text = autoDetectChords(text);
    
    // Si aún hay pocas notas, sugerir basadas en tonalidad
    const chordCount = (text.match(/\[/g) || []).length;
    if (chordCount < 5) {
      text = suggestChordsForKey(text, key);
    }
    
    // Aplicar tildes
    text = autoAddAccents(text);
    
    textarea.value = text;
    alert('✅ Acordes agregados y tildes aplicadas automáticamente');
  };
  
  // Modo músico desde el menú
  document.getElementById('musicianModeBtnMenu').onclick = () => {
    musicianMode = !musicianMode;
    document.body.classList.toggle('musician-mode', musicianMode);
    
    // Actualizar texto del botón
    const btn = document.getElementById('musicianModeBtnMenu');
    if (musicianMode) {
      btn.innerHTML = '<span class="btn-icon">✅</span><span class="btn-text">Modo Músico Activo</span>';
    } else {
      btn.innerHTML = '<span class="btn-icon">👨‍🎤</span><span class="btn-text">Modo Músico</span>';
    }
  };
  
  // Eliminar canción
  document.getElementById('deleteSongBtn').onclick = openDeleteModal;
  
  // Favoritos
  document.getElementById('favoriteBtn').onclick = toggleFavorite;
  
  // Editar canción
  document.getElementById('editSongBtn').onclick = () => {
    if (currentSong) {
      openModal(currentSong.id);
    }
  };
  
  // Modal
  document.getElementById('closeModal').onclick = closeModal;
  document.getElementById('cancelBtn').onclick = closeModal;
  document.getElementById('saveSongBtn').onclick = saveSong;
  
  // Cerrar modal al hacer clic fuera
  document.getElementById('songModal').onclick = (e) => {
    if (e.target.id === 'songModal') {
      closeModal();
    }
  };
  
  // Modal de eliminación
  document.getElementById('closeDeleteModal').onclick = closeDeleteModal;
  document.getElementById('cancelDeleteBtn').onclick = closeDeleteModal;
  document.getElementById('confirmDeleteBtn').onclick = deleteSong;
  
  // Cerrar modal de eliminación al hacer clic fuera
  document.getElementById('deleteModal').onclick = (e) => {
    if (e.target.id === 'deleteModal') {
      closeDeleteModal();
    }
  };
  
  // Inicializar vista
  renderSongList(songs);
  if (songs.length > 0) {
    openSong(songs[0].id);
  }
});