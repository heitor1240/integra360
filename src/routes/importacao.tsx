import { createFileRoute } from "@tanstack/react-router";
import { ModuleScreen } from "@/components/gv360/module-screen";

export const Route = createFileRoute("/importacao")({
  head: () => ({ meta: [{ title: "Importar métricas | Agência GV360" }] }),
  component: () => <ModuleScreen module="importacao" />,
});
