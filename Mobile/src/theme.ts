export const colors = {
  background: '#0F0F14',
  surface: '#1A1A22',
  surfaceAlt: '#24242E',
  border: '#2E2E3A',
  text: '#F4F4F6',
  textMuted: '#9A9AA8',
  primary: '#E50914',
  primaryText: '#FFFFFF',
  accent: '#F5C518',
  success: '#2EBD6B',
  danger: '#FF5A5F',
  seatFree: '#2E2E3A',
  seatTaken: '#4A1D21',
};

export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24 };

export const radius = { sm: 6, md: 10, lg: 16 };

/** Cor da etiqueta de classificação indicativa (padrão brasileiro). */
export function ratingColor(rating: string) {
  switch (rating) {
    case 'L':
      return '#1FA34A';
    case '10':
      return '#1E88E5';
    case '12':
      return '#F9A825';
    case '14':
      return '#EF6C00';
    case '16':
      return '#D32F2F';
    case '18':
      return '#111111';
    default:
      return colors.surfaceAlt;
  }
}
