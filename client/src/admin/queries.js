import { useFetch } from '../hooks/useFetch.js';
import { adminApi } from './api.js';

export const day = (date) => date.toISOString().slice(0, 10);

export function relativeRange(choice) {
  const today = new Date();
  const from = new Date(today);
  if (choice === 'year') {
    from.setUTCDate(from.getUTCDate() + 1);
    const wantedDay = from.getUTCDate();
    from.setUTCDate(1);
    from.setUTCFullYear(from.getUTCFullYear() - 1);
    const last = new Date(Date.UTC(from.getUTCFullYear(), from.getUTCMonth() + 1, 0));
    from.setUTCDate(Math.min(wantedDay, last.getUTCDate()));
  } else {
    from.setUTCDate(from.getUTCDate() - Number(choice) + 1);
  }
  return { from: day(from), to: day(today) };
}

export function useAdminGet(path, params) {
  const encoded = new URLSearchParams(params).toString();
  return useFetch(() => adminApi.get(encoded ? path + '?' + encoded : path).then(({ data }) => data), [path, encoded]);
}
