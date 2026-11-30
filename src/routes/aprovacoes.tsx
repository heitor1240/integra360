import { createFileRoute } from "@tanstack/react-router";
import { ModuleScreen } from "@/components/gv360/module-screen";

export const Route = createFileRoute("/aprovacoes")({
  head: () => ({ meta: [{ title: "Aprovações | Agência GV360" }] }),
  component: () => <ModuleScreen module="aprovacoes" />,
});
