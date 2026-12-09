export function Toggle({
  checked,
  onChange,
  label,
  small = false,
}: {
  checked: boolean;
  onChange: () => void;
  label: string;
  small?: boolean;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      title={label}
      className={`toggle${checked ? ' is-on' : ''}${small ? ' toggle--sm' : ''}`}
      onClick={onChange}
    >
      <span className="toggle-knob" />
    </button>
  );
}
