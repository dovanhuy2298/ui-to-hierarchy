function Sidebar() {
  return (
    <ul>
      <li>Intro</li>
    </ul>
  );
}

export default function DocsLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="docs">
      <Sidebar />
      <article>
        <h1>Docs</h1>
        {children}
      </article>
    </div>
  );
}
