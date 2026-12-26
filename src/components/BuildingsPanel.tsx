import {
  BUILDINGS,
  CONTRACT_PAYOUT,
  EXTRA_BENCH_COST,
  FACTORY_TIERS,
  MAX_BENCHES,
  NUKE_PAYOUT,
  REFINERY_ROD_VALUE,
  type BuildingId,
} from "../data/buildings";
import { getCaliber } from "../data/calibers";
import { getPress } from "../data/presses";
import { buildingOwned, canUnlockBuilding } from "../game/buildings";
import { rangePayoutMultiplier, supplyUnitCost, totalLoadedRounds } from "../game/engine";
import { fmtInt, fmtMoney } from "../game/format";
import type { GameState } from "../game/types";

interface BuildingsPanelProps {
  state: GameState;
  onBuild: (id: BuildingId) => void;
  onAddBench: () => void;
  onSelectBench: (benchId: number) => void;
  onToggleBench: (benchId: number) => void;
  onBuyBenchSupplies: (benchId: number) => void;
  onSwapBenchCaliber: (benchId: number) => void;
  onShootBench: (benchId: number) => void;
  onShootAll: () => void;
  onUnlockTier: (tierId: string) => void;
  onToggleFactory: (tierId: string) => void;
  onToggleRefinery: () => void;
  onToggleNuke: () => void;
}

