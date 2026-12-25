import { useEffect, useState } from 'react';
import { AppState } from 'react-native';
import { today, type ISODate } from './dates/dates';

/** Today's date, updated when the app returns to the front on another day. */
export const useToday = (): ISODate => {
  const [date, setDate] = useState(today);
  useEffect(() => {
    const update = () => setDate(today());
    const subscription = AppState.addEventListener('change', update);
    const timer = setInterval(update, 60_000);
    return () => {
      subscription.remove();
      clearInterval(timer);
    };
  }, []);
  return date;
};
