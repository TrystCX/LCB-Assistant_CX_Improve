import { ProtoHunter } from "./ProtoHunter.mjs";
import { ChargerHunter } from "./ChargerHunter.mjs";
import { KnightHunter } from "./KnightHunter.mjs";
import { DiceHunter } from "./DiceHunter.mjs";
import { JetHunter } from "./JetHunter.mjs";
import { ADVANCED_HUNTER_CLASSES } from "./AdvancedHunters.mjs?v=20261207-a4-square-surround";
import { ROSTER_HUNTER_CLASSES } from "./RosterHunter.mjs?v=20261206-summoner-opening";
import { Ama10Hunter } from "./Ama10Hunter.mjs";

export const HUNTER_CLASSES = [ProtoHunter, ChargerHunter, KnightHunter, DiceHunter, JetHunter, ...ADVANCED_HUNTER_CLASSES, ...ROSTER_HUNTER_CLASSES, Ama10Hunter];
export const PENDING_NAME_CODES = Object.freeze(new Set([
  // Names are supplied by the season roster; keep this empty so configured
  // entries are eligible for floor draws immediately.
]));

function hunterCodeSort(first, second) {
  const parse = (code) => {
    const match = String(code || "").match(/^([A-Z])-(\d+)$/);
    return match ? { group: match[1], number: Number(match[2]) } : { group: "Z", number: Number.MAX_SAFE_INTEGER };
  };
  const a = parse(first.code); const b = parse(second.code);
  return a.group.localeCompare(b.group) || a.number - b.number || String(first.id).localeCompare(String(second.id));
}

const definitions = HUNTER_CLASSES.map((HunterClass) => {
  const sample = new HunterClass();
  return {
    id: sample.id,
    code: sample.code || "",
    name: sample.name,
    displayName: sample.displayName || sample.name,
    description: sample.description,
    color: sample.color,
    pendingName: PENDING_NAME_CODES.has(sample.code || ""),
  };
});

// Keep the prototype dog visually separate, then present numbered hunters in
// stable code order. Entries whose names are not confirmed are grouped last.
const DEFAULT_HUNTER_DEFINITIONS = Object.freeze([
  ...definitions.filter((definition) => definition.id === "proto"),
  ...definitions.filter((definition) => definition.id !== "proto" && !definition.pendingName).sort(hunterCodeSort),
  ...definitions.filter((definition) => definition.pendingName).sort(hunterCodeSort),
]);
export const HUNTER_GRADES = Object.freeze(["S", "A", "B", "C"]);
export let HUNTER_DEFINITIONS = DEFAULT_HUNTER_DEFINITIONS;

export function cleanHunterDisplayName(value) {
  return String(value || "").trim().replace(/^(?:S|A|B|C)(?:-\d+)?(?:\s*[·:：-]\s*|\s+)/i, "");
}

export function buildHunterCatalog(config, defaults = DEFAULT_HUNTER_DEFINITIONS) {
  const entries = config?.hunters && typeof config.hunters === "object" && !Array.isArray(config.hunters)
    ? config.hunters : {};
  const excluded = new Set((Array.isArray(config?.excludedHunterIds) ? config.excludedHunterIds : [])
    .map((id) => String(id).trim().toLowerCase()));
  const byId = new Map(defaults.map((definition) => [definition.id, definition]));
  const order = [...new Set([...Object.keys(entries), ...byId.keys()])];
  const profiles = order.filter((id) => byId.has(id) && !excluded.has(String(id).toLowerCase())).map((id) => {
    const original = byId.get(id);
    const entry = entries[id] || {};
    const requestedGrade = String(entry.grade || "").trim().toUpperCase();
    const originalGrade = String(original.code || "").split("-")[0].toUpperCase();
    const grade = HUNTER_GRADES.includes(requestedGrade) ? requestedGrade
      : HUNTER_GRADES.includes(originalGrade) ? originalGrade : "C";
    const text = (key, fallback) => typeof entry[key] === "string" && entry[key].trim() ? entry[key].trim() : fallback;
    return { ...original, grade, name: text("name", original.name),
      displayName: text("displayName", text("name", original.displayName)),
      description: text("description", original.description) };
  });
  // Stable sorting preserves the editable file's order within each grade.
  profiles.sort((a, b) => HUNTER_GRADES.indexOf(a.grade) - HUNTER_GRADES.indexOf(b.grade));
  const counts = new Map();
  return Object.freeze(profiles.map((profile) => {
    const number = (counts.get(profile.grade) || 0) + 1;
    counts.set(profile.grade, number);
    return Object.freeze({ ...profile, code: `${profile.grade}-${number}` });
  }));
}

export function configureHunterCatalog(config, { allowedIds = null } = {}) {
  const catalog = buildHunterCatalog(config);
  HUNTER_DEFINITIONS = allowedIds
    ? Object.freeze(catalog.filter(({ id }) => allowedIds.includes(id)))
    : catalog;
  return HUNTER_DEFINITIONS;
}

export function hunterDefinition(id) {
  return HUNTER_DEFINITIONS.find((definition) => definition.id === id) || HUNTER_DEFINITIONS[0];
}
export function createHunter(id, position = null) {
  const HunterClass = HUNTER_CLASSES.find((candidate) => new candidate().id === id) || ProtoHunter;
  return new HunterClass(position);
}
