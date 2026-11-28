interface InfoCardProps {
  icon: React.ElementType;
  label: string;
  value: string;
}

export function InfoCard({ icon: Icon, label, value }: InfoCardProps) {
  return (
    <div className="card p-5">
      <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-muted">
        <Icon className="h-4 w-4" />
        {label}
      </div>
      <p
        className="mt-2 truncate text-sm font-medium text-foreground"
        title={value}
      >
        {value}
      </p>
    </div>
  );
}