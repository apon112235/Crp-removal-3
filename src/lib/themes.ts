export type UiThemeId = 'black' | 'white' | 'green' | 'transparent' | 'lightblue';

export interface UiThemeMeta {
  id: UiThemeId;
  labelBn: string;
  labelEn: string;
  swatchColor: string;
  metaThemeColor: string;
  isLight: boolean;
}

export const UI_THEMES: UiThemeMeta[] = [
  {
    id: 'black',
    labelBn: 'কালো',
    labelEn: 'Black',
    swatchColor: '#0B0E14',
    metaThemeColor: '#0B0E14',
    isLight: false,
  },
  {
    id: 'white',
    labelBn: 'সাদা',
    labelEn: 'White',
    swatchColor: '#FFFFFF',
    metaThemeColor: '#F8FAFC',
    isLight: true,
  },
  {
    id: 'green',
    labelBn: 'সবুজ',
    labelEn: 'Green',
    swatchColor: '#0D211A',
    metaThemeColor: '#071510',
    isLight: false,
  },
  {
    id: 'transparent',
    labelBn: 'ট্রান্সপারেন্ট',
    labelEn: 'Glass',
    swatchColor: 'linear-gradient(135deg, rgba(255,255,255,0.45), rgba(30,41,59,0.65))',
    metaThemeColor: '#0F172A',
    isLight: false,
  },
  {
    id: 'lightblue',
    labelBn: 'নীল',
    labelEn: 'Blue',
    swatchColor: '#1D4ED8',
    metaThemeColor: '#0F2C67',
    isLight: false,
  },
];
