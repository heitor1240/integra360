import { createFileRoute } from "@tanstack/react-router";
import { ModuleScreen } from "@/components/gv360/module-screen";

export const Route = createFileRoute("/tarefas")({
  head: () => ({ meta: [{ title: "Tarefas | Agência GV360" }] }),
  component: () => <ModuleScreen module="tarefas" />,
});
