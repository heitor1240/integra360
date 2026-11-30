import { createFileRoute } from '@tanstack/react-router';
import { Dashboard } from '@/components/gv360/dashboard';
import { Shell } from '@/components/gv360/shell';

export const Route = createFileRoute('/')({
  component: Index,
});

function Index() {
  return (
    <Shell module="dashboard">
      <Dashboard />
    </Shell>
  );
}
