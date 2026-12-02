export default function MarketingLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="shell">
      <header>
        <nav>
          <a href="/">Home</a>
          <a href="/pricing">Pricing</a>
        </nav>
      </header>
      <aside>
        <ul>
          <li>One</li>
        </ul>
      </aside>
      <main>{children}</main>
      <footer>
        <p>Footer text</p>
      </footer>
    </div>
  );
}
