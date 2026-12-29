
type SettingsPlaceholderProps = {
  title: string;
  description: string;
};

function SettingsPlaceholder({
  title,
  description,
}: SettingsPlaceholderProps) {
  return (
    <section
      className="min-h-[60vh] px-4 py-8 sm:px-8"
      style={{
        background: "var(--bg-primary)",
        color: "var(--text-primary)",
      }}
    >
      <div className="mx-auto max-w-2xl">
        <h1 className="text-2xl font-bold tracking-tight">{title}</h1>

        <p
          className="mt-2 text-sm"
          style={{ color: "var(--text-secondary)" }}
        >
          {description}
        </p>

        <div
          className="mt-8 rounded-2xl border p-6"
          style={{
            background: "var(--bg-card)",
            borderColor: "var(--border)",
          }}
        >
          <p className="text-sm" style={{ color: "var(--text-secondary)" }}>
            We're building this setting. Its controls will appear here soon.
          </p>
        </div>
      </div>
    </section>
  );
}

export default SettingsPlaceholder;
