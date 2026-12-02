import dynamic from "next/dynamic";

const Chart = dynamic(() => import("./chart"));

export default function LazyPage() {
  return (
    <main>
      <Chart />
    </main>
  );
}
