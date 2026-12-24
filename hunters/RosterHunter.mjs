import { HunterBase } from "./HunterBase.mjs";
import { nextLorentzLaserSweep } from "./lorentz-laser.mjs?v=20261206-lorentz-ember";
import { pathBetween, mimicArtifactMoveCommands } from "./AdvancedHunters.mjs?v=20261206-kingdom-wave";
import { BEAST_ARTIFACT_IDS, BEAST_FOOT, rollBeastArtifact } from "./artifact-random.mjs";
import { centerSymmetricNode, oppositePlayerMovementNode } from "./center-symmetry.mjs";
import { gridRangeNodes } from "./grid-ranges.mjs";
import { terminalWaveRow } from "../effects/terminal-wave.mjs?v=20261206-kingdom-wave";
import {
  buildTacticalMap,
  chooseCoordinatedMoves,
  choosePursuitPlan,
  hasGraphContext,
  isLuredContext,
} from "./tactical-ai.mjs";

function nodesOf(context) { return Array.isArray(context.nodes) ? context.nodes : []; }
function memoryOf(context) { return context.memory && typeof context.memory === "object" ? context.memory : {}; }
function randomOf(context) { return typeof context.random === "function" ? context.random : Math.random; }
function moveAlongRoute(context, from, target, budget = 1, unitId = "primary") {
  if (context.skipMovement) return [];
  const path = pathBetween(context, from, target);
  if (path.length < 2) return [];
  const commands = new HunterBase(from).move({ ...context, hunter: from, path, moveBudget: budget });
  return unitId === "primary" ? commands : commands.map((command) => ({ ...command, unitId }));
}
function chooseNode(context, candidates, occupied = new Set()) {
  const available = candidates.filter((node) => node?.id && !occupied.has(node.id));
  if (!available.length) return null;
  const random = randomOf(context);
  return available[Math.min(available.length - 1, Math.max(0, Math.floor(random() * available.length)))];
}
function unitPosition(context, unitId) {
  return (context.units || []).find((unit) => unit.unitId === unitId && unit.alive !== false)?.position || null;
}
function nodesInColumn(context, column) {
  return nodesOf(context).filter((node) => Number(node.column) === Number(column));
}

