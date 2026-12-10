import brand from '../../assets/brand/brand.json';

export const C = brand.colors;
export const FONTS = brand.fonts;
export const MOTION = brand.motion;
export const BG_GRADIENT = `linear-gradient(165deg, ${C.night} 0%, ${C.royal} 55%, ${C.deepViolet} 100%)`;
export const LINE_GRADIENT = [C.electric, C.violet] as const;
export const FF = {
  headline: `'${FONTS.headline.family}', Impact, sans-serif`,
  ui: `'${FONTS.uiBold.family}', sans-serif`,
  serif: `'${FONTS.subtitle.family}', Georgia, serif`,
  arabic: `'${FONTS.arabic.family}', sans-serif`,
};
