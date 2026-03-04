import type { Bestellungen, Produkte } from './app';

export type EnrichedProdukte = Produkte & {
  kategorieName: string;
};

export type EnrichedBestellungen = Bestellungen & {
  teilnehmerName: string;
  produkteName: string;
};
