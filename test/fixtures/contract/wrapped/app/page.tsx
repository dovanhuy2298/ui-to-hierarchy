import dynamic from "next/dynamic";
import { FancyInput } from "../components/fancy-input";
import MemoBadge from "../components/memo-badge";
import { Tracked } from "../components/tracked";

const Chart = dynamic(() => import("../components/heavy-chart"));

export default function Page() {
  return (
    <main>
      <FancyInput />
      <MemoBadge />
      <Chart />
      <Tracked />
    </main>
  );
}