// New season entries that do not need a bespoke state machine yet still use
// the same declarative turn contract as the existing advanced hunters.
export function createRosterHunterClass(profile) {
  return class RosterHunter extends HunterBase {
    get id() { return profile.id; }
    get code() { return profile.code || ""; }
    get name() { return profile.name; }
    get description() { return profile.description; }
    get color() { return profile.color || "red"; }
    get offMapExample() { return Boolean(profile.noBody); }

    movesThisTurn() { return Math.max(0, Number(profile.moves || 1)); }
    spawnPosition(context = {}) {
      if (profile.mirrorPlayer) return centerSymmetricNode(nodesOf(context), context.player)?.id || null;
      if (profile.laser) {
        const nodes = nodesOf(context);
        if (!nodes.length) return null;
        const rows = nodes.map((node) => Number(node.row));
        const columns = nodes.map((node) => Number(node.column));
        const centerRow = (Math.min(...rows) + Math.max(...rows)) / 2;
        const centerColumn = (Math.min(...columns) + Math.max(...columns)) / 2;
        return nodes.reduce((best, node) => {
          const distance = Math.hypot(Number(node.row) - centerRow, Number(node.column) - centerColumn);
          return !best || distance < best.distance ? { id: node.id, distance } : best;
        }, null)?.id || null;
      }
      return profile.noBody ? null : super.spawnPosition(context);
    }

    spawnUnits(context = {}) {
      if (profile.hiddenUnitCount) {
        const occupied = new Set([context.player, this.position].filter(Boolean));
        const commands = [];
        for (let index = 0; index < Number(profile.hiddenUnitCount) - 1; index += 1) {
          const node = chooseNode(context, nodesOf(context), occupied);
          if (!node) break;
          occupied.add(node.id);
          commands.push({ type: "spawn", unitId: `corpse-${index + 2}`, hunterId: profile.id, position: node.id, role: "hidden-corpse", hidden: true });
        }
        return commands;
      }
      if (profile.structurePrinciple) {
        const occupied = new Set([context.player, this.position].filter(Boolean));
        const candidates = nodesOf(context).filter((node) => !occupied.has(node.id))
          .sort((first, second) => Number(context.lineDistances?.[second.id] || 0) - Number(context.lineDistances?.[first.id] || 0));
        const target = candidates[0];
        return target ? [{ type: "spawn", unitId: "mechanist-partner", hunterId: "mechanist", position: target.id, role: "structure-principle", stationary: true }] : [];
      }
      return [];
    }

    shouldSteal(turn, memory) {
      return profile.stealEvery && turn > 0 && turn % profile.stealEvery === 0
        && memory.fangDemandTurn !== turn && !memory.fangItemDemandPending;
    }

    move(context = {}, attackContext = context) {
      const commands = [];
      const turn = Number(context.turn || this.steps || 0);
      const memory = context.memory && typeof context.memory === "object" ? context.memory : {};
      const lured = isLuredContext(context, attackContext);
      if (profile.guessGame && (memory.zubaSolved || memory.pursuitTriggered
        || (turn > 0 && Number(context.ap ?? 8) <= 0) || Number(memory.zubaGuessesLeft ?? 3) <= 0)) return [];
      if (profile.laser) {
        memory.lorentzNodeId = context.hunter || this.position;
        const sweep = nextLorentzLaserSweep(nodesOf(context), context.renderPoints || {}, memory, memory.lorentzNodeId, context.lorentzCenter);
        return sweep ? [{ type: "effect", effect: "lorentz-laser", ...sweep, turn, centerNodeId: memory.lorentzNodeId }] : [];
      }
      if (this.shouldSteal(turn, memory)) {
        memory.fangDemandTurn = turn;
        return [{ type: "effect", effect: "fang-steal-demand", turn }];
      }
      if (profile.stealEvery && memory.fangItemDemandPending) return [];
      if (!context.skipMovement && profile.stealEvery && Number(memory.fangArtifact?.remainingUses) > 0) {
        const artifact = memory.fangArtifact;
        if (artifact.id === "m15" && turn < Number(memory.fangHornReadyTurn || 0)) return [];
        const moves = mimicArtifactMoveCommands(context, this.position, artifact.id, "primary", profile.name, {
          consumeArtifact: false, targetPreference: "geometry", stolen: true, remainingUses: artifact.remainingUses
        });
        if (!moves.some((command) => command.type === "move")) {
          if (artifact.id === "m15") {
            memory.fangHornReadyTurn = turn + 3;
            return [{ type: "effect", effect: "fang-horn-stalled", until: turn + 3 }];
          }
          return [];
        }
        artifact.remainingUses -= 1;
        return [{ type: "use-item", itemId: artifact.id, automatic: true, consume: false, reason: "老尖牙使用已夺取的加工品" }, ...moves];
      }

      if (profile.kingdomAura) {
        const smart = this.smartPathMove(context, {
          budget: 1,
          style: "gatekeeper",
          attackContext,
          threatZoneFn: (landingId, tmap) => new Set(gridRangeNodes(tmap.nodes, tmap.effectiveId(landingId), 8).map((n) => n.id)),
          extraBonusFn: (plan, tmap) => {
            const aura = gridRangeNodes(tmap.nodes, tmap.effectiveId(plan.landing), 8).map((n) => n.id);
            return aura.includes(context.player) ? 180 : 0;
          },
        });
        const routeMoves = smart || moveAlongRoute(context, this.position, context.player, 1);
        const move = routeMoves.at(-1);
        const centerNodeId = move && move.mode !== "portal" ? this.twistedDestination(context, move.to) || move.to : move?.to || this.position;
        const nodeIds = gridRangeNodes(nodesOf(context), centerNodeId, 8).map((node) => node.id);
        memory.kingdomCenter = centerNodeId;
        memory.kingdomNodes = nodeIds;
        return [...routeMoves, { type: "effect", effect: "kingdom", nodeIds, centerNodeId, itemMovement: "forbidden" }];
      }
      if (profile.randomArtifact) {
        const planned = memory.beastNextArtifact || context.mimicArtifact;
        const known = planned === BEAST_FOOT || BEAST_ARTIFACT_IDS.includes(planned);
        const artifact = known ? planned : rollBeastArtifact(randomOf(context), context.artifactWeights);
        memory.lastRandomArtifact = artifact;
        memory.lastRandomArtifactOffered = !known;
        if (artifact === BEAST_FOOT) {
          const smart = this.smartPathMove(context, { budget: 1, style: "balanced", attackContext });
          const moves = smart || moveAlongRoute(context, this.position, context.player, 1);
          return moves.map((command) => !known ? { ...command, random: true } : command);
        }
        return mimicArtifactMoveCommands(context, this.position, artifact, "primary", profile.name, { tactical: !lured })
          .map((command) => command.type === "move" && !known ? { ...command, random: true } : command);
      }
      if (profile.hiddenUnitCount) {
        const extras = (context.units || []).filter((unit) => unit.hunterId === profile.id && unit.unitId !== "primary" && unit.alive !== false && unit.position);
        if (!context.skipMovement && !lured && hasGraphContext(context) && extras.length > 0) {
          const tmap = buildTacticalMap(context);
          if (tmap.byId.has(this.position) && tmap.byId.has(context.player)) {
            const specs = [
              { unitId: "primary", position: this.position, budget: 1, lastNodeId: memory.aiLastNodes?.primary || null },
              ...extras.map((unit) => ({
                unitId: unit.unitId,
                position: unit.position,
                budget: 1,
                lastNodeId: memory.aiLastNodes?.[unit.unitId] || null,
              })),
            ];
            const coordinated = chooseCoordinatedMoves(tmap, context, specs);
            if (coordinated.length) return coordinated;
          }
        }
        const commands = moveAlongRoute(context, this.position, context.player, 1);
        for (const unit of extras) {
          commands.push(...moveAlongRoute(context, unit.position, context.player, 1, unit.unitId));
        }
        return commands;
      }
      if (profile.hiddenMineCount) {
        const nodes = nodesOf(context);
        const currentPlayer = nodes.find((node) => node.id === context.player);
        const playerMoved = context.playerMoved !== false && Array.isArray(context.playerPath) && context.playerPath.length > 1;
        if (!playerMoved || !currentPlayer) return [];
        const adjacent = (a, b) => Math.max(Math.abs(a.row - b.row), Math.abs(a.column - b.column)) <= 1;
        if (!memory.summonerLastRevealNode) {
          const candidates = nodes.filter((node) => node.id !== this.position && !node.disabled && !node.blocked && !adjacent(node, currentPlayer));
          const allowed = new Set(candidates.map(({ id }) => id));
          const mines = new Set((memory.hiddenMineNodeIds || []).filter((id) => allowed.has(id)));
          while (mines.size < Number(profile.hiddenMineCount)) {
            const node = chooseNode(context, candidates, mines);
            if (!node) break;
            mines.add(node.id);
          }
          memory.hiddenMineNodeIds = [...mines];
        }
        const mineSet = new Set(memory.hiddenMineNodeIds);
        const revealed = memory.summonerRevealedCounts ||= {};
        const queue = [currentPlayer];
        const queued = new Set([currentPlayer.id]);
        for (const node of queue) {
          revealed[node.id] ??= nodes.filter((other) => mineSet.has(other.id) && adjacent(node, other)).length;
          if (revealed[node.id] !== 0) continue;
          for (const neighbor of nodes) {
            if (!queued.has(neighbor.id) && adjacent(node, neighbor)) {
              queued.add(neighbor.id);
              queue.push(neighbor);
            }
          }
        }
        memory.summonerLastRevealNode = currentPlayer.id;
        return [{ type: "effect", effect: "summoner-reveal", nodeIds: Object.keys(revealed), counts: { ...revealed }, persistent: true, turn }];
      }
      if (profile.hazardColumns === "left-to-right") return this.moveColumnHazard(context, memory, turn, "blackSnakeLanes", "black-snake-fire", "column");
      if (profile.hazardRows === "top-to-bottom") return this.moveRowHazard(context, memory, turn, "terminalWaves", "terminal-wave", "row");
      if (profile.mirrorPlayer) return this.moveMirror(context, memory, turn);
      if (profile.structurePrinciple) return this.moveMechanist(context, memory, turn, attackContext);
      const mode = profile.moveMode || "path";
      if (mode === "static") return commands;
      if (mode === "random-global") return [...commands, ...this.moveByMode(context, mode, 1)];
      if (mode === "mirror") {
        const path = Array.isArray(context.path) ? context.path : [];
        return path.length > 1 ? [...commands, { type: "move", from: this.position, to: path[1], mode: "path", consumeMove: true }] : commands;
      }
      const budget = Math.max(0, Math.floor(profile.moves ?? context.moveBudget ?? 1));
      const smart = budget > 0 ? this.smartPathMove(context, { budget, style: "balanced", attackContext }) : null;
      return [...commands, ...(smart || super.move({ ...context, moveBudget: profile.moves ?? context.moveBudget }))];
    }

    attack(context = {}) {
      const memory = context.memory || {};
      if (profile.guessGame) {
        const outOfActions = Number(context.turn || 0) > 0 && Number(context.ap ?? 8) <= 0;
        const outOfGuesses = Number(memory.zubaGuessesLeft ?? 3) <= 0;
        return !memory.zubaSolved && !memory.pursuitTriggered && (outOfActions || outOfGuesses)
          ? [{ type: "attack", target: context.player, trigger: "zuba-failed-guess" }]
          : [];
      }
      if (profile.hiddenMineCount && memory.summonerLastRevealNode && memory.hiddenMineNodeIds?.includes(context.player)) {
        return [{ type: "attack", target: context.player, trigger: "hidden-summon" }];
      }
      if (profile.hazardColumns === "left-to-right" && (memory.blackSnakeFireNodeIds || []).includes(context.player)) {
        return [{ type: "attack", target: context.player, trigger: "black-snake-fire" }];
      }
      if (profile.hazardRows === "top-to-bottom") {
        const player = nodesOf(context).find((node) => node.id === context.player);
        const hit = player && memory.terminalWaves
          ? memory.terminalWaves.some(({ position }) => position === terminalWaveRow(player.row - (context.hazardRowOffset ?? 0)))
          : memory.terminalWaveNodeIds?.includes(context.player);
        if (hit) return [{ type: "attack", target: context.player, trigger: "terminal-wave" }];
      }
      if (profile.mirrorPlayer) {
        return (context.hunter || this.position) === context.player
          ? [{ type: "attack", target: context.player, trigger: "death-will-mirror" }]
          : [];
      }
      if (profile.structurePrinciple && context.unitId !== "mechanist-partner"
        && memory.mechanistTarget && Number(context.turn) >= Number(memory.mechanistDueTurn || 0)) {
        const target = nodesOf(context).find((node) => node.id === memory.mechanistTarget);
        const player = nodesOf(context).find((node) => node.id === context.player);
        const hit = target && player && (Number(target.row) === Number(player.row) || Number(target.column) === Number(player.column));
        return hit ? [{ type: "attack", target: context.player, trigger: "mechanist-engineering-star", effect: "skill_2", animation: "skill_2" }] : [];
      }
      if (profile.laser) {
        const sweepHit = (context.memory?.lorentzSweepNodeIds || []).includes(context.player);
        const beamHit = (context.memory?.lorentzBeamNodeIds || []).includes(context.player);
        if (sweepHit) return [{ type: "attack", target: context.player, trigger: "lorentz-laser-sweep" }];
        return beamHit ? [{ type: "attack", target: context.player, trigger: "lorentz-laser-beam" }] : [];
      }
      const attacks = super.attack(context);
      if (profile.attackRange && context.hunter && context.player) {
        const hunter = (context.nodes || []).find((node) => node.id === context.hunter);
        const player = (context.nodes || []).find((node) => node.id === context.player);
        if (hunter && player && Math.abs(Number(hunter.row) - Number(player.row)) + Math.abs(Number(hunter.column) - Number(player.column)) <= Number(profile.attackRange)) {
          return [{ type: "attack", kind: "pursuit", target: context.player, trigger: "range" }];
        }
      }
      return attacks;
    }

    moveColumnHazard(context, memory, turn, memoryKey, effectName, axis) {
      const nodes = nodesOf(context);
      // The two islands are separated by a visual gap, not a playable column.
      const laneAt = (node) => Number(node[axis]) - (node.mapLayer === "ember" ? 1 : 0);
      const values = nodes.map(laneAt).filter(Number.isFinite);
      const columns = context.hazardColumns;
      if (!values.length && !columns) return [];
      const min = columns ? 1 : Math.min(...values);
      const max = columns || Math.max(...values);
      const lanes = Array.isArray(memory[memoryKey]) ? memory[memoryKey] : [];
      const spawned = !context.advanceExistingHazardsOnly && turn > 0 && (turn - 1) % 3 === 0
        && !lanes.some((lane) => Number(lane.bornTurn) === turn);
      memory[memoryKey] = lanes
        .map((lane) => ({ ...lane, position: Number(lane.position) + 1 }))
        .filter((lane) => lane.position >= min && lane.position <= max);
      if (spawned) memory[memoryKey].push({ bornTurn: turn, position: min, id: `${effectName}-${turn}` });
      const activeColumns = new Set(memory[memoryKey].map((lane) => lane.position));
      const nodeIds = nodes.filter((node) => activeColumns.has(laneAt(node))).map((node) => node.id);
      memory.blackSnakeFireNodeIds = nodeIds;
      const spawnNodeIds = spawned ? nodes.filter((node) => laneAt(node) === min).map((node) => node.id) : [];
      // An empty update also clears the previous fire markers when the last lane leaves.
      return [{ type: "effect", effect: effectName, axis, nodeIds, spawned, spawnNodeIds, lanes: memory[memoryKey] }];
    }

    moveRowHazard(context, memory, turn, memoryKey, effectName, axis) {
      const nodes = nodesOf(context);
      const laneAt = (node) => terminalWaveRow(node[axis] - (context.hazardRowOffset ?? 0));
      const values = nodes.map(laneAt).filter(Number.isFinite);
      const rows = context.hazardRows;
      if (!values.length && !rows) return [];
      const min = rows ? 1 : Math.min(...values);
      const max = rows || Math.max(...values);
      const lanes = (memory[memoryKey] || [])
        .map((lane) => ({ ...lane, position: Number(lane.position) + 1 }))
        .filter((lane) => lane.position <= max);
      if (!context.advanceExistingHazardsOnly && turn > 0 && (turn - 1) % 3 === 0 && !lanes.some((lane) => Number(lane.bornTurn) === turn)) {
        lanes.push({ bornTurn: turn, position: min, id: `${effectName}-${turn}` });
      }
      memory[memoryKey] = lanes;
      const activeRows = new Set(lanes.map(({ position }) => position));
      const nodeIds = nodes.filter((node) => activeRows.has(laneAt(node))).map((node) => node.id);
      memory.terminalWaveNodeIds = nodeIds;
      return [{ type: "effect", effect: effectName, axis, nodeIds, lanes }];
    }

    moveMirror(context, memory, turn) {
      const commands = [];
      const targetPoint = !context.skipMovement && !context.primaryStunned && context.playerMoved !== false
        ? oppositePlayerMovementNode(nodesOf(context), this.position, context.playerPath, context.playerMovementNodes)
        : null;
      const target = targetPoint?.id || this.position;
      if (target && target !== this.position) {
        commands.push({ type: "move", from: this.position, to: target, toPoint: targetPoint, unitId: "primary", mode: "center-symmetry", ignorePath: true, consumeMove: true });
      }
      const liveProto = (context.units || []).some((unit) => unit.unitId === "death-will-proto" && unit.alive !== false);
      const proto = (context.units || []).find((unit) => unit.unitId === "death-will-proto" && unit.alive !== false);
      if (proto?.position) commands.push(...moveAlongRoute(context, proto.position, context.player, 1, proto.unitId));
      if (!context.primaryStunned && turn >= 3 && !memory.deathWillProtoSpawned && !liveProto) {
        const occupied = new Set([context.player, target, ...(context.units || []).map((unit) => unit.position)].filter(Boolean));
        const candidates = nodesOf(context).filter((node) => !occupied.has(node.id)).sort((a, b) => Number(context.lineDistances?.[b.id] || 0) - Number(context.lineDistances?.[a.id] || 0));
        if (candidates[0]) {
          commands.push({ type: "spawn", unitId: "death-will-proto", hunterId: "proto", position: candidates[0].id, role: "summon" });
          memory.deathWillProtoSpawned = true;
        }
      }
      return commands;
    }

    moveMechanist(context, memory, turn, attackContext = context) {
      const commands = [];
      const lured = isLuredContext(context, attackContext);
      const partnerPosition = unitPosition(context, "mechanist-partner");
      const previousTurn = Math.max(0, turn - Number(!context.primaryStunned));
      const partnerStunned = context.stunnedUnits?.has("mechanist-partner");
      let partnerBudget = 0;
      if (partnerPosition) {
        const partnerTurn = Number(memory.mechanistPartnerTurns ?? previousTurn) + Number(!partnerStunned);
        memory.mechanistPartnerTurns = partnerTurn;
        if (!partnerStunned && partnerTurn > 1) {
          partnerBudget = partnerTurn - 1;
          commands.push({ type: "effect", effect: "mechanist-partner-mobile", unitId: "mechanist-partner" });
        }
      }

      const activeCrossTarget = memory.mechanistTarget ? nodesOf(context).find((n) => n.id === memory.mechanistTarget) : null;
      const crossHazardBonus = (plan, tmap) => {
        if (!activeCrossTarget) return 0;
        // 尽量避免堵死十字星内，反而将玩家往十字星行列内驱赶
        const playerNode = tmap.byId.get(context.player);
        if (!playerNode) return 0;
        const playerInCross = Number(playerNode.row) === Number(activeCrossTarget.row) || Number(playerNode.column) === Number(activeCrossTarget.column);
        return playerInCross ? 120 : 0;
      };

      if (!context.skipMovement && !lured && hasGraphContext(context) && partnerPosition && partnerBudget > 0) {
        const tmap = buildTacticalMap(context);
        if (tmap.byId.has(this.position) && tmap.byId.has(partnerPosition) && tmap.byId.has(context.player)) {
          const coordinated = chooseCoordinatedMoves(tmap, context, [
            { unitId: "primary", position: this.position, budget: 1, lastNodeId: memory.aiLastNodes?.primary || null },
            { unitId: "mechanist-partner", position: partnerPosition, budget: partnerBudget, lastNodeId: memory.aiLastNodes?.["mechanist-partner"] || null },
          ]);
          if (coordinated.length) commands.push(...coordinated);
          else {
            commands.push(...moveAlongRoute(context, this.position, context.player, 1));
            commands.push(...moveAlongRoute(context, partnerPosition, context.player, partnerBudget, "mechanist-partner"));
          }
        } else {
          commands.push(...moveAlongRoute(context, this.position, context.player, 1));
          commands.push(...moveAlongRoute(context, partnerPosition, context.player, partnerBudget, "mechanist-partner"));
        }
      } else {
        const primarySmart = this.smartPathMove(context, { budget: 1, style: "balanced", attackContext, extraBonusFn: crossHazardBonus });
        commands.push(...(primarySmart || moveAlongRoute(context, this.position, context.player, 1)));
        if (partnerPosition && partnerBudget > 0) {
          const partnerSmart = this.smartPathMove(context, { startId: partnerPosition, unitId: "mechanist-partner", budget: partnerBudget, style: "aggressive", attackContext, extraBonusFn: crossHazardBonus });
          commands.push(...(partnerSmart || moveAlongRoute(context, partnerPosition, context.player, partnerBudget, "mechanist-partner")));
        }
      }

      if (context.primaryStunned) return commands;
      if (memory.mechanistTarget && Number(memory.mechanistDueTurn) === turn) {
        commands.push({ type: "effect", effect: "mechanist-star", nodeId: memory.mechanistTarget, turn, active: true, expiresTurn: turn });
        memory.mechanistTarget = null;
      } else if (turn >= 1 && turn % 2 === 1) {
        const target = chooseNode(context, nodesOf(context).filter((node) => !node.disabled && !node.blocked));
        if (target) {
          memory.mechanistTarget = target.id;
          memory.mechanistDueTurn = turn + 1;
          commands.push({ type: "effect", effect: "mechanist-star", nodeId: target.id, turn: turn + 1, active: false, expiresTurn: turn + 1 });
        }
      }
      return commands;
    }
  };
}

