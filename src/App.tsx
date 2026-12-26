import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { CALIBERS, getCaliber, netPerRound } from "./data/calibers";
import { PRESSES, getPress, nextPress } from "./data/presses";
import { ArmyContractMeter } from "./components/ArmyContractMeter";
import { BenchViewport } from "./components/BenchViewport";
import { BuildingsPanel } from "./components/BuildingsPanel";
import { CoreLoopBar } from "./components/CoreLoopBar";
import { ReloadingRoom } from "./components/ReloadingRoom";
import { ResetDialog } from "./components/ResetDialog";
import { WelcomeBanner } from "./components/WelcomeBanner";
import { fmtInt, fmtMoney } from "./game/format";
import { ACCESSORIES } from "./data/accessories";
import { MILESTONES, milestoneCount } from "./data/milestones";
import {
  pendingSavings,
  rangePayoutMultiplier,
  scroungeQty,
  supplyUnitCost,
  totalLoadedRounds,
} from "./game/engine";
import { playRangePing, playUpgradeChime } from "./game/sound";
import { useGame } from "./hooks/useGame";
import { useTheme } from "./hooks/useTheme";

export default function App() {
  const game = useGame();
  const theme = useTheme();
  const [command, setCommand] = useState("");

  const press = getPress(game.state.pressIndex);
  const upcoming = nextPress(game.state.pressIndex);
  const caliber = getCaliber(game.state.activeCaliberId);
  const supplies = game.state.supplies[caliber.id] ?? 0;
  const loaded = game.state.loaded[caliber.id] ?? 0;
  const loadedAll = totalLoadedRounds(game.state);
  const pendingAll = pendingSavings(game.state);
  const unitCost = supplyUnitCost(game.state, caliber.reloadCost);
  const payoutEach = caliber.factoryPrice * rangePayoutMultiplier(game.state);
  const brassQty = scroungeQty(game.state);
  const progressPct = upcoming
    ? Math.min(100, Math.round((game.state.cash / upcoming.cost) * 100))
    : 100;

  const ownedCalibers = useMemo(
    () => CALIBERS.filter((entry) => game.state.ownedCalibers.includes(entry.id)),
    [game.state.ownedCalibers],
  );

  const pullRef = useRef(game.pull);
  const prevPress = useRef(game.state.pressIndex);
  const prevCalibers = useRef(game.state.ownedCalibers.length);
  const prevFlash = useRef(game.rangeFlash);

  useEffect(() => {
    pullRef.current = game.pull;
  }, [game.pull]);

  useEffect(() => {
    if (game.state.pressIndex > prevPress.current || game.state.ownedCalibers.length > prevCalibers.current) {
      playUpgradeChime();
    }
    prevPress.current = game.state.pressIndex;
    prevCalibers.current = game.state.ownedCalibers.length;
  }, [game.state.pressIndex, game.state.ownedCalibers.length]);

  useEffect(() => {
    if (game.rangeFlash && game.rangeFlash !== prevFlash.current) {
      playRangePing();
    }
    prevFlash.current = game.rangeFlash;
  }, [game.rangeFlash]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.code !== "Space" || event.repeat) return;
      const target = event.target as HTMLElement | null;
      if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA")) return;
      event.preventDefault();
      pullRef.current();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const onCommandSubmit = (event: FormEvent) => {
    event.preventDefault();
    game.submitCommand(command);
    setCommand("");
  };

  return (
    <div className="page">
      <div className="shell">
        <header className="topbar">
          <div>
            <p className="eyebrow">First-person reloading bench</p>
            <h1>Reloader Math</h1>
          </div>
          <div className="topbar-actions">
            <button type="button" className="btn" onClick={theme.cycleTheme}>
              {theme.resolved === "dark" ? "Light" : "Dark"} mode
            </button>
            <nav className="tabs" aria-label="Bench sections">
              {(["bench", "calibers", "presses", "buildings", "log"] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  className={game.tab === tab ? "btn btn-primary" : "btn"}
                  onClick={() => game.setTab(tab)}
                >
                  {tab === "bench"
                    ? "Bench"
                    : tab === "calibers"
                      ? "Calibers"
                      : tab === "presses"
                        ? "Presses"
                        : tab === "buildings"
                          ? "Buildings"
                          : "Log"}
                </button>
              ))}
            </nav>
          </div>
        </header>

        {game.welcomeMessage ? (
          <WelcomeBanner message={game.welcomeMessage} onDismiss={game.dismissWelcome} />
        ) : null}

        <BenchViewport
          pressIndex={game.state.pressIndex}
          caliberId={game.state.activeCaliberId}
          supplies={supplies}
          loaded={loaded}
          running={game.state.isLoading}
          strokePulse={game.strokePulse}
          rangeFlash={game.rangeFlash}
          ownedCalibers={game.state.ownedCalibers}
          accessories={game.state.accessories}
          onPull={game.pull}
          onScrounge={game.brass}
          onShoot={() => game.shoot()}
        />

        <ReloadingRoom
          state={game.state}
          onSelectBench={game.selectBench}
          onToggleBench={game.toggleBench}
          onAddBench={game.addBench}
        />

        <CoreLoopBar
          caliberName={caliber.shortName}
          unitCost={unitCost}
          cash={game.state.cash}
          supplies={supplies}
          loaded={loaded}
          payout={loaded * payoutEach}
          running={game.state.isLoading}
          rateLabel={`${press.roundsPerSecond} rds/sec`}
          onBuy={game.buy}
          onBuyMax={game.buyMax}
          onToggleLoading={game.toggleLoading}
          onShoot={() => game.shoot()}
        />

        <ArmyContractMeter state={game.state} />

        {game.contractNotice ? (
          <div className="banner" role="status">
            <p>{game.contractNotice}</p>
          </div>
        ) : null}

        <section className="hud-strip">
          <div>
            <span>Cash</span>
            <strong>{fmtMoney(game.state.cash)}</strong>
          </div>
          <div>
            <span>Supplies</span>
            <strong>{fmtInt(supplies)}</strong>
          </div>
          <div>
            <span>Loaded</span>
            <strong>{fmtInt(loaded)}</strong>
          </div>
          <div>
            <span>Rate</span>
            <strong>{press.roundsPerSecond} rds/sec</strong>
          </div>
          <div>
            <span>Net saved</span>
            <strong>{fmtMoney(game.state.totalNetSaved)}</strong>
          </div>
        </section>

        <section className="card upgrade">
          <div className="upgrade-row">
            <div>
              <h2>{upcoming ? `Next Upgrade: ${upcoming.name}` : "Bench Maxed: Camdex Evolution"}</h2>
              <p className="muted">
                {upcoming
                  ? `${upcoming.stations} · ${upcoming.roundsPerSecond} rds/sec`
                  : `Total loaded: ${fmtInt(game.state.totalLoaded)} rds · Total shot: ${fmtInt(game.state.totalShot)} rds`}
              </p>
            </div>
            {upcoming ? (
              <button
                type="button"
                className="btn btn-primary"
                onClick={game.upgradePress}
                disabled={game.state.cash + 0.0001 < upcoming.cost}
              >
                Buy {upcoming.shortName} ({fmtMoney(upcoming.cost)})
              </button>
            ) : null}
          </div>
          <div className="meter" aria-hidden="true">
            <span style={{ width: `${progressPct}%` }} />
          </div>
        </section>

        {game.tab === "bench" ? (
          <section className="bench-grid">
            <article className="card">
              <div className="card-head">
                <h2>Load on {press.shortName}</h2>
                <span className="muted">{caliber.shortName}</span>
              </div>
              <p className="muted recipe">{caliber.recipe}</p>
              <p className="counts">
                <span>
                  Supplies: <strong>{fmtInt(supplies)}</strong>
                </span>
                <span>
                  Loaded: <strong>{fmtInt(loaded)}</strong>
                </span>
              </p>
              <div className="btn-row">
                <button type="button" className="btn btn-primary grow" onClick={game.toggleLoading}>
                  {game.state.isLoading
                    ? supplies > 0
                      ? `Stop Loading (${press.roundsPerSecond} rds/sec)`
                      : "Waiting for Supplies — Stop"
                    : `Start Loading (${press.roundsPerSecond} rds/sec)`}
                </button>
                <button type="button" className="btn" onClick={game.pull} disabled={supplies <= 0}>
                  +1 Stroke
                </button>
              </div>
              <div className="subsection">
                <div className="card-head">
                  <h3>Buy {caliber.shortName} Supplies</h3>
                  <span className="muted">{fmtMoney(unitCost)}/rd</span>
                </div>
                <div className="btn-row">
                  {[50, 100, 500].map((qty) => {
                    const cost = qty * unitCost;
                    return (
                      <button
                        key={qty}
                        type="button"
                        className="btn"
                        onClick={() => game.buy(qty)}
                        disabled={game.state.cash + 0.0001 < cost}
                      >
                        +{qty} ({fmtMoney(cost)})
                      </button>
                    );
                  })}
                  <button
                    type="button"
                    className="btn"
                    onClick={game.buyMax}
                    disabled={game.state.cash < unitCost}
                  >
                    Buy Max
                  </button>
                  <button type="button" className="btn" onClick={game.brass}>
                    Scrounge Brass (+{brassQty})
                  </button>
                </div>
              </div>
            </article>

            <article className="card">
              <div className="card-head">
                <h2>Shoot at the Range</h2>
                <span className="good">Collect {fmtMoney(payoutEach)}/rd</span>
              </div>
              <div className="range-panel">
                <p>
                  Factory {caliber.shortName} costs <strong>{fmtMoney(caliber.factoryPrice)}/rd</strong> vs
                  your <strong>{fmtMoney(caliber.reloadCost)}/rd</strong> reloads. Shoot loaded ammo to
                  collect savings.
                </p>
                <div className="counts">
                  <span>
                    Ready in {caliber.shortName} can: <strong>{fmtInt(loaded)} rds</strong>
                  </span>
                  <strong className="good">{fmtMoney(loaded * payoutEach)}</strong>
                </div>
              </div>
              <div className="btn-row">
                <button type="button" className="btn" onClick={() => game.shoot(50)} disabled={loaded <= 0}>
                  Shoot 50
                </button>
                <button type="button" className="btn" onClick={() => game.shoot(250)} disabled={loaded <= 0}>
                  Shoot 250
                </button>
                <button
                  type="button"
                  className="btn btn-primary grow"
                  onClick={() => game.shoot()}
                  disabled={loaded <= 0}
                >
                  Shoot All {caliber.shortName} ({fmtMoney(loaded * payoutEach)})
                </button>
              </div>
              {loadedAll > loaded ? (
                <button type="button" className="btn full" onClick={game.shootRangeDay}>
                  Full Range Day — Shoot All {fmtInt(loadedAll)} rds ({fmtMoney(pendingAll)})
                </button>
              ) : null}
              <div className="subsection">
                <h3>Quick Caliber Swap</h3>
                <div className="btn-row">
                  {ownedCalibers.map((entry) => (
                    <button
                      key={entry.id}
                      type="button"
                      className={entry.id === caliber.id ? "btn btn-primary" : "btn"}
                      onClick={() => game.chooseCaliber(entry.id)}
                    >
                      {entry.shortName}
                    </button>
                  ))}
                  {ownedCalibers.length < CALIBERS.length ? (
                    <button type="button" className="btn" onClick={() => game.setTab("calibers")}>
                      + Unlock More
                    </button>
                  ) : null}
                </div>
              </div>
            </article>
          </section>
        ) : null}

        {game.tab === "calibers" ? (
          <section className="card">
            <h2>Calibers & Die Sets</h2>
            <p className="muted">
              Higher-priced factory calibers save you more per round when you shoot them.
            </p>
            <div className="stack">
              {CALIBERS.map((entry) => {
                const owned = game.state.ownedCalibers.includes(entry.id);
                const active = entry.id === caliber.id;
                const pressLocked = game.state.pressIndex < entry.minPressIndex;
                const canBuy = !owned && !pressLocked && game.state.cash + 0.0001 >= entry.dieCost;
                return (
                  <div key={entry.id} className={`list-row${active ? " is-active" : ""}`}>
                    <div>
                      <h3>{entry.name}</h3>
                      <p className="muted">{entry.recipe}</p>
                      <p className="fine">
                        Factory {fmtMoney(entry.factoryPrice)}/rd · Reload {fmtMoney(entry.reloadCost)}/rd ·{" "}
                        <span className="good">Net +{fmtMoney(netPerRound(entry))}/rd</span>
                        {owned
                          ? ` · Supplies: ${fmtInt(game.state.supplies[entry.id] ?? 0)} · Loaded: ${fmtInt(game.state.loaded[entry.id] ?? 0)}`
                          : ""}
                      </p>
                    </div>
                    {owned ? (
                      <button
                        type="button"
                        className={active ? "btn btn-primary" : "btn"}
                        onClick={() => {
                          game.chooseCaliber(entry.id);
                          game.setTab("bench");
                        }}
                      >
                        {active ? "Active" : "Switch To"}
                      </button>
                    ) : pressLocked ? (
                      <button type="button" className="btn" disabled>
                        Needs {PRESSES[entry.minPressIndex].shortName}
                      </button>
                    ) : (
                      <button
                        type="button"
                        className="btn btn-primary"
                        disabled={!canBuy}
                        onClick={() => game.chooseCaliber(entry.id)}
                      >
                        Buy Dies ({fmtMoney(entry.dieCost)})
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        ) : null}

        {game.tab === "buildings" ? (
          <BuildingsPanel
            state={game.state}
            onBuild={game.build}
            onAddBench={game.addBench}
            onSelectBench={(benchId) => {
              game.selectBench(benchId);
              game.setTab("bench");
            }}
            onToggleBench={game.toggleBench}
            onBuyBenchSupplies={(benchId) => game.buyBenchSupplies(benchId, 1000)}
            onSwapBenchCaliber={game.swapBenchCaliber}
            onShootBench={game.shootBench}
            onShootAll={game.shootRangeDay}
            onUnlockTier={game.unlockTier}
            onToggleFactory={game.toggleFactory}
            onToggleRefinery={game.toggleRefinery}
            onToggleNuke={game.toggleNuke}
          />
        ) : null}

        {game.tab === "presses" ? (
          <section className="card">
            <h2>Press Progression</h2>
            <p className="muted">Work your way from a single stage through the Dillon line and into Camdex machines.</p>
            <div className="stack">
              {PRESSES.map((entry, index) => {
                const owned = index <= game.state.pressIndex;
                const isNext = index === game.state.pressIndex + 1;
                const canBuy = isNext && game.state.cash + 0.0001 >= entry.cost;
                return (
                  <div
                    key={entry.id}
                    className={`list-row${index === game.state.pressIndex ? " is-active" : ""}`}
                  >
                    <div>
                      <h3>{entry.name}</h3>
                      <p className="muted">
                        {entry.stations} · {entry.roundsPerSecond} rds/sec
                      </p>
                      <p className="fine">{entry.note}</p>
                    </div>
                    {owned ? (
                      <span className={index === game.state.pressIndex ? "good" : "muted"}>
                        {index === game.state.pressIndex ? "On Bench" : "Owned"}
                      </span>
                    ) : isNext ? (
                      <button
                        type="button"
                        className="btn btn-primary"
                        disabled={!canBuy}
                        onClick={game.upgradePress}
                      >
                        Buy ({fmtMoney(entry.cost)})
                      </button>
                    ) : (
                      <button type="button" className="btn" disabled>
                        {fmtMoney(entry.cost)}
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
            <div className="subsection">
              <h2>Bench Upgrades</h2>
              <p className="muted">Shop gear that changes the bench and the range, without rewriting press math.</p>
              <div className="stack">
                {ACCESSORIES.map((entry) => {
                  const owned = game.state.accessories[entry.id];
                  const canBuy = !owned && game.state.cash + 0.0001 >= entry.cost;
                  return (
                    <div key={entry.id} className={`list-row${owned ? " is-active" : ""}`}>
                      <div>
                        <h3>{entry.name}</h3>
                        <p className="fine">{entry.note}</p>
                      </div>
                      {owned ? (
                        <span className="good">Installed</span>
                      ) : (
                        <button
                          type="button"
                          className="btn btn-primary"
                          disabled={!canBuy}
                          onClick={() => game.upgradeAccessory(entry.id)}
                        >
                          Buy ({fmtMoney(entry.cost)})
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </section>
        ) : null}

        <section className="card">
          <div className="card-head">
            <h2>Command Line & Bench Log</h2>
            <span className="milestone-badge">
              {milestoneCount(game.state.milestones)}/{MILESTONES.length} milestones
            </span>
            <button type="button" className="btn" onClick={() => game.setResetOpen(true)}>
              Reset Bench
            </button>
          </div>
          <form className="command-row" onSubmit={onCommandSubmit}>
            <input
              value={command}
              onChange={(event) => setCommand(event.target.value)}
              placeholder="buy 100, load, build room, factory, help"
              aria-label="Bench command"
              autoComplete="off"
              spellCheck={false}
            />
            <button type="submit" className="btn btn-primary">
              Run
            </button>
          </form>
          <ol className="log">
            {game.state.logs.map((entry) => (
              <li key={entry.id} className={`tone-${entry.tone}`}>
                &gt; {entry.text}
              </li>
            ))}
          </ol>
        </section>

        <p className="footer-note">
          Game numbers only — not load data. Progress auto-saves in this browser, including
          offline press time. Pull the handle or press Space to stroke.
        </p>
      </div>

      {game.milestoneToast ? (
        <div className="milestone-toast" role="status">
          <strong>{game.milestoneToast.name}</strong>
          <span>{game.milestoneToast.note}</span>
        </div>
      ) : null}

      <ResetDialog
        open={game.resetOpen}
        onCancel={() => game.setResetOpen(false)}
        onConfirm={game.confirmReset}
      />
    </div>
  );
}
