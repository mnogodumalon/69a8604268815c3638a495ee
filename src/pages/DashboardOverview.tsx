import { useState, useMemo } from 'react';
import { useDashboardData } from '@/hooks/useDashboardData';
import { enrichProdukte, enrichBestellungen } from '@/lib/enrich';
import { APP_IDS } from '@/types/app';
import type { Bestellungen, Produkte } from '@/types/app';
import { LivingAppsService, extractRecordId, createRecordUrl } from '@/services/livingAppsService';
import { formatDate, formatCurrency } from '@/lib/formatters';
import { AI_PHOTO_SCAN } from '@/config/ai-features';
import { Skeleton } from '@/components/ui/skeleton';
import { AlertCircle, Plus, Pencil, Trash2, Package, Users, ShoppingCart, Tag, ChevronRight, CalendarDays, StickyNote, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { StatCard } from '@/components/StatCard';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { BestellungenDialog } from '@/components/dialogs/BestellungenDialog';
import { ProdukteDialog } from '@/components/dialogs/ProdukteDialog';

export default function DashboardOverview() {
  const {
    kategorien, produkte, teilnehmer, bestellungen,
    kategorienMap, produkteMap, teilnehmerMap,
    loading, error, fetchAll,
  } = useDashboardData();

  const [selectedBestellung, setSelectedBestellung] = useState<string | null>(null);
  const [bestellungDialogOpen, setBestellungDialogOpen] = useState(false);
  const [editBestellung, setEditBestellung] = useState<Bestellungen | null>(null);
  const [deleteBestellung, setDeleteBestellung] = useState<Bestellungen | null>(null);
  const [produktDialogOpen, setProduktDialogOpen] = useState(false);
  const [editProdukt, setEditProdukt] = useState<Produkte | null>(null);
  const [activeKategorie, setActiveKategorie] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const enrichedProdukte = useMemo(
    () => enrichProdukte(produkte, { kategorienMap }),
    [produkte, kategorienMap]
  );

  const enrichedBestellungen = useMemo(
    () => enrichBestellungen(bestellungen, { teilnehmerMap, produkteMap }),
    [bestellungen, teilnehmerMap, produkteMap]
  );

  const filteredProdukte = useMemo(() => {
    return enrichedProdukte.filter(p => {
      const matchKat = activeKategorie === 'all' || extractRecordId(p.fields.kategorie) === activeKategorie;
      const matchSearch = !searchQuery ||
        (p.fields.produkt_name ?? '').toLowerCase().includes(searchQuery.toLowerCase()) ||
        (p.fields.produkt_beschreibung ?? '').toLowerCase().includes(searchQuery.toLowerCase());
      return matchKat && matchSearch;
    });
  }, [enrichedProdukte, activeKategorie, searchQuery]);

  const sortedBestellungen = useMemo(() =>
    [...enrichedBestellungen].sort((a, b) => {
      const da = a.fields.bestelldatum ?? '';
      const db = b.fields.bestelldatum ?? '';
      return db.localeCompare(da);
    }),
    [enrichedBestellungen]
  );

  const selectedBestellungRecord = useMemo(
    () => sortedBestellungen.find(b => b.record_id === selectedBestellung) ?? null,
    [sortedBestellungen, selectedBestellung]
  );

  const totalUmsatz = useMemo(() => {
    return bestellungen.reduce((sum, b) => {
      const pid = extractRecordId(b.fields.produkte);
      if (!pid) return sum;
      const p = produkteMap.get(pid);
      return sum + (p?.fields.produkt_preis ?? 0);
    }, 0);
  }, [bestellungen, produkteMap]);

  if (loading) return <DashboardSkeleton />;
  if (error) return <DashboardError error={error} onRetry={fetchAll} />;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Bestellverwaltung</h1>
          <p className="text-sm text-muted-foreground mt-0.5">Produkte, Teilnehmer und Bestellungen verwalten</p>
        </div>
        <Button
          onClick={() => { setEditBestellung(null); setBestellungDialogOpen(true); }}
          className="self-start sm:self-auto"
        >
          <Plus size={16} className="mr-1.5" />
          Neue Bestellung
        </Button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatCard
          title="Bestellungen"
          value={String(bestellungen.length)}
          description="Gesamt"
          icon={<ShoppingCart size={18} className="text-muted-foreground" />}
        />
        <StatCard
          title="Produkte"
          value={String(produkte.length)}
          description={`in ${kategorien.length} Kategorien`}
          icon={<Package size={18} className="text-muted-foreground" />}
        />
        <StatCard
          title="Teilnehmer"
          value={String(teilnehmer.length)}
          description="Registriert"
          icon={<Users size={18} className="text-muted-foreground" />}
        />
        <StatCard
          title="Umsatz"
          value={formatCurrency(totalUmsatz)}
          description="Aus Bestellungen"
          icon={<Tag size={18} className="text-muted-foreground" />}
        />
      </div>

      {/* Main workspace: Orders + Detail panel */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">
        {/* Orders list */}
        <div className="lg:col-span-3 rounded-2xl border bg-card overflow-hidden">
          <div className="flex items-center justify-between px-5 py-4 border-b">
            <h2 className="font-semibold text-foreground">Bestellungen</h2>
            <span className="text-xs text-muted-foreground">{sortedBestellungen.length} Einträge</span>
          </div>

          {sortedBestellungen.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 gap-3 text-center px-4">
              <div className="w-12 h-12 rounded-2xl bg-muted flex items-center justify-center">
                <ShoppingCart size={20} className="text-muted-foreground" />
              </div>
              <p className="text-sm font-medium text-foreground">Noch keine Bestellungen</p>
              <p className="text-xs text-muted-foreground">Erstelle die erste Bestellung mit dem Button oben</p>
            </div>
          ) : (
            <div className="divide-y overflow-y-auto max-h-[480px]">
              {sortedBestellungen.map(b => {
                const isSelected = b.record_id === selectedBestellung;
                const pid = extractRecordId(b.fields.produkte);
                const produkt = pid ? produkteMap.get(pid) : null;
                return (
                  <button
                    key={b.record_id}
                    onClick={() => setSelectedBestellung(isSelected ? null : b.record_id)}
                    className={`w-full flex items-center gap-4 px-5 py-3.5 text-left transition-colors hover:bg-muted/50 group ${isSelected ? 'bg-primary/5' : ''}`}
                  >
                    <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${isSelected ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'}`}>
                      <ShoppingCart size={15} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="text-sm font-medium text-foreground truncate">
                          {b.teilnehmerName || 'Unbekannter Teilnehmer'}
                        </p>
                        {b.fields.bestelldatum && (
                          <Badge variant="outline" className="text-xs shrink-0 hidden sm:flex">
                            {formatDate(b.fields.bestelldatum)}
                          </Badge>
                        )}
                      </div>
                      <p className="text-xs text-muted-foreground truncate">
                        {b.produkteName || 'Kein Produkt'}{produkt?.fields.produkt_preis ? ` · ${formatCurrency(produkt.fields.produkt_preis)}` : ''}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        onClick={e => { e.stopPropagation(); setEditBestellung(b); setBestellungDialogOpen(true); }}
                        className="p-1.5 rounded-lg opacity-0 group-hover:opacity-100 hover:bg-muted transition-all"
                        title="Bearbeiten"
                      >
                        <Pencil size={13} className="text-muted-foreground" />
                      </button>
                      <button
                        onClick={e => { e.stopPropagation(); setDeleteBestellung(b); }}
                        className="p-1.5 rounded-lg opacity-0 group-hover:opacity-100 hover:bg-destructive/10 transition-all"
                        title="Löschen"
                      >
                        <Trash2 size={13} className="text-destructive" />
                      </button>
                      <ChevronRight size={14} className={`text-muted-foreground transition-transform ${isSelected ? 'rotate-90' : ''}`} />
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Detail panel */}
        <div className="lg:col-span-2 rounded-2xl border bg-card overflow-hidden flex flex-col">
          {selectedBestellungRecord ? (
            <>
              <div className="flex items-center justify-between px-5 py-4 border-b">
                <h2 className="font-semibold text-foreground">Detail</h2>
                <button
                  onClick={() => setSelectedBestellung(null)}
                  className="p-1 rounded-lg hover:bg-muted transition-colors"
                >
                  <X size={15} className="text-muted-foreground" />
                </button>
              </div>
              <div className="p-5 flex-1 space-y-5">
                {/* Teilnehmer */}
                <div>
                  <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-1.5">Teilnehmer</p>
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-xl bg-primary/10 flex items-center justify-center">
                      <Users size={15} className="text-primary" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-foreground">
                        {selectedBestellungRecord.teilnehmerName || '—'}
                      </p>
                      {(() => {
                        const tid = extractRecordId(selectedBestellungRecord.fields.teilnehmer);
                        const t = tid ? teilnehmerMap.get(tid) : null;
                        return t ? (
                          <p className="text-xs text-muted-foreground">
                            {[t.fields.teilnehmer_email, t.fields.teilnehmer_telefon].filter(Boolean).join(' · ') || ''}
                          </p>
                        ) : null;
                      })()}
                    </div>
                  </div>
                </div>

                {/* Produkt */}
                <div>
                  <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-1.5">Produkt</p>
                  {(() => {
                    const pid = extractRecordId(selectedBestellungRecord.fields.produkte);
                    const p = pid ? produkteMap.get(pid) : null;
                    return (
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-xl bg-muted flex items-center justify-center">
                          <Package size={15} className="text-muted-foreground" />
                        </div>
                        <div>
                          <p className="text-sm font-semibold text-foreground">
                            {selectedBestellungRecord.produkteName || '—'}
                          </p>
                          {p?.fields.produkt_preis != null && (
                            <p className="text-xs text-muted-foreground">{formatCurrency(p.fields.produkt_preis)}</p>
                          )}
                        </div>
                      </div>
                    );
                  })()}
                </div>

                {/* Bestelldatum */}
                {selectedBestellungRecord.fields.bestelldatum && (
                  <div>
                    <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-1.5">Bestelldatum</p>
                    <div className="flex items-center gap-2 text-sm text-foreground">
                      <CalendarDays size={14} className="text-muted-foreground" />
                      {formatDate(selectedBestellungRecord.fields.bestelldatum)}
                    </div>
                  </div>
                )}

                {/* Notizen */}
                {selectedBestellungRecord.fields.notizen && (
                  <div>
                    <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-1.5">Notizen</p>
                    <div className="flex gap-2">
                      <StickyNote size={14} className="text-muted-foreground mt-0.5 shrink-0" />
                      <p className="text-sm text-foreground whitespace-pre-wrap">{selectedBestellungRecord.fields.notizen}</p>
                    </div>
                  </div>
                )}

                <div className="flex gap-2 pt-2">
                  <Button
                    size="sm"
                    variant="outline"
                    className="flex-1"
                    onClick={() => { setEditBestellung(selectedBestellungRecord); setBestellungDialogOpen(true); }}
                  >
                    <Pencil size={13} className="mr-1.5" />
                    Bearbeiten
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    className="flex-1 text-destructive hover:bg-destructive/10 hover:text-destructive border-destructive/30"
                    onClick={() => setDeleteBestellung(selectedBestellungRecord)}
                  >
                    <Trash2 size={13} className="mr-1.5" />
                    Löschen
                  </Button>
                </div>
              </div>
            </>
          ) : (
            <div className="flex flex-col items-center justify-center h-full py-16 px-6 text-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-muted flex items-center justify-center">
                <ChevronRight size={20} className="text-muted-foreground" />
              </div>
              <p className="text-sm font-medium text-foreground">Bestellung auswählen</p>
              <p className="text-xs text-muted-foreground">Klicke auf eine Bestellung, um die Details anzuzeigen</p>
            </div>
          )}
        </div>
      </div>

      {/* Product catalog */}
      <div className="rounded-2xl border bg-card overflow-hidden">
        <div className="flex flex-col sm:flex-row sm:items-center gap-3 px-5 py-4 border-b">
          <div className="flex-1">
            <h2 className="font-semibold text-foreground">Produktkatalog</h2>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <input
              type="text"
              placeholder="Produkte suchen…"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className="h-8 rounded-lg border bg-background px-3 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/30 w-40"
            />
            <Button
              size="sm"
              variant="outline"
              onClick={() => { setEditProdukt(null); setProduktDialogOpen(true); }}
            >
              <Plus size={13} className="mr-1" />
              Produkt
            </Button>
          </div>
        </div>

        {/* Category filter */}
        <div className="flex items-center gap-2 px-5 py-3 border-b overflow-x-auto">
          <button
            onClick={() => setActiveKategorie('all')}
            className={`shrink-0 px-3 py-1 rounded-full text-xs font-medium transition-colors ${activeKategorie === 'all' ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground hover:text-foreground'}`}
          >
            Alle
          </button>
          {kategorien.map(k => (
            <button
              key={k.record_id}
              onClick={() => setActiveKategorie(k.record_id)}
              className={`shrink-0 px-3 py-1 rounded-full text-xs font-medium transition-colors ${activeKategorie === k.record_id ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground hover:text-foreground'}`}
            >
              {k.fields.kategorie_name ?? 'Kategorie'}
            </button>
          ))}
        </div>

        {/* Product grid */}
        {filteredProdukte.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 gap-3 text-center px-4">
            <div className="w-10 h-10 rounded-2xl bg-muted flex items-center justify-center">
              <Package size={18} className="text-muted-foreground" />
            </div>
            <p className="text-sm text-muted-foreground">Keine Produkte gefunden</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-0 divide-y sm:divide-y-0 sm:gap-4 p-0 sm:p-5">
            {filteredProdukte.map(p => {
              const orderCount = bestellungen.filter(b => extractRecordId(b.fields.produkte) === p.record_id).length;
              return (
                <div
                  key={p.record_id}
                  className="group flex sm:flex-col gap-4 sm:gap-3 p-4 sm:p-0 hover:bg-muted/30 sm:hover:bg-transparent transition-colors"
                >
                  <div className="flex sm:flex-col gap-3 flex-1 min-w-0">
                    <div className="w-10 h-10 sm:w-full sm:h-28 rounded-xl sm:rounded-2xl bg-muted flex items-center justify-center shrink-0 sm:shrink">
                      <Package size={16} className="text-muted-foreground sm:hidden" />
                      <Package size={28} className="text-muted-foreground hidden sm:block opacity-30" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-1">
                        <p className="text-sm font-semibold text-foreground truncate">{p.fields.produkt_name ?? '—'}</p>
                        {p.fields.produkt_preis != null && (
                          <span className="text-sm font-bold text-primary shrink-0">{formatCurrency(p.fields.produkt_preis)}</span>
                        )}
                      </div>
                      {p.fields.produkt_beschreibung && (
                        <p className="text-xs text-muted-foreground mt-0.5 line-clamp-2">{p.fields.produkt_beschreibung}</p>
                      )}
                      <div className="flex items-center gap-2 mt-1.5">
                        {p.kategorieName && (
                          <Badge variant="secondary" className="text-xs">{p.kategorieName}</Badge>
                        )}
                        {orderCount > 0 && (
                          <span className="text-xs text-muted-foreground">{orderCount}× bestellt</span>
                        )}
                      </div>
                    </div>
                  </div>
                  <div className="flex sm:hidden items-center gap-1 self-start mt-0.5">
                    <button
                      onClick={() => { setEditProdukt(p); setProduktDialogOpen(true); }}
                      className="p-1.5 rounded-lg hover:bg-muted transition-colors"
                      title="Bearbeiten"
                    >
                      <Pencil size={13} className="text-muted-foreground" />
                    </button>
                  </div>
                  <div className="hidden sm:flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button
                      onClick={() => { setEditProdukt(p); setProduktDialogOpen(true); }}
                      className="flex-1 flex items-center justify-center gap-1 py-1.5 rounded-lg text-xs text-muted-foreground hover:bg-muted hover:text-foreground transition-colors border"
                    >
                      <Pencil size={12} />
                      Bearbeiten
                    </button>
                    <button
                      onClick={() => {
                        setEditBestellung(null);
                        setBestellungDialogOpen(true);
                      }}
                      className="flex items-center justify-center gap-1 py-1.5 px-2 rounded-lg text-xs text-muted-foreground hover:bg-primary/10 hover:text-primary transition-colors border"
                      title="Bestellen"
                    >
                      <Plus size={12} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Dialogs */}
      <BestellungenDialog
        open={bestellungDialogOpen}
        onClose={() => { setBestellungDialogOpen(false); setEditBestellung(null); }}
        onSubmit={async (fields) => {
          if (editBestellung) {
            await LivingAppsService.updateBestellungenEntry(editBestellung.record_id, fields);
          } else {
            await LivingAppsService.createBestellungenEntry(fields);
          }
          fetchAll();
        }}
        defaultValues={editBestellung?.fields}
        teilnehmerList={teilnehmer}
        produkteList={produkte}
        enablePhotoScan={AI_PHOTO_SCAN['Bestellungen']}
      />

      <ProdukteDialog
        open={produktDialogOpen}
        onClose={() => { setProduktDialogOpen(false); setEditProdukt(null); }}
        onSubmit={async (fields) => {
          if (editProdukt) {
            await LivingAppsService.updateProdukteEntry(editProdukt.record_id, fields);
          } else {
            await LivingAppsService.createProdukteEntry(fields);
          }
          fetchAll();
        }}
        defaultValues={editProdukt?.fields}
        kategorienList={kategorien}
        enablePhotoScan={AI_PHOTO_SCAN['Produkte']}
      />

      <ConfirmDialog
        open={!!deleteBestellung}
        title="Bestellung löschen"
        description="Möchtest du diese Bestellung wirklich löschen? Diese Aktion kann nicht rückgängig gemacht werden."
        onConfirm={async () => {
          if (deleteBestellung) {
            await LivingAppsService.deleteBestellungenEntry(deleteBestellung.record_id);
            if (selectedBestellung === deleteBestellung.record_id) setSelectedBestellung(null);
            setDeleteBestellung(null);
            fetchAll();
          }
        }}
        onClose={() => setDeleteBestellung(null)}
      />
    </div>
  );
}

function DashboardSkeleton() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-9 w-36" />
      </div>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[...Array(4)].map((_, i) => <Skeleton key={i} className="h-24 rounded-2xl" />)}
      </div>
      <Skeleton className="h-64 rounded-2xl" />
      <Skeleton className="h-48 rounded-2xl" />
    </div>
  );
}

function DashboardError({ error, onRetry }: { error: Error; onRetry: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center py-24 gap-4">
      <div className="w-12 h-12 rounded-2xl bg-destructive/10 flex items-center justify-center">
        <AlertCircle size={22} className="text-destructive" />
      </div>
      <div className="text-center">
        <h3 className="font-semibold text-foreground mb-1">Fehler beim Laden</h3>
        <p className="text-sm text-muted-foreground max-w-xs">{error.message}</p>
      </div>
      <Button variant="outline" size="sm" onClick={onRetry}>Erneut versuchen</Button>
    </div>
  );
}
