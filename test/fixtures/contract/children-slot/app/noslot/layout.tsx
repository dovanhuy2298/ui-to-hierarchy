export default function NoSlotLayout({ children }: { children: React.ReactNode }) {
  return (
    <div>
      <nav>Top</nav>
      <main>Static</main>
    </div>
  );
}
