function Providers({ children }: { children: React.ReactNode }) {
  return <div>{children}</div>;
}

export default function WrappedLayout({ children }: { children: React.ReactNode }) {
  return (
    <div>
      <nav>Top</nav>
      <Providers>{children}</Providers>
    </div>
  );
}
