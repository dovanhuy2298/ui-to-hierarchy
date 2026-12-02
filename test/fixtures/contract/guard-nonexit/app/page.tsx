function Hero() {
  return <h1>Welcome</h1>;
}

export default async function Page() {
  const post = await getPost();
  if (post) track(post);
  return (
    <main>
      <Hero />
    </main>
  );
}
