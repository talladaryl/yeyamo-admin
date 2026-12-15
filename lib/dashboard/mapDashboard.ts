import type { DateRange, Kpi, PopularPlace } from "@/features/analytics/types/analytics";

/**
 * La transformation du tableau de bord : du JSON du serveur vers des cartes lisibles.
 *
 * <p>C7 E5. Le tableau de bord affichait <code>Object.entries(reponse)</code> :
 * le libelle d'une carte etait la cle technique (<code>latestKpis</code>) et sa
 * valeur un <code>JSON.stringify</code> du tableau d'objets, champs internes
 * compris (<code>appliedEventIds</code>, <code>version</code>). Aucune donnee
 * n'etait fausse -- elle n'etait simplement pas traduite.</p>
 *
 * <p>Tout passe maintenant par ce fichier : une forme inattendue ne casse rien et
 * ne s'affiche jamais en JSON brut, elle rend <code>null</code> et la carte
 * concernee dit « Donnee indisponible ».</p>
 */

/** Le fuseau de reference du produit : YeYamo est camerounais, le serveur est en UTC. */
export const DISPLAY_TIME_ZONE = "Africa/Douala";

/**
 * Les libelles des indicateurs connus. Un nom absent d'ici s'affiche tel quel.
 *
 * <p>C6c 0.5. Les noms reellement ecrits par analytics-service sont
 * <code>&lt;domaine&gt;_events</code> : {@code DailyKpiProjection.resolveKpiName} prend le
 * prefixe du type d'evenement et y ajoute <code>_events</code>. Ce sont donc des
 * compteurs journaliers par domaine, et ce sont eux qu'il faut traduire. Les noms en
 * tete de table, plus explicites, sont conserves : ils ne coutent rien et serviront si
 * analytics-service publie un jour de vrais indicateurs nommes.</p>
 *
 * <p>Les domaines d'administration (<code>audit_events</code>, <code>admin_events</code>)
 * restent volontairement absents : ce sont des traces internes, pas des indicateurs de
 * la plateforme, et un nom absent d'ici n'est jamais affiche par
 * {@code features/dashboard/lib/dashboard-view.ts}.</p>
 */
export const KPI_LABELS: Record<string, string> = {
  // Compteurs journaliers par domaine, tels que produits par analytics-service.
  user_events: "Activité des comptes",
  partner_events: "Activité des partenaires",
  place_events: "Activité des lieux",
  event_events: "Activité des sorties",
  catalog_events: "Activité du catalogue",
  content_events: "Activité des contenus",
  post_events: "Activité des publications",
  story_events: "Activité des stories",
  comment_events: "Activité des commentaires",
  interaction_events: "Interactions",
  review_events: "Avis déposés",
  checkin_events: "Visites enregistrées",
  save_events: "Enregistrements",
  booking_events: "Activité des réservations",
  payment_events: "Activité des paiements",
  ticket_events: "Activité de la billetterie",
  active_users: "Utilisateurs actifs",
  daily_active_users: "Utilisateurs actifs du jour",
  monthly_active_users: "Utilisateurs actifs du mois",
  new_users: "Nouvelles inscriptions",
  total_users: "Comptes au total",
  total_places: "Lieux publiés",
  new_places: "Nouveaux lieux",
  total_posts: "Publications",
  new_posts: "Nouvelles publications",
  total_events: "Sorties et événements",
  new_events: "Nouvelles sorties",
  total_bookings: "Réservations",
  new_bookings: "Nouvelles réservations",
  total_partners: "Partenaires",
  new_partners: "Nouveaux partenaires",
  total_check_ins: "Visites enregistrées",
  total_reviews: "Avis déposés",
  gross_booking_value: "Valeur des réservations",
};

export type DashboardKpiCard = {
  kpiName: string;
  /** Le libelle francais, ou le nom technique quand il est inconnu. */
  label: string;
  /** La valeur formatee en fr-FR, ou null quand elle n'est pas lisible. */
  value: string | null;
  /** « 12 déc. 2026, 14:52 », fuseau Africa/Douala, ou null. */
  calculatedAt: string | null;
};

export type DashboardPlaceRow = {
  placeId: string;
  /** Le compteur mis en avant : le score de popularite, formate. */
  score: string;
  views: number;
};

const NUMBER_FORMAT = new Intl.NumberFormat("fr-FR");

/** Un nombre en fr-FR : les milliers separes par une espace fine. */
export function formatNumber(value: number): string {
  return NUMBER_FORMAT.format(value);
}

/**
 * Un instant du serveur, rendu dans le fuseau du produit.
 *
 * <p><code>KpiHistory.calculatedAt</code> est un <code>LocalDateTime</code> :
 * il arrive SANS fuseau (« 2026-12-12T13:52:03 »). Le serveur tourne en UTC,
 * donc l'instant est lu comme tel puis rendu a l'heure de Douala. Une valeur
 * qui porte deja un fuseau est respectee.</p>
 */
