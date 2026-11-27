// Fixtures de presentación, contrastados con SRS v2.0. No calculan puntajes ni rachas.
export const modes = [
  {
    name: 'Music Quiz',
    icon: '♪',
    description: 'Reconocé canciones y explorá desafíos musicales.',
  },
  {
    name: 'Geo Quiz',
    icon: '◎',
    description: 'Poné a prueba tu conocimiento de lugares y fechas.',
  },
  {
    name: 'Trivia',
    icon: '?',
    description: 'Respondé preguntas sobre distintos temas.',
  },
]
export const questionnaires = ['música', 'lugares', 'preguntas'].map(
  (topic, i) => ({
    title: `Cuestionario de ${topic}`,
    mode: modes[i].name,
    category: 'Categoría de ejemplo',
  }),
)
export const help = {
  global: [
    'Racha global',
    'Finalizá una actividad de Music Quiz, una de Geo Quiz y una de Trivia en la misma fecha local. Se cuentan partidas terminadas incluso con errores o derrota. Los desafíos musicales del sistema también cumplen la parte musical. Una actividad abandonada no cuenta. Cada contador suma como máximo un día por fecha local; se conservan la mejor racha y el historial.',
  ],
  musical: [
    'Racha musical exclusiva',
    'Finalizá un nivel de reconocimiento diario o una partida del desafío independiente de comparaciones, incluso con derrota. Los cuestionarios musicales comunitarios cumplen la parte musical de la global, pero no esta racha exclusiva. No hay multiplicador ni racha interna de aciertos en los cuestionarios musicales.',
  ],
  activity: [
    'Actividad y distribución',
    '36 partidas terminadas en los 30 días de la muestra, al 08/10/2026: 18 musicales, 10 de Geo Quiz y 8 de Trivia. Las partidas pendientes o descartadas aparecen en el historial, pero no cuentan en esta distribución ni en las rachas.',
  ],
  results: [
    'Resultados comparables',
    'Último y mejor se comparan dentro del mismo modo, modalidad, formato y configuración. Geo Quiz usa cinco rondas y puntos de precisión y tiempo. Trivia distingue cuatro alternativas y autocompletado. Las comparaciones independientes tienen marcas separadas por canciones, artistas y oyentes; no usan la duración ni los puntos de cuestionarios. No se suman puntos de distintos modos como habilidad global. La parametrización de los niveles diarios y el fin de los desafíos independientes siguen pendientes según el SRS.',
  ],
}
