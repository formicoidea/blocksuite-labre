/**
 * A fictitious 2027 transformation portfolio: sixteen projects, four monthly
 * readings of their phase and spend, and dependencies between them. One link
 * points at a project the reader may not read. Local memory only.
 */

export const SOURCE = 'portefeuille-2027';
export const SOURCE_TITLE = 'Portefeuille 2027';

/** A dependency the reader has no right on: the relation host never titles it. */
export const DENIED_PROJECT = 'projet-fusion-filiales';

export const READINGS = ['09-30', '10-31', '11-30', '12-15'].map(day => ({
  id: day,
  position: Date.parse(`2026-${day}T12:00:00Z`),
}));

export const CATEGORIES = {
  infra: 'Infrastructure',
  data: 'Données',
  apps: 'Applications',
  secu: 'Sécurité',
  orga: 'Organisation',
};
export const DIRECTIONS = {
  dsi: 'DSI',
  fin: 'Finance',
  ops: 'Opérations',
  rh: 'RH',
};
export const PHASES = {
  cadrage: 'Cadrage',
  conception: 'Conception',
  realisation: 'Réalisation',
  deploiement: 'Déploiement',
  clos: 'Clos',
};

export type Project = {
  key: string;
  title: string;
  category: keyof typeof CATEGORIES;
  direction: keyof typeof DIRECTIONS;
  /** k€ */
  budget: number;
  /** weeks */
  duration: number;
  /** 1 to 10; null: not scored yet, excluded from the quadrant. */
  value: number | null;
  /** One per reading; null: not in that reading yet. */
  phases: readonly (keyof typeof PHASES | null)[];
  /** k€ spent at each reading; null: member with no measurement. */
  spent: readonly (number | null)[];
  dependsOn: readonly string[];
};

/**
 * key, title, category, direction, budget k€, weeks, business value,
 * phase per reading, spend per reading, dependencies. Six infrastructure
 * budgets keep the secondary datacenter past the whisker whatever the
 * quartile method. Formation has no spend
 * at the first reading (a gap); the shared services centre joins at the
 * second reading (absent from the first) and has no value score yet.
 */
export const PROJECTS = (
  JSON.parse(`[
  ["cloud", "Migration cloud des serveurs", "infra", "dsi", 520, 40, 7,
    ["conception", "realisation", "realisation", "deploiement"], [80, 170, 290, 410], []],
  ["reseau", "Refonte du réseau des agences", "infra", "ops", 450, 32, 5,
    ["cadrage", "conception", "realisation", "realisation"], [10, 40, 110, 190], ["cloud"]],
  ["sauvegardes", "Sauvegarde et archivage", "infra", "dsi", 380, 20, 6,
    ["realisation", "clos", "clos", "clos"], [260, 360, 375, 378], ["cloud"]],
  ["postes", "Renouvellement des postes de travail", "infra", "dsi", 420, 18, 5,
    ["conception", "realisation", "realisation", "deploiement"], [30, 120, 260, 340], []],
  ["telephonie", "Téléphonie sur IP", "infra", "ops", 400, 22, 4,
    ["realisation", "realisation", "deploiement", "clos"], [180, 260, 330, 385], ["reseau"]],
  ["datacenter", "Datacenter secondaire", "infra", "ops", 1400, 60, 4,
    ["cadrage", "cadrage", "conception", "conception"], [20, 40, 70, 90], []],
  ["entrepot", "Entrepôt de données groupe", "data", "dsi", 610, 36, 9,
    ["realisation", "realisation", "deploiement", "clos"], [300, 420, 540, 600], ["cloud"]],
  ["clients", "Référentiel clients unique", "data", "fin", 380, 24, 8,
    ["conception", "realisation", "realisation", "deploiement"], [60, 140, 230, 320], ["entrepot"]],
  ["pilotage", "Tableau de bord financier", "apps", "fin", 140, 12, 6,
    ["cadrage", "cadrage", "conception", "realisation"], [5, 12, 30, 65], ["entrepot", "clients"]],
  ["portail", "Nouveau portail RH", "apps", "rh", 260, 20, 5,
    ["realisation", "deploiement", "clos", "clos"], [150, 210, 250, 258], ["sso"]],
  ["mobile", "Application mobile terrain", "apps", "ops", 330, 28, 7,
    ["conception", "conception", "realisation", "realisation"], [40, 80, 150, 230], ["reseau", "clients"]],
  ["sso", "Authentification unique", "secu", "dsi", 180, 14, 8,
    ["realisation", "deploiement", "clos", "clos"], [90, 150, 175, 178], ["cloud"]],
  ["continuite", "Plan de continuité d’activité", "secu", "ops", 220, 30, 9,
    ["cadrage", "conception", "conception", "realisation"], [15, 35, 60, 110], ["cloud", "reseau", "datacenter"]],
  ["rgpd", "Conformité RGPD des archives", "secu", "fin", 95, 16, 4,
    ["realisation", "realisation", "deploiement", "clos"], [40, 60, 80, 92], ["entrepot"]],
  ["formation", "Programme de formation au numérique", "orga", "rh", 120, 44, 6,
    ["cadrage", "realisation", "realisation", "realisation"], [null, 20, 45, 70], ["portail"]],
  ["csp", "Centre de services partagés", "orga", "fin", 540, 52, null,
    [null, "cadrage", "cadrage", "conception"], [null, 5, 15, 40], ["pilotage", "portail", "${DENIED_PROJECT}"]]
]`) as readonly (readonly unknown[])[]
).map(
  ([
    key,
    title,
    category,
    direction,
    budget,
    duration,
    value,
    phases,
    spent,
    dependsOn,
  ]) =>
    ({
      key,
      title,
      category,
      direction,
      budget,
      duration,
      value,
      phases,
      spent,
      dependsOn,
    }) as Project
);

/** Present-day cells are the latest reading, as the host would store them. */
export const latest = <T>(values: readonly T[]) => values.at(-1) ?? null;
