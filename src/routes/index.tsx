import { createFileRoute } from "@tanstack/react-router";
import { Dashboard } from "@/components/gv360/dashboard";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Dashboard de desempenho | Agência GV360" },
      { name: "description", content: "Acompanhe clientes, projetos, campanhas e resultados da GV360." },
    ],
  }),
  component: Dashboard,
});
