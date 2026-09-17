import { useState } from 'react';
import { Dumbbell, Plus } from 'lucide-react';
import {
  Button,
  Card,
  ChartCard,
  EmptyState,
  Input,
  KpiCard,
  Loader,
  Modal,
  PillTabs,
  Select,
  Table,
  Toggle,
} from '../components/ui/index.js';
import { useTheme } from '../hooks/useTheme.js';

const ROWS = [
  { id: 1, activity: 'Morning Run', type: 'Cardio', minutes: 32, kcal: 410 },
  { id: 2, activity: 'Upper Body', type: 'Strength', minutes: 45, kcal: 280 },
  { id: 3, activity: 'Yoga Flow', type: 'Mobility', minutes: 20, kcal: 90 },
];

const COLUMNS = [
  { key: 'activity', header: 'Activity', sortable: true },
  { key: 'type', header: 'Type', sortable: true },
  { key: 'minutes', header: 'Min', align: 'right', sortable: true },
  { key: 'kcal', header: 'kcal', align: 'right', sortable: true },
];

// The full UI kit rendered once. Mounted twice by the page (light + forced-dark subtree).
function Gallery() {
  const [tab, setTab] = useState('7d');
  const [on, setOn] = useState(true);
  const [modal, setModal] = useState(false);

  return (
    <div className="space-y-6 bg-canvas p-6 text-ink">
      <section className="space-y-3">
        <h3 className="font-display text-headline-sm">Buttons</h3>
        <div className="flex flex-wrap items-center gap-3">
          <Button variant="primary">Primary</Button>
          <Button variant="secondary">Secondary</Button>
          <Button variant="ghost">Ghost</Button>
          <Button variant="danger">Danger</Button>
          <Button loading>Saving</Button>
          <Button disabled>Disabled</Button>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Button size="sm">Small</Button>
          <Button size="md">Medium</Button>
          <Button size="lg">Large</Button>
          <Button size="md" variant="primary">
            <Plus size={16} /> With icon
          </Button>
        </div>
      </section>

      <section className="grid gap-4 sm:grid-cols-2">
        <Input label="Email" placeholder="you@example.com" helper="We never share it." />
        <Input label="Password" type="password" error="Min 8 chars, 1 upper, 1 number, 1 symbol." />
        <Select label="Fitness goal" placeholder="Select a goal" options={[
          { value: 'lose', label: 'Lose weight' },
          { value: 'gain', label: 'Build muscle' },
          { value: 'maintain', label: 'Maintain' },
        ]} />
        <div className="flex items-end gap-6">
          <Toggle checked={on} onChange={setOn} label="Reminders" />
          <PillTabs
            tabs={[{ value: '7d', label: '7D' }, { value: '30d', label: '30D' }, { value: '90d', label: '90D' }]}
            value={tab}
            onChange={setTab}
          />
        </div>
      </section>

      <section className="grid gap-4 sm:grid-cols-3">
        <KpiCard label="Goal completion" value="86" unit="%" trend={{ dir: 'up', value: '4%' }} progress={86} />
        <KpiCard label="Current streak" value="12" unit="days" trend={{ dir: 'up', value: '2' }} />
        <KpiCard label="Avg sleep" value="7.2" unit="h" trend={{ dir: 'down', value: '0.3h' }} progress={72} />
      </section>

      <section className="grid gap-4 lg:grid-cols-2">
        <ChartCard title="Trends" action={<PillTabs size="sm" tabs={[{ value: '7d', label: '7D' }, { value: '30d', label: '30D' }]} value={tab} onChange={setTab} />}>
          <div className="grid h-[220px] place-items-center text-muted">[chart placeholder]</div>
        </ChartCard>
        <ChartCard title="Loading" loading />
        <ChartCard title="Error" error="Failed to load metrics." />
        <ChartCard title="Empty" empty />
      </section>

      <Card title="Recent workouts" action={<Button size="sm" variant="secondary"><Plus size={14} /> Add</Button>}>
        <Table columns={COLUMNS} data={ROWS} getRowKey={(r) => r.id} />
      </Card>

      <section className="grid gap-4 sm:grid-cols-2">
        <Card>
          <EmptyState icon={Dumbbell} title="No workouts yet" description="Log your first session to see it here." action={<Button size="sm">Log workout</Button>} />
        </Card>
        <Card className="grid place-items-center">
          <Loader block label="Loading data…" />
        </Card>
      </section>

      <div>
        <Button onClick={() => setModal(true)}>Open modal</Button>
        <Modal
          open={modal}
          onClose={() => setModal(false)}
          title="Create goal"
          footer={
            <>
              <Button variant="ghost" onClick={() => setModal(false)}>Cancel</Button>
              <Button onClick={() => setModal(false)}>Save goal</Button>
            </>
          }
        >
          <div className="space-y-4">
            <Input label="Title" placeholder="Run 5k" />
            <Input label="Deadline" type="date" />
          </div>
        </Modal>
      </div>
    </div>
  );
}

export default function DevComponents() {
  const { theme, toggleTheme } = useTheme();
  return (
    <div className="min-h-screen bg-canvas p-4">
      <div className="mx-auto max-w-app space-y-4">
        <div className="flex items-center justify-between">
          <h1 className="font-display text-headline-lg text-ink">Component gallery</h1>
          <Button variant="secondary" onClick={toggleTheme}>
            Global theme: {theme}
          </Button>
        </div>
        <p className="text-body-sm text-muted">
          Left column = light tokens, right column = dark tokens (forced via a <code>.dark</code> subtree).
          Modals portal to <code>&lt;body&gt;</code>, so they follow the global theme toggle above.
        </p>
        <div className="grid gap-4 xl:grid-cols-2">
          <div className="overflow-hidden rounded-card border border-ink/10">
            <Gallery />
          </div>
          <div className="dark overflow-hidden rounded-card border border-ink/10">
            <Gallery />
          </div>
        </div>
      </div>
    </div>
  );
}
