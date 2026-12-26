import { EXTRA_BENCH_COST, MAX_BENCHES } from "../data/buildings";
import { getCaliber } from "../data/calibers";
import { getPress } from "../data/presses";
import { fmtInt, fmtMoney } from "../game/format";
import type { GameState } from "../game/types";

interface ReloadingRoomProps {
  state: GameState;
  onSelectBench: (benchId: number) => void;
  onToggleBench: (benchId: number) => void;
  onAddBench: () => void;
}

export function ReloadingRoom({ state, onSelectBench, onToggleBench, onAddBench }: ReloadingRoomProps) {
  if (!state.buildings.reloadingRoom) return null;
  return (
    <section className="card reloading-room">
      <div className="card-head">
        <h2>Reloading Room</h2>
        <span className="muted">
          {state.benches.length}/{MAX_BENCHES} benches
        </span>
      </div>
      <p className="muted">Click a bench to focus the 3D view on that press. Supplies are shared by caliber; loaded ammo stays on each bench.</p>
      <div className="bench-slots">
        {state.benches.map((bench) => {
          const press = getPress(bench.pressIndex);
          const caliber = getCaliber(bench.activeCaliberId);
          return (
            <div key={bench.id} className={`bench-slot${bench.id === state.activeBenchId ? " is-active" : ""}`}>
              <button type="button" className="bench-slot-focus" onClick={() => onSelectBench(bench.id)}>
                <strong>Bench {bench.id + 1}</strong>
                <span>
                  {press.shortName} · {caliber.shortName}
                </span>
                <span>
                  Supplies {fmtInt(state.supplies[bench.activeCaliberId] ?? 0)} · Loaded{" "}
                  {fmtInt(bench.loaded[bench.activeCaliberId] ?? 0)}
                </span>
              </button>
              <button type="button" className="btn" onClick={() => onToggleBench(bench.id)}>
                {bench.isLoading ? "Stop" : "Start"}
              </button>
            </div>
          );
        })}
      </div>
      <button
        type="button"
        className="btn"
        onClick={onAddBench}
        disabled={state.benches.length >= MAX_BENCHES || state.cash + 0.0001 < EXTRA_BENCH_COST}
      >
        Add Bench ({fmtMoney(EXTRA_BENCH_COST)})
      </button>
    </section>
  );
}
