import { useEffect, useState } from "react";
import { CONTRACT_INTERVAL_MS, CONTRACT_PAYOUT } from "../data/buildings";
import { contractProgress } from "../game/buildings";
import { fmtMoney } from "../game/format";
import type { GameState } from "../game/types";

export function ArmyContractMeter({ state }: { state: GameState }) {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (!state.buildings.govContract) return;
    const timer = window.setInterval(() => setNow(Date.now()), 250);
    return () => window.clearInterval(timer);
  }, [state.buildings.govContract]);

  if (!state.buildings.govContract) return null;
  const progress = contractProgress(state, now);
  const seconds = Math.ceil(progress.remainingMs / 1000);

  return (
    <section className="card army-contract-meter" aria-label="Army Contract monthly cycle">
      <div className="card-head">
        <div>
          <h2>Army Contract</h2>
          <p className="muted">Pays / Shoots Monthly · {fmtMoney(CONTRACT_PAYOUT)} stipend plus loaded ammo</p>
        </div>
        <strong>{seconds}s to next month</strong>
      </div>
      <div className="meter" aria-hidden="true">
        <span style={{ width: `${Math.round(progress.ratio * 100)}%` }} />
      </div>
      <p className="fine">
        Month progress {Math.round(progress.ratio * 100)}% · cycle {Math.round(CONTRACT_INTERVAL_MS / 1000)}s
      </p>
    </section>
  );
}
