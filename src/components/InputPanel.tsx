import {
  maxEmployerNps,
  maxQualifyingDa,
  maxVariablePay,
  normalizeSalaryInput,
  type SalaryInput,
} from "../lib/ctc";
import { formatINR } from "../lib/format";

interface Props {
  value: SalaryInput;
  onChange: (next: SalaryInput) => void;
  onReset: () => void;
}

function MoneyField({
  label,
  hint,
  value,
  min,
  max,
  step,
  onChange,
}: {
  label: string;
  hint?: string;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (value: number) => void;
}) {
  return (
    <label className="field">
      <span className="field__top">
        <span className="field__label">{label}</span>
        {hint ? <span className="field__hint">{hint}</span> : null}
      </span>
      <span className="field__input">
        <span className="field__prefix">₹</span>
        <input
          type="number"
          inputMode="numeric"
          value={Math.round(value)}
          min={min}
          max={max}
          step={step}
          onChange={(event) => onChange(Number(event.target.value) || 0)}
        />
      </span>
      <input
        className="slider"
        type="range"
        min={min}
        max={max}
        step={step}
        value={Math.min(max, Math.max(min, value))}
        aria-label={`${label} slider`}
        onChange={(event) => onChange(Number(event.target.value))}
      />
    </label>
  );
}

function Segmented<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: { value: T; label: string; hint?: string }[];
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <div className="field">
      <span className="field__top">
        <span className="field__label">{label}</span>
      </span>
      <div className="segmented" role="group" aria-label={label}>
        {options.map((option) => (
          <button
            key={option.value}
            type="button"
            className={`segmented__option ${
              value === option.value ? "is-active" : ""
            }`}
            aria-pressed={value === option.value}
            onClick={() => onChange(option.value)}
          >
            <span>{option.label}</span>
            {option.hint ? <small>{option.hint}</small> : null}
          </button>
        ))}
      </div>
    </div>
  );
}

export default function InputPanel({ value, onChange, onReset }: Props) {
  const patch = (partial: Partial<SalaryInput>) =>
    onChange(normalizeSalaryInput({ ...value, ...partial }));

  return (
    <section className="card input-card">
      <header className="card__head">
        <div>
          <h2>Your package</h2>
          <p>Everything updates as you type.</p>
        </div>
        <button type="button" className="ghost-button" onClick={onReset}>
          Reset
        </button>
      </header>

      <MoneyField
        label="Annual CTC"
        hint={formatINR(value.annualCtc)}
        value={value.annualCtc}
        min={300_000}
        max={50_000_000}
        step={50_000}
        onChange={(annualCtc) => patch({ annualCtc })}
      />

      <label className="field">
        <span className="field__top">
          <span className="field__label">Basic salary</span>
          <span className="field__hint">Target {Math.round(value.basicPercent * 100)}% of CTC; capped if needed to fit</span>
        </span>
        <input
          className="slider"
          type="range"
          min={0.3}
          max={0.6}
          step={0.01}
          value={value.basicPercent}
          aria-label="Basic salary percentage"
          onChange={(event) => patch({ basicPercent: Number(event.target.value) })}
        />
        <span className="field__scale">
          <span>30%</span>
          <span>60%</span>
        </span>
      </label>

      <MoneyField
        label="Variable pay"
        hint="part of CTC"
        value={value.variablePay}
        min={0}
        max={Math.max(0, maxVariablePay(value))}
        step={10_000}
        onChange={(variablePay) => patch({ variablePay })}
      />

      <MoneyField
        label="Qualifying DA (annual)"
        hint="counts in the 80CCD(2) salary limit"
        value={value.qualifyingDa}
        min={0}
        max={maxQualifyingDa(value)}
        step={5_000}
        onChange={(qualifyingDa) => patch({ qualifyingDa })}
      />

      <MoneyField
        label="Employer NPS (annual)"
        hint="80CCD(2), part of CTC"
        value={value.employerNps}
        min={0}
        max={maxEmployerNps(value)}
        step={5_000}
        onChange={(employerNps) => patch({ employerNps })}
      />

      <Segmented<SalaryInput["employerCategory"]>
        label="Employer type for 80CCD(2)"
        value={value.employerCategory}
        onChange={(employerCategory) => patch({ employerCategory })}
        options={[
          { value: "government", label: "Central / State Govt", hint: "14% old-regime cap" },
          { value: "other", label: "Other", hint: "10% old-regime cap" },
        ]}
      />

      <hr className="rule" />

      <Segmented<SalaryInput["city"]>
        label="City"
        value={value.city}
        onChange={(city) => patch({ city })}
        options={[
          { value: "metro", label: "Metro", hint: "50% HRA" },
          { value: "nonMetro", label: "Non-metro", hint: "40% HRA" },
        ]}
      />

      <MoneyField
        label="Monthly rent"
        hint={value.city === "metro" ? "metro limit applies" : "non-metro limit applies"}
        value={value.monthlyRent}
        min={0}
        max={300_000}
        step={1_000}
        onChange={(monthlyRent) => patch({ monthlyRent })}
      />

      <hr className="rule" />

      <Segmented<SalaryInput["regime"]>
        label="Primary regime"
        value={value.regime}
        onChange={(regime) => patch({ regime })}
        options={[
          { value: "new", label: "New", hint: "default" },
          { value: "old", label: "Old", hint: "with deductions" },
        ]}
      />

      <label className="field">
        <span className="field__top">
          <span className="field__label">Age</span>
          <span className="field__hint">senior slabs from 60</span>
        </span>
        <span className="field__input">
          <input
            type="number"
            inputMode="numeric"
            value={value.age}
            min={18}
            max={100}
            step={1}
            onChange={(event) => patch({ age: Number(event.target.value) || 0 })}
          />
        </span>
      </label>

      <details className="advanced">
        <summary>
          Advanced deductions
          <span>80C · 80D · NPS · home loan</span>
        </summary>
        <div className="advanced__body">
          <p className="note">
            Personal contributions lower taxable income in the old regime. Their
            amounts are not subtracted from headline take-home.
          </p>
          <MoneyField
            label="80C investments"
            hint="PF is added automatically"
            value={value.deduction80C}
            min={0}
            max={150_000}
            step={5_000}
            onChange={(deduction80C) => patch({ deduction80C })}
          />
          <MoneyField
            label="80D health premium"
            hint="capped at ₹25k / ₹50k"
            value={value.deduction80D}
            min={0}
            max={100_000}
            step={1_000}
            onChange={(deduction80D) => patch({ deduction80D })}
          />
          <MoneyField
            label="NPS (80CCD 1B)"
            hint="old regime only"
            value={value.nps}
            min={0}
            max={50_000}
            step={1_000}
            onChange={(nps) => patch({ nps })}
          />
          <MoneyField
            label="Home-loan interest"
            hint="section 24(b)"
            value={value.homeLoanInterest}
            min={0}
            max={200_000}
            step={5_000}
            onChange={(homeLoanInterest) => patch({ homeLoanInterest })}
          />
        </div>
      </details>
    </section>
  );
}
