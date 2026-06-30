const UFMT_BLUE = '#003082';
const UFMT_BLUE_MID = '#1565C0';

export const COLORS = {
  primary: UFMT_BLUE,
  primaryMid: UFMT_BLUE_MID,
  primaryLight: '#E8F0FE',
  primaryLighter: '#F0F4FF',
  white: '#FFFFFF',
  surface: '#F4F6FA',
  border: '#DDE3EE',
  textDark: '#1A2742',
  textMid: '#4A5568',
  textLight: '#8A95A8',
  success: '#2E7D32',
  successLight: '#E8F5E9',
  danger: '#C62828',
  dangerLight: '#FFEBEE',
  warning: '#E65100',
  warningLight: '#FFF3E0',
  amber: '#F57F17',
  amberLight: '#FFF8E1',
  pending: '#E53935',
  inProgress: '#F57F17',
  resolved: '#2E7D32',
};

export default {
  light: {
    text: COLORS.textDark,
    background: COLORS.white,
    tint: COLORS.primary,
    tabIconDefault: COLORS.textLight,
    tabIconSelected: COLORS.white,
  },
  dark: {
    text: '#F0F4FF',
    background: '#0D1B3E',
    tint: '#90B4FF',
    tabIconDefault: '#5A6A8A',
    tabIconSelected: '#90B4FF',
  },
};
