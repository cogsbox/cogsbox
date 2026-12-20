import { PluginRunner } from "cogsbox-state";
import { useCogsState } from "./stock";

function Stock() {
  const { lamps } = useCogsState("stock");
  return <button onClick={() => lamps.$adjust(-1)}>Sell a lamp ({lamps.$get()} left)</button>;
}

export default function App() {
  return (
    <PluginRunner>
      <Stock />
    </PluginRunner>
  );
}