export const ROSTER_HUNTER_PROFILES = Object.freeze([
  { id: "b1", code: "B-1", name: "“邪魔的利刃”", description: "每回合沿路线移动1格。国度持续覆盖自身所在格及周围8格。国度内禁用加工品，徒步可沿道路经过连续空地", moves: 1, kingdomAura: true },
  { id: "zuba", code: "C-9", name: "祖巴伊达姆，从往昔来", description: "每回合沿路线移动1格；玩家每回合可提交是否答对；有3次猜测机会，答对则消失，行动力耗尽或猜错三次触发追猎", moves: 1, guessGame: true },
  { id: "fang", code: "B-11", name: "“老尖牙”", description: "每回合沿路线移动1格；每第3回合可以夺取玩家一件加工品；夺取后使用该加工品进行移动；拒绝交付则触发追猎", moves: 1, stealEvery: 3 },
  { id: "beast", code: "B-12", name: "“异兽”熔火蜗", description: "玩家行动前抽取本回合行动。30% 概率沿道路移动一格，其余 70% 按权重抽取加工品。", moves: 1, randomArtifact: true },
  { id: "corpse", code: "B-13", name: "裹骸死士", description: "每回合沿路线移动1格，初始同时出场3只并隐匿；确认丢弃后仅揭示当前位置，玩家下次移动即重新隐形，无法预测路径或落点", moves: 1, hiddenUnitCount: 3 },
  { id: "lorentz", code: "A-11", name: "洛伦茨，扰动之谬", description: "部署于地图中心节点；向上发射覆盖全图的激光，每当玩家移动一次，激光顺时针扫动45度，扫过玩家所在节点时触发追猎", moveMode: "static", moves: 0, laser: true },
  { id: "summoner", code: "A-12", name: "“召毁者”", description: "不在场；场上随机5格藏有高能源石虫，玩家每进新格揭示附近数量，踩中时触发追猎", moveMode: "static", moves: 0, hiddenMineCount: 5, noBody: true },
  { id: "black-snake", code: "A-13", name: "“不死的黑蛇”", description: "不在场；第1回合开始每3回合从最左列召唤不息恶火，恶火每回合向右一列", moveMode: "static", moves: 0, hazardColumns: "left-to-right", noBody: true },
  { id: "death-will", code: "A-14", name: "“死志的凝结”", description: "初始位置与玩家关于地图中心对称；之后每回合根据玩家当前步数的行列位移向量反向移动，保留地图空格位置；第3回合开始后额外生成一只猎犬proto", moveMode: "mirror", moves: 1, mirrorPlayer: true },
  { id: "terminal", code: "A-15", name: "“终始”", description: "不在场；第1回合开始每3回合从最上一行召唤信息洪流，洪流每回合向下一行", moveMode: "static", moves: 0, hazardRows: "top-to-bottom", noBody: true },
  { id: "mechanist", code: "A-16", name: "“Mechanist”，机械之心、结构性原理", description: "机械师每回合沿路线移动1格<br/>第1回合开始后每2回合随机选择一个地块，下回合对其释放工程学十字星，玩家处于该地块同行或同列时视为被追猎<br/>结构性原理每回合沿路线移动0格<br/>每经过一回合移动格数+1", moves: 1, structurePrinciple: true },
]);

export const ROSTER_HUNTER_CLASSES = ROSTER_HUNTER_PROFILES.map(createRosterHunterClass);
