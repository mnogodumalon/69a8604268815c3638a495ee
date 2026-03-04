import { useState, useEffect, useMemo, useCallback } from 'react';
import type { Kategorien, Produkte, Teilnehmer, Bestellungen } from '@/types/app';
import { LivingAppsService } from '@/services/livingAppsService';

export function useDashboardData() {
  const [kategorien, setKategorien] = useState<Kategorien[]>([]);
  const [produkte, setProdukte] = useState<Produkte[]>([]);
  const [teilnehmer, setTeilnehmer] = useState<Teilnehmer[]>([]);
  const [bestellungen, setBestellungen] = useState<Bestellungen[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  const fetchAll = useCallback(async () => {
    setError(null);
    try {
      const [kategorienData, produkteData, teilnehmerData, bestellungenData] = await Promise.all([
        LivingAppsService.getKategorien(),
        LivingAppsService.getProdukte(),
        LivingAppsService.getTeilnehmer(),
        LivingAppsService.getBestellungen(),
      ]);
      setKategorien(kategorienData);
      setProdukte(produkteData);
      setTeilnehmer(teilnehmerData);
      setBestellungen(bestellungenData);
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Fehler beim Laden der Daten'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  const kategorienMap = useMemo(() => {
    const m = new Map<string, Kategorien>();
    kategorien.forEach(r => m.set(r.record_id, r));
    return m;
  }, [kategorien]);

  const produkteMap = useMemo(() => {
    const m = new Map<string, Produkte>();
    produkte.forEach(r => m.set(r.record_id, r));
    return m;
  }, [produkte]);

  const teilnehmerMap = useMemo(() => {
    const m = new Map<string, Teilnehmer>();
    teilnehmer.forEach(r => m.set(r.record_id, r));
    return m;
  }, [teilnehmer]);

  return { kategorien, setKategorien, produkte, setProdukte, teilnehmer, setTeilnehmer, bestellungen, setBestellungen, loading, error, fetchAll, kategorienMap, produkteMap, teilnehmerMap };
}