import { createFileRoute } from "@tanstack/react-router";
import { ModuleScreen } from "@/components/gv360/module-screen";

export const Route = createFileRoute("/contratos")({
  validateSearch: (search: Record<string, unknown>) => ({
    status: typeof search["status"] === "string" ? search["status"] : undefined,
  }),
  head: () => ({ meta: [{ title: "Contratos | Agência GV360" }] }),
  component: ContractsPage,
});

function ContractsPage() {
  const { status } = Route.useSearch();
  return <ModuleScreen module="contratos" initialStatus={status} />;
}
