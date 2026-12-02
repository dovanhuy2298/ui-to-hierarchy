export default function CondLayout({ children }: { children: React.ReactNode }) {
  const ready = true;
  return (
    <div>
      <nav>Top</nav>
      {ready ? <main>{children}</main> : <p>Loading</p>}
    </div>
  );
}
