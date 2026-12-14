import Help from './Help.jsx';

/** Panel title block shared by every tab. */
export function PanelHeader({ icon, title, desc, help }) {
  return (
    <div className="panel-header">
      {icon}
      <div>
        <h3 className="panel-title">
          {title} {help && <Help id={help} />}
        </h3>
        <p className="panel-desc">{desc}</p>
      </div>
    </div>
  );
}

/** Label + control with an ⓘ next to the label. */
export function Field({ label, help, children, style }) {
  return (
    <div className="field" style={style}>
      <label className="field-label">
        <span>{label}</span>
        {help && <Help id={help} />}
      </label>
      {children}
    </div>
  );
}

/** Checkbox with label and ⓘ. */
export function Check({ checked, onChange, label, help, disabled }) {
  return (
    <span className="check-option">
      <label>
        <input type="checkbox" checked={checked} disabled={disabled} onChange={(e) => onChange(e.target.checked)} />
        {label}
      </label>
      {help && <Help id={help} />}
    </span>
  );
}

/** Button followed by its ⓘ. */
export function Btn({ help, children, className = 'btn btn-secondary', ...props }) {
  return (
    <span className="btn-with-help">
      <button type="button" className={className} {...props}>
        {children}
      </button>
      {help && <Help id={help} />}
    </span>
  );
}

/** Three-way switch used by the Security tab: no change / enable / disable. */
export function TriState({ value, onChange, label, help }) {
  return (
    <div className="tri-state">
      <span className="tri-label">
        {label} {help && <Help id={help} />}
      </span>
      <select className="select-input" value={value} onChange={(e) => onChange(e.target.value)} aria-label={label}>
        <option value="keep">No change</option>
        <option value="on">Enable</option>
        <option value="off">Disable</option>
      </select>
    </div>
  );
}
