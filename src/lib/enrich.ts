import type { EnrichedBestellungen, EnrichedProdukte } from '@/types/enriched';
import type { Bestellungen, Kategorien, Produkte, Teilnehmer } from '@/types/app';
import { extractRecordId } from '@/services/livingAppsService';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function resolveDisplay(url: string | undefined, map: Map<string, any>, ...fields: string[]): string {
  if (!url) return '';
  const id = extractRecordId(url);
  if (!id) return '';
  const r = map.get(id);
  if (!r) return '';
  return fields.map(f => String(r.fields[f] ?? '')).join(' ').trim();
}

interface ProdukteMaps {
  kategorienMap: Map<string, Kategorien>;
}

export function enrichProdukte(
  produkte: Produkte[],
  maps: ProdukteMaps
): EnrichedProdukte[] {
  return produkte.map(r => ({
    ...r,
    kategorieName: resolveDisplay(r.fields.kategorie, maps.kategorienMap, 'kategorie_name'),
  }));
}

interface BestellungenMaps {
  teilnehmerMap: Map<string, Teilnehmer>;
  produkteMap: Map<string, Produkte>;
}

export function enrichBestellungen(
  bestellungen: Bestellungen[],
  maps: BestellungenMaps
): EnrichedBestellungen[] {
  return bestellungen.map(r => ({
    ...r,
    teilnehmerName: resolveDisplay(r.fields.teilnehmer, maps.teilnehmerMap, 'teilnehmer_vorname'),
    produkteName: resolveDisplay(r.fields.produkte, maps.produkteMap, 'produkt_name'),
  }));
}
