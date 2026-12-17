/**
 * The French wordings the Labre app adds to its catalogue for the series
 * chrome (keys of `DATABASE_SERIES_WORDINGS`). The bench plays the host:
 * it resolves keys here, English fallback otherwise. No em-dash in French.
 */
export const FR: Record<string, string> = {
  'com.labre.database.series.unit.millisecond': '{{count}} milliseconde(s)',
  'com.labre.database.series.unit.second': '{{count}} seconde(s)',
  'com.labre.database.series.unit.minute': '{{count}} minute(s)',
  'com.labre.database.series.unit.hour': '{{count}} heure(s)',
  'com.labre.database.series.unit.day': '{{count}} jour(s)',
  'com.labre.database.series.unit.week': '{{count}} semaine(s)',
  'com.labre.database.series.unit.month': '{{count}} mois',
  'com.labre.database.series.unit.year': '{{count}} an(s)',
  'com.labre.database.series.no-period': 'Aucun relevé',
  'com.labre.database.series.bar': 'Relevés',
  'com.labre.database.series.previous': 'Relevé précédent',
  'com.labre.database.series.next': 'Relevé suivant',
  'com.labre.database.series.latest': 'Dernier',
  'com.labre.database.series.pick': 'Choisir un relevé',
  'com.labre.database.series.compare-with': 'Comparer avec',
  'com.labre.database.series.compare-stop': 'Arrêter la comparaison',
  'com.labre.database.series.past-read-only': 'Relevé antérieur, en lecture',
  'com.labre.context-menu.done': 'Terminer',
  'com.labre.database.series.refused':
    'Vous n’avez pas le droit de faire cela.',
  'com.labre.database.series.conflict':
    'La source a changé entre-temps. Réessayez.',
  'com.labre.database.series.failed':
    'L’action n’a pas abouti. Rien n’a été modifié.',
  'com.labre.database.series.new': 'Nouveau relevé',
  'com.labre.database.series.new.date': 'Date',
  'com.labre.database.series.new.position': 'Position',
  'com.labre.database.series.new.unit': 'En {{unit}}',
  'com.labre.database.series.new.step':
    'Proposé {{step}} après le relevé précédent.',
  'com.labre.database.series.new.exception':
    'Pour cette fois seulement : le pas par défaut reste {{step}}.',
  'com.labre.database.series.new.invalid':
    'Saisissez une date ou une position valide.',
  'com.labre.database.series.new.label': 'Libellé (facultatif)',
  'com.labre.database.series.new.kept':
    '{{count}} fiche(s) conservent {{properties}}.',
  'com.labre.database.series.new.kept-rows': '{{count}} fiche(s) conservées.',
  'com.labre.database.series.new.to-enter': 'À saisir',
  'com.labre.database.series.new.intact':
    'Le relevé du {{period}} reste intact.',
  'com.labre.database.series.new.scope':
    'Pour toute la source, quel que soit le filtre de cette vue.',
  'com.labre.database.series.new.exists':
    'Un relevé existe déjà au {{period}}.',
  'com.labre.database.series.new.open': 'L’ouvrir',
  'com.labre.action.cancel': 'Annuler',
  'com.labre.database.series.new.create': 'Créer et saisir',
  'com.labre.database.series.settings': 'Suivre dans le temps',
  'com.labre.database.series.settings.on': 'Activé',
  'com.labre.database.series.settings.off': 'Désactivé',
  'com.labre.database.rollup.property': 'Propriété',
  'com.labre.database.series.settings.paused': 'En pause',
  'com.labre.database.series.manage.back': 'Retour aux réglages du suivi',
  'com.labre.database.series.manage.scope':
    'Fiches lisibles dans la source · {{count}}',
  'com.labre.database.series.manage.track': 'Suivre une propriété',
  'com.labre.database.series.manage.track-hint':
    'Les valeurs actuelles seront affectées à ce relevé uniquement.',
  'com.labre.database.series.manage.pause': 'Mettre le suivi en pause',
  'com.labre.database.series.manage.kept': 'Relevés conservés · {{count}}',
  'com.labre.database.series.manage.common':
    'Propriétés communes pendant la pause',
  'com.labre.database.series.manage.resume': 'Reprendre le suivi',
  'com.labre.database.series.settings.properties': 'Variables dans le temps',
  'com.labre.database.series.settings.properties-hint':
    'Les autres propriétés restent communes à tous les relevés.',
  'com.labre.database.series.settings.axis': 'Temps',
  'com.labre.database.series.settings.clock': 'Date et heure ({{zone}})',
  'com.labre.database.series.settings.relative': 'Relatif, depuis zéro',
  'com.labre.database.series.settings.step': 'Pas par défaut',
  'com.labre.database.series.settings.first':
    'Les valeurs actuelles appartiennent au relevé',
  'com.labre.database.series.settings.first-hint':
    'Elles forment le premier relevé. Aucune valeur passée n’est inventée.',
  'com.labre.database.series.settings.none':
    'Choisissez au moins une propriété.',
  'com.labre.database.series.settings.start': 'Commencer le suivi',
  'com.labre.action.save': 'Enregistrer',
  'com.labre.database.series.compare.row': 'Fiche',
  'com.labre.database.series.compare.change': 'Écart',
  'com.labre.database.series.compare.no-measure': 'Pas de mesure',
  'com.labre.database.series.compare.complete':
    '{{count}} mesurée(s) sur {{expected}} fiche(s) lisible(s)',
};
