import type { PageLogo } from '../types';

export interface UniversityTemplateSlot {
  x: number;
  y: number;
  width: number;
  height: number;
  font: string;
  fontSize: number;
  weight: number;
  color: string;
  alignment: CanvasTextAlign;
  minFontSize: number;
}

export const UNIVERSITY_TEMPLATE = {
  imageUrl: '/assets/aistudio/university-blank.png',
  medicalImageUrl: '/assets/aistudio/Medical-blank.png',
  width: 1080,
  height: 1230,
  scale: 2,
  admissionYearPrinted: false,
  imageContent: {
    collegeLogo: { x: 0.1370, y: 0.0980, width: 0.7240, height: 0.8040 },
    logoScale: {
      college: 0.9,
      page: 0.9,
      gscPlanet: 0.8,
    },
    pageLogos: {
      'gsc-planet': { x: 0.2943, y: 0.2512, width: 0.4155, height: 0.5365 },
      'gscian-system': { x: 0.1670, y: 0.1914, width: 0.6689, height: 0.6689 },
      'gsc-radiantz': { x: 0.0195, y: 0.0195, width: 0.9609, height: 0.9609 },
    },
  },
  colors: {
    yellow: '#FFCC00',
    photoBlue: '#520DD1',
    photoBlueHighlight: '#520DD1',
    medicalPhotoBlue: '#076248',
    medicalPhotoBlueHighlight: '#076248',
    photoOrange: '#FFCC00',
    photoOrangeHighlight: '#FFCC00',
    photoShadow: '#000000',
  },
  slots: {
    photo: {
      x: 0.2843,
      y: 0.2683,
      width: 0.4648,
      height: 0.3951,
      font: 'Inter, "Noto Sans Bengali", sans-serif',
      fontSize: 24,
      weight: 700,
      color: '#FFFFFF',
      alignment: 'center',
      minFontSize: 18,
    },
    admissionYear: {
      x: 0.0600,
      y: 0.4810,
      width: 0.2000,
      height: 0.0650,
      font: 'Inter, "Noto Sans Bengali", sans-serif',
      fontSize: 74,
      weight: 800,
      color: '#FFFFFF',
      alignment: 'center',
      minFontSize: 54,
    },
    underline: {
      x: 0.3074,
      y: 0.6789,
      width: 0.4139,
      height: 0.0065,
      font: 'Inter, "Noto Sans Bengali", sans-serif',
      fontSize: 1,
      weight: 700,
      color: '#FFCC00',
      alignment: 'center',
      minFontSize: 1,
    },
    name: {
      x: 0.2800,
      y: 0.6862,
      width: 0.4400,
      height: 0.0520,
      font: 'Inter, "Noto Sans Bengali", sans-serif',
      fontSize: 52,
      weight: 800,
      color: '#FFFFFF',
      alignment: 'center',
      minFontSize: 18,
    },
    collegeName: {
      x: 0.3200,
      y: 0.7340,
      width: 0.3600,
      height: 0.0250,
      font: 'Inter, "Noto Sans Bengali", sans-serif',
      fontSize: 25,
      weight: 600,
      color: '#FFCC00',
      alignment: 'center',
      minFontSize: 14,
    },
    merit: {
      x: 0.3890,
      y: 0.7667,
      width: 0.2470,
      height: 0.0463,
      font: 'Inter, "Noto Sans Bengali", sans-serif',
      fontSize: 43,
      weight: 800,
      color: '#4D1D14',
      alignment: 'center',
      minFontSize: 20,
    },
    universityName: {
      x: 0.1722,
      y: 0.8244,
      width: 0.6861,
      height: 0.0715,
      font: 'Inter, "Noto Sans Bengali", sans-serif',
      fontSize: 62,
      weight: 800,
      color: '#FFD95A',
      alignment: 'center',
      minFontSize: 24,
    },
    unit: {
      x: 0.4278,
      y: 0.9008,
      width: 0.1620,
      height: 0.0382,
      font: 'Inter, "Noto Sans Bengali", sans-serif',
      fontSize: 35,
      weight: 800,
      color: '#FFFFFF',
      alignment: 'center',
      minFontSize: 18,
    },
    pageLogo: {
      x: 0.7580,
      y: 0.0470,
      width: 0.1660,
      height: 0.1880,
      font: 'Inter, "Noto Sans Bengali", sans-serif',
      fontSize: 1,
      weight: 700,
      color: '#FFFFFF',
      alignment: 'center',
      minFontSize: 1,
    },
    collegeLogo: {
      x: 0.0740,
      y: 0.0470,
      width: 0.1200,
      height: 0.1400,
      font: 'Inter, "Noto Sans Bengali", sans-serif',
      fontSize: 1,
      weight: 700,
      color: '#FFFFFF',
      alignment: 'center',
      minFontSize: 1,
    },
  } satisfies Record<string, UniversityTemplateSlot>,
} as const;

export const PAGE_LOGO_ASSETS: Record<Exclude<PageLogo, 'none'>, string> = {
  'gsc-planet': '/assets/aistudio/GSCPlannet.png',
  'gscian-system': '/assets/aistudio/GSCianSystem.png',
  'gsc-radiantz': '/assets/aistudio/GSCRadiantz.png',
};
