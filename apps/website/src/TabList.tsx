type Props = {
  className: string;
  label: string;
  id: string;
  tabs: string[];
  active: number;
  onSelect: (index: number) => void;
};

export function TabList({ className, label, id, tabs, active, onSelect }: Props) {
  return (
    <div className={className} role="tablist" aria-label={label}>
      {tabs.map((tab, index) => (
        <button
          key={tab}
          type="button"
          role="tab"
          id={id + "-tab-" + index}
          aria-controls={id + "-panel-" + index}
          aria-selected={index === active}
          tabIndex={index === active ? 0 : -1}
          onClick={() => onSelect(index)}
          onKeyDown={(event) => {
            const next = {
              ArrowLeft: (index + tabs.length - 1) % tabs.length,
              ArrowRight: (index + 1) % tabs.length,
              Home: 0,
              End: tabs.length - 1,
            }[event.key];
            if (next === undefined) return;
            event.preventDefault();
            onSelect(next);
            document.getElementById(id + "-tab-" + next)?.focus();
          }}
        >
          {tab}
        </button>
      ))}
    </div>
  );
}
