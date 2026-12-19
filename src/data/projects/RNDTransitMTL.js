export default {
  name: 'RND Transit',
  id: '3,1',
  color: '#0076B3',
  accent: '#FFBA00',
  category: 'Montréal discovery',
  stack: 'Kotlin Multiplatform / Ktor / User testing / Deployment',
  description:
    'Our team of three ran three rounds of user testing and deployed a Montréal trip planner. I designed the interface and wrote the algorithm that picks a surprise destination.',
  routing:
    'For a 30-minute walk, my algorithm estimates how far you can go at your pace. It mixes nearby stops with randomly sampled points and checks the routes with OpenTripPlanner. For transit, it also filters stops by mode and fare zone.',
  links: {
    'Open web app':
      'https://rndtransit-web-preview-428741401354.northamerica-northeast1.run.app',
    GitHub: 'https://github.com/NewWaveOwl/RNDTransitMTL',
    'Routing code':
      'https://github.com/NewWaveOwl/RNDTransitMTL/blob/main/backend/src/main/kotlin/transit/Generation.kt#L156',
    Figma:
      'https://www.figma.com/design/EBOrT92jIVwFv0mB8jeeVY/RndTransit_main?node-id=86-9',
  },
  images: ['TransitMetroTrip.jpg', 'TransitMetroGuidance.jpg'],
  number: 3,
  biome: 'Apps',
};
