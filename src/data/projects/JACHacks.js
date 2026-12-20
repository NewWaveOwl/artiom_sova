export default {
  name: 'Campus Events',
  id: '-4,-6',
  color: '#006C73',
  accent: '#62AB8E',
  category: 'Event design',
  stack: 'Photoshop / Figma',
  description:
    'I co-organized JAC Hacks 2026 and designed its visual identity. For the JAC Coding Competition, I adapted the print poster for campus screens.',
  links: {
    Figma:
      'https://www.figma.com/design/U7B6UaSUjTXzjTMxDLeNE7/JacHacks2026?node-id=0-1',
    'JAC logo': new URL('../../assets/projects/JacLogo.png', import.meta.url)
      .href,
  },
  thumbnailStrip: true,
  images: [
    'Jac2027.svg',
    'Jac2026.svg',
    'CodingPrint.webp',
    'CodingScreen.webp',
    'CodingStudy.webp',
    'JacSponsorPost.webp',
    'JacSponsorCover.webp',
  ],
  number: 7,
  biome: 'Design',
};
