export function AmbientBackground() {
  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 overflow-hidden">
      <div className="orb orb-a" />
      <div className="orb orb-b" />
    </div>
  );
}
