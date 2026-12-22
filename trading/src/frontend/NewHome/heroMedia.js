import { SITE_API_BASE_URL, siteRecords } from '../siteContent';

export const heroSlides = [
  {
    label: 'LATEST NEWS',
    title: 'CHINT 1000kV/1000MVA Transformer Passes All Tests on First Attempt',
    description: 'Powering reliable infrastructure with smarter, safer and more efficient electrical solutions.',
    image: '/Chint/499478832_1208686280604421_1108528605282731678_n.jpg',
    video: '/video/Comfirm.mp4',
  },
  {
    label: 'SMART ENERGY',
    title: 'Building a More Connected and Sustainable Energy Future',
    description: 'Discover integrated solutions for homes, businesses, utilities and the industries that keep communities moving.',
    image: '/SmartEnergy/home.jpg',
    video: '/video/optimized_video_showroom.mp4',
  },
  {
    label: 'PRODUCT SPOTLIGHT',
    title: 'Reliable Power Distribution for Every Critical Application',
    description: 'From low-voltage protection to intelligent monitoring, our solutions help keep power working when it matters most.',
    image: '/Chint/499703606_1208686037271112_6262228968733182399_n.jpg',
    video: '/video/Comfirm.mp4',
  },
];

export const heroMediaKey = (index, type) => `hero:${index}:${type}`;
export const heroMediaValue = (index, type, records = siteRecords()) => records.find((item) =>
  item.scope === '/' && item.contentKey === heroMediaKey(index, type) && item.language === 'all')?.value
  ?? heroSlides[index][type === 'video' ? 'video' : 'image'];
export const resolveHeroMediaUrl = (value) => value?.startsWith('/site-video/') || value?.startsWith('/image/')
  ? `${SITE_API_BASE_URL}${value}` : value;
