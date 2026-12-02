import { notFound } from "next/navigation";

function Hero() {
  return <h1>Welcome</h1>;
}

export default async function Page() {
  const post = await getPost();
  if (!post) {
    notFound();
  }
  return (
    <main>
      <Hero />
    </main>
  );
}
