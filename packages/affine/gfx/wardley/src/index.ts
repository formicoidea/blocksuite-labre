export {
  WARDLEY_ROLE,
  WARDLEY_ROLES,
  type WardleyRole,
  type WardleyRoleId,
} from './roles';
export { WARDLEY_AUDIT_CRITERIA } from './audit-criteria';
export { wardleyCommandIcons, wardleyCommands } from './commands';
export { wardleyTranslationEntries } from './translations.js';
export {
  WARDLEY_COMPETITION,
  WARDLEY_COMPETITION_TAG_ID,
  WARDLEY_METHOD,
  WARDLEY_METHOD_TAG_ID,
  WARDLEY_NATURE,
  WARDLEY_NATURE_TAG_ID,
  WARDLEY_TAG_DEFS,
} from './natures';
// The method value and the renderer JSON's `{ category, recommendation }`
// pair, both directions, for an importer — and a host reading a map without
// an editor — to write and read the tag without re-deriving the table.
export {
  type WardleyMethodFamily,
  wardleyMethodOf,
  wardleyMethodParts,
  type WardleyMethodParts,
  type WardleyMethodPhase,
} from './method.js';
// The letter and the tag, related in both directions. Exported for the reason
// the presets are: a host laying out or reading a map without an editor —
// labre-mcp does — must be able to say which force a glyph marks without
// re-deriving the mapping from the three labels.
export {
  competitionOfPorterLetter,
  porterLetterOfCompetition,
  type WardleyPorterLetter,
} from './porter-competition';
export { WARDLEY_PROFILES } from './profiles';
export { WARDLEY_NUDGES } from './nudges';
export { WARDLEY_NAMING_CONVENTIONS, WARDLEY_READING } from './reading';
export { WARDLEY_RULES } from './rules';
// What a Wardley artefact is BORN as, shared by the palette and — since the
// morph — by the toolbar that says one artefact differently, so the two can
// never disagree about what a market looks like. The sizes are the notation
// itself, which is why a host laying out a map without an editor needs them.
export {
  WARDLEY_AREA_SIZE,
  wardleyAreaBox,
  wardleyAreaProps,
  type WardleyAreaShape,
  type WardleyArtefactKind,
  wardleyCanonicalBox,
  wardleyCenteredBox,
  wardleyHandleBox,
  wardleyHandleProps,
  wardleyMarketDotBoxes,
  wardleyMarketDotProps,
  wardleyMarketLinkPairs,
  wardleyMarketLinkProps,
  WARDLEY_NODE_LABEL,
  WARDLEY_NODE_SIZE,
  type WardleyLabelledKind,
  WARDLEY_MORPHABLE_KINDS,
  wardleyMorphClears,
  wardleyMorphProps,
  wardleyNodeProps,
  type WardleyPorterArrow,
  wardleyPorterArrowProps,
  wardleyPorterArrows,
  wardleyPorterLetterProps,
} from './presets';
// What an artefact may BECOME: the declared family, the spec the generic morph
// module is registered with, the resolution from a selected group to the node
// inside it, and the two rules a composite morph owes its own parts. Data a
// host can read without an editor.
export {
  WARDLEY_MORPH_FAMILIES,
  WARDLEY_MORPH_SPEC,
  type WardleyMorphKind,
  wardleyMorphComposite,
  wardleyMorphedLabel,
  wardleyNodeOfComponent,
} from './morph';
/**
 * The map's own frame, declared. Public because a host that lays elements out
 * against the plot — labre-mcp does, and so does anything that generates a map
 * without an editor — needs the margins the renderer actually uses, and a
 * second copy of four numbers is a copy that drifts (`templates/maps.ts` says
 * how that went the first time). P3's packaging obligation: a value both
 * consumers read is reachable from the index, never by deep import.
 */
export { WARDLEY_BACKGROUND } from './background';
/**
 * The OWM DSL, both directions — pure functions of text and models, exported
 * for the reason ADR 0012 § P3 gives: the editor command and labre-mcp call the
 * SAME function, and no serialization logic for a Labre framework lives outside
 * this repo. `exportWardleyOwm` is what replaces labre-mcp's own serializer.
 */
export {
  exportWardleyOwm,
  exportWardleyOwmWithWarnings,
  OWM_SCOPE,
  type OwmPlot,
  owmCoordsOf,
  owmPlotOf,
  owmPointOf,
  WARDLEY_OWM_FORMAT_ID,
  type WardleyExportBoard,
  wardleySafeFilename,
} from './export';
export { wardleyBoardFrom } from './export-board';
// The toolbar as pure builders (`docs/adr/0045`), also on `./interchange`.
export {
  WARDLEY_AXIS_SEED,
  WARDLEY_TOOLBOX,
  wardleyAreaElement,
  wardleyAreaPolygonElement,
  wardleyChangeArrowElement,
  wardleyDependencyElement,
  wardleyInertiaElement,
  wardleyMapElement,
  type WardleyMapTexts,
  wardleyMarketElements,
  type WardleyNodeItemKind,
  wardleyNodeElements,
  wardleyPipelineElements,
  wardleyPorterElements,
} from './toolbox.js';
export { importWardleyOwm } from './import';
// The renderer JSON, both ways, pure for the same reason (ADR 0012).
export { exportWardleyRendererJson } from './renderer-json-export';
export { importWardleyRendererJson } from './renderer-json-import';
// The SVG reader that recognises a map (ADR 0032), pure for the same reason:
// labre-mcp calls the very function the command does.
export { importWardleySvg } from './svg-import';
// The half of the export that needs an editor, kept apart from the half that
// does not — the same split C4's and BPMN's indexes make for the same reason:
// what the selection scopes the file to lives here, the serializer next door.
export {
  wardleyBoardOf,
  wardleyExportElementsOf,
  wardleyMapsSelected,
} from './actions';
// Wardley's entries in the interchange registry (`docs/adr/0012`) — the OWM
// DSL both ways, and the visual-tier SVG fallback. Exported whole so a host can
// ask what Wardley can read and write without mounting an editor, and call it
// without one either (P3).
export {
  WARDLEY_INTERCHANGE,
  WARDLEY_JSON_EXPORT,
  WARDLEY_JSON_EXTENSION,
  WARDLEY_JSON_FORMAT,
  WARDLEY_JSON_IMPORT,
  WARDLEY_JSON_MIME,
  WARDLEY_OWM_EXPORT,
  WARDLEY_OWM_EXTENSION,
  WARDLEY_OWM_FORMAT,
  WARDLEY_OWM_IMPORT,
  WARDLEY_OWM_MIME,
  WARDLEY_SVG_FORMAT,
  WARDLEY_SVG_IMPORT,
} from './interchange';
