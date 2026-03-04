// AUTOMATICALLY GENERATED TYPES - DO NOT EDIT

export interface Kategorien {
  record_id: string;
  createdat: string;
  updatedat: string | null;
  fields: {
    kategorie_name?: string;
    kategorie_beschreibung?: string;
  };
}

export interface Produkte {
  record_id: string;
  createdat: string;
  updatedat: string | null;
  fields: {
    produkt_name?: string;
    produkt_beschreibung?: string;
    produkt_preis?: number;
    kategorie?: string; // applookup -> URL zu 'Kategorien' Record
  };
}

export interface Teilnehmer {
  record_id: string;
  createdat: string;
  updatedat: string | null;
  fields: {
    teilnehmer_vorname?: string;
    teilnehmer_nachname?: string;
    teilnehmer_email?: string;
    teilnehmer_telefon?: string;
  };
}

export interface Bestellungen {
  record_id: string;
  createdat: string;
  updatedat: string | null;
  fields: {
    teilnehmer?: string; // applookup -> URL zu 'Teilnehmer' Record
    produkte?: string; // applookup -> URL zu 'Produkte' Record
    bestelldatum?: string; // Format: YYYY-MM-DD oder ISO String
    notizen?: string;
  };
}

export const APP_IDS = {
  KATEGORIEN: '69a86023147326925ae92915',
  PRODUKTE: '69a86029036cfe042a91f8de',
  TEILNEHMER: '69a8602aa183991f87cfb8a8',
  BESTELLUNGEN: '69a8602a39e973d1f1d06d7e',
} as const;

// Helper Types for creating new records
export type CreateKategorien = Kategorien['fields'];
export type CreateProdukte = Produkte['fields'];
export type CreateTeilnehmer = Teilnehmer['fields'];
export type CreateBestellungen = Bestellungen['fields'];