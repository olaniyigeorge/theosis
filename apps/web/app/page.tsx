import Home from "./discover";
import { catalog } from "./discovery/catalog";

export default async function Page() {
  const { people } = await catalog();
  return <Home people={people} />;
}
