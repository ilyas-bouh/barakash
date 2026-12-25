import { useTheme } from '@/ui';

/** Checked for color blindness and contrast on both card backgrounds. */
const LIGHT = { cash: '#0E8F62', gold: '#B57A00', silver: '#3F74CC', crypto: '#C8553D', other: '#8E4A96' };
const DARK = { cash: '#1F9A74', gold: '#C98A00', silver: '#4C7FD0', crypto: '#D0603F', other: '#A865B2' };

export const useChartColors = () => {
  const { isDark } = useTheme();
  const c = isDark ? DARK : LIGHT;
  return { ...c, income: c.cash, expense: c.other };
};
