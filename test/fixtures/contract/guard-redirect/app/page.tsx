import { redirect } from "next/navigation";

function Hero() {
  return <h1>Welcome</h1>;
}

export default async function Page() {
  const user = await getUser();
  if (!user) return redirect("/login");
  return (
    <main>
      <Hero />
    </main>
  );
}
