import { createFileRoute } from "@tanstack/react-router";
import { ModuleScreen } from "@/components/gv360/module-screen";

export const Route = createFileRoute("/clientes")({
  head: () => ({ meta: [{ title: "Clientes | Agência GV360" }] }),
  component: () => <ModuleScreen module="clientes" />,
});
