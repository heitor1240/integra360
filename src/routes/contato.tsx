import { createFileRoute } from "@tanstack/react-router";
import { ModuleScreen } from "@/components/gv360/module-screen";

export const Route = createFileRoute("/contato")({
  head: () => ({ meta: [{ title: "Meu contato | Portal GV360" }] }),
  component: () => <ModuleScreen module="contato" />,
});
