export const DEMO_MEDIA = [
  {
    id: 'tt0133093',
    title: 'The Matrix',
    year: '1999',
    type: 'movie',
    score: 4.6,
    accent: '#0E7490',
    genre: 'Ficção científica',
  },
  {
    id: 'tt0903747',
    title: 'Breaking Bad',
    year: '2008',
    type: 'series',
    score: 4.9,
    accent: '#3F6212',
    genre: 'Drama criminal',
  },
  {
    id: 'tt15239678',
    title: 'Duna: Parte Dois',
    year: '2024',
    type: 'movie',
    score: 4.7,
    accent: '#B45309',
    genre: 'Épico',
  },
  {
    id: 'tt15398776',
    title: 'Oppenheimer',
    year: '2023',
    type: 'movie',
    score: 4.5,
    accent: '#9A3412',
    genre: 'Biografia',
  },
  {
    id: 'tt11280740',
    title: 'Ruptura',
    year: '2022',
    type: 'series',
    score: 4.8,
    accent: '#1D4ED8',
    genre: 'Mistério',
  },
  {
    id: 'tt13238346',
    title: 'Vidas Passadas',
    year: '2023',
    type: 'movie',
    score: 4.4,
    accent: '#7C3AED',
    genre: 'Romance',
  },
  {
    id: 'tt14230458',
    title: 'Pobres Criaturas',
    year: '2023',
    type: 'movie',
    score: 4.3,
    accent: '#BE185D',
    genre: 'Fantasia',
  },
  {
    id: 'tt14452776',
    title: 'O Urso',
    year: '2022',
    type: 'series',
    score: 4.7,
    accent: '#B91C1C',
    genre: 'Drama',
  },
]

export const DEMO_FEED = [
  {
    id: 'feed-1',
    user: { name: 'Marina Alves', handle: '@marinalves', initials: 'MA', accent: '#BB2649' },
    action: 'assistiu e avaliou',
    mediaId: 'tt15239678',
    score: 4.5,
    status: 'completed',
    time: 'há 18 min',
    content:
      'Villeneuve transforma deserto em ópera. A fotografia é absurda, o som te engole e o último ato entrega exatamente o tipo de espetáculo que faz valer a pena a sala grande.',
    tags: ['fotografia', 'trilha-sonora'],
    likes: 128,
    comments: 14,
    hasSpoiler: false,
  },
  {
    id: 'feed-2',
    user: { name: 'Caio Nogueira', handle: '@caionog', initials: 'CN', accent: '#2563EB' },
    action: 'reassistiu',
    mediaId: 'tt11280740',
    score: 5,
    status: 'watching',
    time: 'há 1 h',
    content:
      'A segunda temporada leva a premissa a um lugar que eu não esperava. Tem uma virada no episódio final que muda completamente a leitura de tudo que veio antes.',
    tags: ['plot-twist', 'série'],
    likes: 96,
    comments: 31,
    hasSpoiler: true,
  },
  {
    id: 'feed-3',
    user: { name: 'Lia Prado', handle: '@liaprado', initials: 'LP', accent: '#0D9488' },
    action: 'assistiu e avaliou',
    mediaId: 'tt13238346',
    score: 4,
    status: 'completed',
    time: 'há 3 h',
    content:
      'Um filme sobre o que fica no silêncio. Saí do cinema com aquela sensação rara de que uma história pequena conseguiu falar de algo enorme.',
    tags: ['romance', 'cinema-coreano'],
    likes: 74,
    comments: 8,
    hasSpoiler: false,
  },
]

export const WATCHING_NOW = [
  {
    id: 'watch-1',
    title: 'Ruptura',
    current: 6,
    total: 10,
    accent: '#1D4ED8',
    mediaId: 'tt11280740',
  },
  {
    id: 'watch-2',
    title: 'O Urso',
    current: 3,
    total: 8,
    accent: '#B91C1C',
    mediaId: 'tt14452776',
  },
  {
    id: 'watch-3',
    title: 'Breaking Bad',
    current: 42,
    total: 62,
    accent: '#3F6212',
    mediaId: 'tt0903747',
  },
]

export const WEEKLY_RANKING = [
  { mediaId: 'tt0903747', score: 4.9 },
  { mediaId: 'tt11280740', score: 4.8 },
  { mediaId: 'tt15239678', score: 4.7 },
  { mediaId: 'tt0133093', score: 4.6 },
  { mediaId: 'tt14452776', score: 4.5 },
]

export const POPULAR_LISTS = [
  {
    id: 'list-1',
    title: 'Filmes para explodir a cabeça',
    owner: 'Marina Alves',
    count: 24,
    posters: ['tt0133093', 'tt11280740', 'tt14230458'],
  },
  {
    id: 'list-2',
    title: 'Séries para maratonar no fim de semana',
    owner: 'Caio Nogueira',
    count: 18,
    posters: ['tt0903747', 'tt11280740', 'tt14452776'],
  },
  {
    id: 'list-3',
    title: 'Romances que doem do jeito certo',
    owner: 'Lia Prado',
    count: 12,
    posters: ['tt13238346', 'tt14230458', 'tt0133093'],
  },
]

export const PROFILE = {
  user: {
    displayName: 'Usuário Teste',
    handle: '@cinefilo',
    bio: 'Colecionando histórias entre uma sessão de cinema e outra. Ficção científica, dramas humanos e trilhas sonoras que ficam na cabeça.',
    initials: 'UT',
    accent: '#BB2649',
  },
  metrics: [
    { label: 'Filmes', value: '248' },
    { label: 'Episódios', value: '1.842' },
    { label: 'Listas', value: '12' },
    { label: 'Seguidores', value: '384' },
  ],
  statusDistribution: [
    { status: 'watching', value: 18 },
    { status: 'completed', value: 62 },
    { status: 'on_hold', value: 8 },
    { status: 'dropped', value: 4 },
    { status: 'want_to_watch', value: 8 },
  ],
  genres: [
    { label: 'Ficção científica', value: 82 },
    { label: 'Drama', value: 67 },
    { label: 'Suspense', value: 54 },
    { label: 'Animação', value: 32 },
  ],
  favorites: ['tt0133093', 'tt0903747', 'tt15239678', 'tt13238346'],
}

export const STATUS_META = Object.freeze({
  watching: { label: 'Assistindo', tone: 'watching' },
  completed: { label: 'Concluído', tone: 'completed' },
  on_hold: { label: 'Pausado', tone: 'on-hold' },
  dropped: { label: 'Dropado', tone: 'dropped' },
  want_to_watch: { label: 'Planejado', tone: 'planned' },
})

export function getDemoMedia(mediaId) {
  return DEMO_MEDIA.find((media) => media.id === mediaId) ?? null
}
