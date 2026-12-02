import { notFound, redirect } from "next/navigation";

function Hero() {
  return <h1>Welcome</h1>;
}

export default async function Page() {
  const user = await getUser();
  if (!user) redirect("/login");
  if (!user.ok) notFound();
  if (user.banned) {
    redirect("/banned");
  }
  return (
    <main>
      <Hero />
    </main>
  );
}
