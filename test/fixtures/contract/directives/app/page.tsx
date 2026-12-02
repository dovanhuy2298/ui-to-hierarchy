import { Counter } from "./components/Counter";
import { Actions } from "./components/Actions";
import { Plain } from "./components/Plain";

export default function HomePage() {
  return (
    <main>
      <Counter />
      <Actions />
      <Plain />
      <q>&quot;Hi&quot;</q>
    </main>
  );
}