export function formatInstant(value: unknown): string | null {
  if (typeof value !== "string" || !value.trim()) return null;
  const hasZone = /(?:Z|[+-]\d{2}:?\d{2})$/.test(value.trim());
  const parsed = new Date(hasZone ? value : `${value.trim()}Z`);
  if (Number.isNaN(parsed.getTime())) return null;
  return new Intl.DateTimeFormat("fr-FR", {
    day: "numeric", month: "short", year: "numeric",
    hour: "2-digit", minute: "2-digit",
    timeZone: DISPLAY_TIME_ZONE,
  }).format(parsed);
}

/**
 * La valeur numerique d'un indicateur.
 *
 * <p><code>kpiValue</code> est une carte libre cote serveur : le plus souvent
 * <code>{ count: 42 }</code>, parfois un nombre direct, parfois un autre nom de
 * champ. On accepte ces trois formes et on refuse le reste -- plutot que de
 * montrer un objet.</p>
 */
export function readKpiValue(raw: unknown): number | null {
  if (typeof raw === "number" && Number.isFinite(raw)) return raw;
  if (!raw || typeof raw !== "object") return null;
  const record = raw as Record<string, unknown>;
  for (const key of ["count", "value", "total", "amount"]) {
    const candidate = Number(record[key]);
    if (record[key] !== undefined && record[key] !== null && Number.isFinite(candidate)) return candidate;
  }
  const first = Object.values(record).find((entry) => Number.isFinite(Number(entry)) && entry !== null && entry !== "");
  return first === undefined ? null : Number(first);
}

function instantValue(value: unknown): number {
  if (typeof value !== "string") return 0;
  const hasZone = /(?:Z|[+-]\d{2}:?\d{2})$/.test(value.trim());
  const parsed = new Date(hasZone ? value : `${value.trim()}Z`).getTime();
  return Number.isNaN(parsed) ? 0 : parsed;
}

/**
 * Les cartes des indicateurs : une par nom, la plus recente l'emporte.
 *
 * <p>Le serveur renvoie les vingt derniers calculs, tous indicateurs confondus :
 * un meme nom y figure plusieurs fois, un jour par ligne. Les afficher tels
 * quels donnerait plusieurs cartes identiques aux valeurs differentes.</p>
 */
export function mapKpiCards(rows: unknown): DashboardKpiCard[] {
  if (!Array.isArray(rows)) return [];
  const latest = new Map<string, Kpi>();
  for (const row of rows) {
    if (!row || typeof row !== "object") continue;
    const kpi = row as Partial<Kpi>;
    const name = typeof kpi.kpiName === "string" ? kpi.kpiName.trim() : "";
    if (!name) continue;
    const previous = latest.get(name);
    if (!previous || instantValue(kpi.calculatedAt) >= instantValue(previous.calculatedAt)) {
      latest.set(name, kpi as Kpi);
    }
  }
  return [...latest.values()]
    .sort((left, right) => instantValue(right.calculatedAt) - instantValue(left.calculatedAt))
    .map((kpi) => {
      const value = readKpiValue(kpi.kpiValue);
      return {
        kpiName: kpi.kpiName,
        label: KPI_LABELS[kpi.kpiName] ?? kpi.kpiName,
        value: value === null ? null : formatNumber(value),
        calculatedAt: formatInstant(kpi.calculatedAt),
      };
    });
}

/** Les lieux populaires. Le serveur ne renvoie pas leur nom : seul l'identifiant est connu. */
export function mapPopularPlaces(rows: unknown): DashboardPlaceRow[] {
  if (!Array.isArray(rows)) return [];
  return rows
    .filter((row): row is PopularPlace => Boolean(row) && typeof row === "object" && "placeId" in row)
    .map((place) => {
      const score = Number(place.popularityScore);
      const views = Number(place.views);
      return {
        placeId: String(place.placeId),
        score: Number.isFinite(score) ? formatNumber(Math.round(score)) : "—",
        views: Number.isFinite(views) ? views : 0,
      };
    });
}

/** La date du jour dans le fuseau du produit, au format AAAA-MM-JJ. */
export function todayAt(timeZone: string = DISPLAY_TIME_ZONE, now: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    year: "numeric", month: "2-digit", day: "2-digit", timeZone,
  }).format(now);
}

/**
 * La periode par defaut : les sept derniers jours, aujourd'hui compris.
 *
 * <p>C7 E5. La barre du haut affichait « 01/06/2024 - 07/06/2024 », ecrit en
 * dur : une date de 2024 sur un tableau de bord de 2026. La periode est
 * maintenant calculee au chargement, dans le fuseau de Douala -- un calcul en
 * UTC decalerait le jour entre minuit et une heure du matin.</p>
 */
export function defaultDashboardRange(now: Date = new Date()): DateRange {
  const to = todayAt(DISPLAY_TIME_ZONE, now);
  const [year, month, day] = to.split("-").map(Number);
  const from = new Date(Date.UTC(year, month - 1, day - 6));
  return { from: from.toISOString().slice(0, 10), to };
}

/** La periode, telle qu'elle s'ecrit dans la barre du haut : « 09/12/2026 - 15/12/2026 ». */
export function formatRangeLabel(range: DateRange): string {
  const day = (value: string) => {
    const parts = value.split("-");
    return parts.length === 3 ? `${parts[2]}/${parts[1]}/${parts[0]}` : value;
  };
  return `${day(range.from)} - ${day(range.to)}`;
}