export function BuildingsPanel({
  state,
  onBuild,
  onAddBench,
  onSelectBench,
  onToggleBench,
  onBuyBenchSupplies,
  onSwapBenchCaliber,
  onShootBench,
  onShootAll,
  onUnlockTier,
  onToggleFactory,
  onToggleRefinery,
  onToggleNuke,
}: BuildingsPanelProps) {
  return (
    <section className="card buildings-panel">
      <h2>Buildings / Map</h2>
      <p className="muted">
        Garage to late-game facilities. Factory, contract, and refinery payouts do not require a range trip.
      </p>
      <div className="map-track">
        {BUILDINGS.map((building) => {
          const owned = buildingOwned(state, building.id);
          const open = canUnlockBuilding(state, building.id);
          const canBuy = open && state.cash + 0.0001 >= building.cost;
          return (
            <article key={building.id} className={`map-node${owned ? " is-owned" : open ? " is-open" : ""}`}>
              <span className="map-status">{owned ? "Owned" : open ? "Available" : "Locked"}</span>
              <h3>{building.name}</h3>
              <p className="fine">{building.note}</p>
              <strong>{building.cost > 0 ? fmtMoney(building.cost) : "Starting site"}</strong>
              {building.id !== "garage" && !owned ? (
                <button
                  type="button"
                  className="btn btn-primary"
                  disabled={!canBuy}
                  onClick={() => onBuild(building.id)}
                >
                  {open ? `Build (${fmtMoney(building.cost)})` : "Locked"}
                </button>
              ) : null}
            </article>
          );
        })}
      </div>

      {state.buildings.reloadingRoom ? (
        <div className="subsection">
          <div className="card-head">
            <h3>Reloading Room</h3>
            <span className="muted">
              {state.benches.length}/{MAX_BENCHES} benches
            </span>
          </div>
          <div className="bench-slots bench-rows">
            {state.benches.map((bench) => {
              const press = getPress(bench.pressIndex);
              const caliber = getCaliber(bench.activeCaliberId);
              const unitCost = supplyUnitCost(state, caliber.reloadCost);
              const bulkCost = unitCost * 1000;
              const loaded = bench.loaded[bench.activeCaliberId] ?? 0;
              const payout = loaded * caliber.factoryPrice * rangePayoutMultiplier(state);
              return (
                <div
                  key={bench.id}
                  className={`bench-slot bench-row${bench.id === state.activeBenchId ? " is-active" : ""}`}
                >
                  <button type="button" className="bench-slot-focus" onClick={() => onSelectBench(bench.id)}>
                    <strong>Bench {bench.id + 1}</strong>
                    <span>
                      {press.shortName} · {caliber.shortName}
                    </span>
                    <span>
                      Shared supplies {fmtInt(state.supplies[bench.activeCaliberId] ?? 0)} · Loaded {fmtInt(loaded)}
                    </span>
                    <span>{bench.isLoading ? "Running" : "Stopped"}</span>
                  </button>
                  <div className="btn-row">
                    <button type="button" className="btn" onClick={() => onToggleBench(bench.id)}>
                      {bench.isLoading ? "Stop" : "Start"}
                    </button>
                    <button
                      type="button"
                      className="btn"
                      onClick={() => onBuyBenchSupplies(bench.id)}
                      disabled={state.cash + 0.0001 < bulkCost}
                    >
                      Supplies x1000 ({fmtMoney(bulkCost)})
                    </button>
                    <button type="button" className="btn" onClick={() => onSwapBenchCaliber(bench.id)}>
                      Swap Calibers
                    </button>
                    <button
                      type="button"
                      className="btn btn-primary"
                      onClick={() => onShootBench(bench.id)}
                      disabled={loaded <= 0}
                    >
                      Shoot Ammo ({fmtMoney(payout)})
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
          <button
            type="button"
            className="btn btn-primary"
            onClick={onShootAll}
            disabled={totalLoadedRounds(state) <= 0}
          >
            Shoot All Ammo
          </button>
          <div className="btn-row">
            <button
              type="button"
              className="btn"
              onClick={onAddBench}
              disabled={state.benches.length >= MAX_BENCHES || state.cash + 0.0001 < EXTRA_BENCH_COST}
            >
              Add Bench ({fmtMoney(EXTRA_BENCH_COST)})
            </button>
            <button type="button" className="btn" onClick={() => onToggleBench(state.activeBenchId)}>
              {state.isLoading ? "Stop Focused Bench" : "Start Focused Bench"}
            </button>
          </div>
        </div>
      ) : null}

      {state.buildings.armsFactory ? (
        <div className="subsection">
          <h3>Arms Factory</h3>
          <p className="muted">Abstract product tiers. Unlock a crate line, then start it to ship for cash.</p>
          <div className="stack">
            {FACTORY_TIERS.map((tier) => {
              const line = state.factoryLines.find((entry) => entry.tierId === tier.id);
              const unlocked = Boolean(line?.unlocked);
              return (
                <div key={tier.id} className={`list-row${line?.running ? " is-active" : ""}`}>
                  <div>
                    <h3>{tier.name}</h3>
                    <p className="fine">
                      {tier.note} · {fmtMoney(tier.payout)} / crate · {fmtInt(line?.produced ?? 0)} shipped
                    </p>
                  </div>
                  {unlocked ? (
                    <button type="button" className="btn btn-primary" onClick={() => onToggleFactory(tier.id)}>
                      {line?.running ? "Stop Line" : "Start Line"}
                    </button>
                  ) : (
                    <button
                      type="button"
                      className="btn btn-primary"
                      disabled={state.cash + 0.0001 < tier.unlockCost}
                      onClick={() => onUnlockTier(tier.id)}
                    >
                      Unlock ({fmtMoney(tier.unlockCost)})
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      ) : null}

      {state.buildings.govContract ? (
        <div className="subsection contract-panel">
          <h3>Army Contract</h3>
          <p className="muted">
            Pays / Shoots Monthly. Each in-game month pays {fmtMoney(CONTRACT_PAYOUT)} and the army shoots loaded ammo. No manual range trip.
          </p>
          <strong className="good">Pays / Shoots Monthly</strong>
        </div>
      ) : null}

      {state.buildings.refinery || state.buildings.nukeFacility ? (
        <div className="subsection facilities-panel">
          <h3>Late-Game Facilities</h3>
          <p className="muted">Flavor-only industrial unlocks. Fuel rods and Deterrent Units are arcade inventory.</p>
          {state.buildings.refinery ? (
            <div className="list-row">
              <div>
                <h3>Uranium Refinery</h3>
                <p className="fine">
                  Ships fuel rods for {fmtMoney(REFINERY_ROD_VALUE)} each. Stock: {fmtInt(state.fuelRods)} rods.
                </p>
              </div>
              <button type="button" className="btn btn-primary" onClick={onToggleRefinery}>
                {state.refineryRunning ? "Stop Refinery" : "Start Refinery"}
              </button>
            </div>
          ) : null}
          {state.buildings.nukeFacility ? (
            <div className="list-row">
              <div>
                <h3>Nuke Production Facility</h3>
                <p className="fine">
                  Consumes 1 fuel rod per Deterrent Unit for {fmtMoney(NUKE_PAYOUT)}. Shipped:{" "}
                  {fmtInt(state.deterrentUnits)}.
                </p>
              </div>
              <button type="button" className="btn btn-primary" onClick={onToggleNuke}>
                {state.nukeRunning ? "Stop Facility" : "Start Facility"}
              </button>
            </div>
          ) : null}
        </div>
      ) : null}
    </section>
  );
}
