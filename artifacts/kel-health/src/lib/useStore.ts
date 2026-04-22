import { useEffect, useState } from 'react';
import { store } from './store';

export const useStore = () => {
  const [data, setData] = useState(() => store.get());
  useEffect(() => {
    const update = () => setData(store.get());
    window.addEventListener('kel-store-update', update);
    window.addEventListener('storage', update);
    return () => {
      window.removeEventListener('kel-store-update', update);
      window.removeEventListener('storage', update);
    };
  }, []);
  return data;
};
