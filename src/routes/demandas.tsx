import { createFileRoute } from "@tanstack/react-router";
import { ModuleScreen } from "@/components/gv360/module-screen";

export const Route = createFileRoute("/demandas")({
  head: () => ({ meta: [{ title: "Demandas | Agência GV360" }] }),
  component: () => <ModuleScreen module="demandas" />,
});
