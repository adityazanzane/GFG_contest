import { useMemo, useState } from "react";
import InputPanel from "./components/InputPanel";
import ResultsPanel from "./components/ResultsPanel";
import RegimeCompare from "./components/RegimeCompare";
import SlabTable from "./components/SlabTable";
import Assumptions from "./components/Assumptions";
import ToolsPanel from "./components/ToolsPanel";
import {
  compareRegimes,
  computeSalary,
  DEFAULT_INPUT,
  type SalaryInput,
} from "./lib/ctc";

function Logo() {
  return (
    <svg viewBox="0 0 40 40" className="logo" aria-hidden="true">
      <rect x="2" y="2" width="36" height="36" rx="11" fill="#0f5132" />
      <path
        d="M13 11h10.2c4.1 0 6.6 2.1 6.6 5.5 0 2.4-1.2 4.1-3.4 4.9l3.9 7.6h-4.6l-3.4-6.9h-5v6.9H13V11Zm4.3 3.6v4h5.4c1.9 0 3-.8 3-2s-1.1-2-3-2h-5.4Z"
        fill="#fff"
      />
      <circle cx="30.5" cy="30.5" r="4.5" fill="#e8b04b" />
    </svg>
  );
}

export default function App() {
  const [input, setInput] = useState<SalaryInput>(DEFAULT_INPUT);
  const breakdown = useMemo(() => computeSalary(input), [input]);
  const comparison = useMemo(() => compareRegimes(input), [input]);

  return (
    <div className="app">
      <header className="topbar">
        <a className="brand" href="#top">
          <Logo />
          <span>
            <strong>PayClear</strong>
            <small>CTC, decoded</small>
          </span>
        </a>
        <nav className="topbar__nav" aria-label="Sections">
          <a href="#breakdown">Breakdown</a>
          <a href="#regime">Regime</a>
          <a href="#tools">Tools</a>
          <a href="#assumptions">Assumptions</a>
        </nav>
        <span className="privacy-pill" title="No data leaves your browser">
          <span className="privacy-pill__dot" />
          Runs locally
        </span>
      </header>

      <main id="top">
        <section className="hero">
          <div className="hero__copy">
            <span className="eyebrow">FY 2025–26 · India · salaried</span>
            <h1>
              Your CTC, <em>decoded.</em>
            </h1>
            <p>
              An offer letter tells you the cost to company. It does not tell you
              what lands in your bank account. Move one slider and see the real
              monthly number, the tax behind it, and which regime keeps more of
              your money.
            </p>
            <ul className="hero__chips">
              <li>100% in your browser</li>
              <li>New vs old regime</li>
              <li>Offer negotiator</li>
              <li>No sign-up</li>
            </ul>
          </div>
          <div className="hero__note">
            <span className="hero__note-label">Privacy by construction</span>
            <p>
              There is no backend and no analytics. Every calculation runs in
              this tab, so your salary never leaves your device.
            </p>
          </div>
        </section>

        <div className="workspace">
          <aside className="workspace__input" aria-label="Salary inputs">
            <InputPanel
              value={input}
              onChange={setInput}
              onReset={() => setInput(DEFAULT_INPUT)}
            />
          </aside>

          <div className="workspace__results">
            <ResultsPanel breakdown={breakdown} />
            <div id="regime">
              <RegimeCompare comparison={comparison} />
            </div>
            <div className="split">
              <SlabTable breakdown={breakdown} />
              <Assumptions breakdown={breakdown} />
            </div>
            <div id="tools">
              <ToolsPanel
                input={input}
                breakdown={breakdown}
                onApply={(patch) => setInput((current) => ({ ...current, ...patch }))}
              />
            </div>
          </div>
        </div>
      </main>

      <footer className="footer">
        <div>
          <strong>PayClear</strong>
          <span> · CTC, decoded. Built with Codex.</span>
        </div>
        <p>
          An educational calculator, not tax advice. Verify your numbers with a
          chartered accountant before making a decision.
        </p>
      </footer>
    </div>
  );
}
