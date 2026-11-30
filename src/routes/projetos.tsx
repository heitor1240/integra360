import { createFileRoute } from "@tanstack/react-router";
import { ModuleScreen } from "@/components/gv360/module-screen";

export const Route = createFileRoute("/projetos")({
  head: () => ({ meta: [{ title: "Projetos | Agência GV360" }] }),
  component: () => <ModuleScreen module="projetos" />,
});
