import { createFileRoute } from "@tanstack/react-router";
import { ModuleScreen } from "@/components/gv360/module-screen";

export const Route = createFileRoute("/campanhas")({
  head: () => ({ meta: [{ title: "Campanhas | Agência GV360" }] }),
  component: () => <ModuleScreen module="campanhas" />,
});
