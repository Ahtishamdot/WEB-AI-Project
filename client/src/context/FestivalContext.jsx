import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { apiRequest } from '../api/client.js';

const FestivalContext = createContext(null);

export function FestivalProvider({ children }) {
  const [festival, setFestival] = useState(null);
  const [festivalLoading, setFestivalLoading] = useState(true);

  const refreshFestival = useCallback(async () => {
    try {
      const data = await apiRequest('/festival');
      setFestival(data.festival);
      return data.festival;
    } finally {
      setFestivalLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshFestival().catch(() => {});
  }, [refreshFestival]);

  return (
    <FestivalContext.Provider value={{ festival, setFestival, festivalLoading, refreshFestival }}>
      {children}
    </FestivalContext.Provider>
  );
}

export function useFestival() {
  const ctx = useContext(FestivalContext);
  if (!ctx) {
    throw new Error('useFestival must be used inside FestivalProvider');
  }
  return ctx;
}
