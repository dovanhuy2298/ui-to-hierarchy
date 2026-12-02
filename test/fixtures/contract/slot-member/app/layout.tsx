const menu = { children: "x" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html>
      <body>
        <nav>{menu.children}</nav>
        <main>{children}</main>
      </body>
    </html>
  );
}
