import { fmtInt, fmtMoney } from "../game/format";

interface CoreLoopBarProps {
  caliberName: string;
  unitCost: number;
  cash: number;
  supplies: number;
  loaded: number;
  payout: number;
  running: boolean;
  rateLabel: string;
  onBuy: (qty: number) => void;
  onBuyMax: () => void;
  onToggleLoading: () => void;
  onShoot: () => void;
}

export function CoreLoopBar({
  caliberName,
  unitCost,
  cash,
  supplies,
  loaded,
  payout,
  running,
  rateLabel,
  onBuy,
  onBuyMax,
  onToggleLoading,
  onShoot,
}: CoreLoopBarProps) {
  return (
    <section className="core-loop" aria-label="Buy supplies, load, and shoot ammo">
      <div className="core-loop-group">
        <div className="core-loop-label">
          <strong>Buy Supplies</strong>
          <span>
            {caliberName} · {fmtMoney(unitCost)}/rd · {fmtInt(supplies)} on hand
          </span>
        </div>
        <div className="btn-row">
          {[50, 100, 500].map((qty) => (
            <button
              key={qty}
              type="button"
              className="btn"
              onClick={() => onBuy(qty)}
              disabled={cash + 0.0001 < qty * unitCost}
            >
              Buy {qty}
            </button>
          ))}
          <button type="button" className="btn btn-primary" onClick={onBuyMax} disabled={cash < unitCost}>
            Buy Supplies
          </button>
        </div>
      </div>

      <div className="core-loop-group">
        <div className="core-loop-label">
          <strong>Load</strong>
          <span>{rateLabel}</span>
        </div>
        <button type="button" className="btn" onClick={onToggleLoading} disabled={!running && supplies <= 0}>
          {running ? "Stop Loading" : "Start Loading"}
        </button>
      </div>

      <div className="core-loop-group">
        <div className="core-loop-label">
          <strong>Shoot Ammo</strong>
          <span>
            {fmtInt(loaded)} rds · {fmtMoney(payout)}
          </span>
        </div>
        <button type="button" className="btn btn-primary" onClick={onShoot} disabled={loaded <= 0}>
          Shoot Ammo
        </button>
      </div>
    </section>
  );
}
