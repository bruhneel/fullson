import { useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Button, Card, ConfirmDialog, Input, Select } from '../components/ui/index.js';
import { adminApi, adminError } from './api.js';
import { DataTable, Heading, RequestState } from './Analytics.jsx';
import { relativeRange, useAdminGet } from './queries.js';

const statuses = ['active', 'inactive', 'suspended'];
const formatDate = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short', timeZone: 'UTC' });
const date = (value) => value ? formatDate.format(new Date(value)) : '—';

function Pagination({ page, next, go }) {
  return <nav aria-label="Pagination" className="mt-4 flex items-center gap-2">
    <Button size="sm" variant="secondary" disabled={page === 1} onClick={() => go(page - 1)}>Previous</Button>
    <span className="text-sm text-muted">Page {page}</span>
    <Button size="sm" variant="secondary" disabled={!next} onClick={() => go(page + 1)}>Next</Button>
  </nav>;
}

function Badge({ status }) {
  return <span className={'inline-block rounded-full px-2.5 py-1 text-xs font-semibold capitalize ' +
    (status === 'active' ? 'bg-sage-mist text-accent' : 'bg-danger/10 text-danger')}>{status}</span>;
}

export function Accounts() {
  const [params, setParams] = useSearchParams();
  const activity = params.get('activity') || '';
  const sort = params.get('sort') || 'recent';
  const ranked = activity === 'declining' || sort === 'engagement';
  const query = {
    ...(ranked && relativeRange('30')),
    ...Object.fromEntries(params),
    page: Number(params.get('page')) || 1,
  };
  const result = useAdminGet('/users', query);
  const data = result.data;
  function filter(event) {
    event.preventDefault();
    const filters = Object.fromEntries([...new FormData(event.currentTarget)].filter(([, value]) => value.trim()));
    if (filters.activity === 'declining' || filters.sort === 'engagement') {
      const fallback = relativeRange('30');
      filters.from ||= fallback.from;
      filters.to ||= fallback.to;
    } else {
      delete filters.from;
      delete filters.to;
    }
    setParams({ ...filters, page: '1' });
  }
  return <>
    <Heading title="Accounts">Find members, review activity, and manage account access.</Heading>
    <Card>
      <form key={query.activity + ':' + query.sort + ':' + (query.search || '') + ':' + (query.status || '') + ':' + query.from + ':' + query.to} onSubmit={filter} className="mb-6 flex flex-wrap items-end gap-3">
        <Input name="search" defaultValue={query.search} label="Search accounts" placeholder="Name or email" maxLength={100} />
        <Select name="status" defaultValue={query.status || ''} label="Access status"><option value="">Any status</option>{statuses.map((status) => <option key={status} value={status}>{status}</option>)}</Select>
        <Select name="activity" defaultValue={activity} label="Activity"><option value="">Any activity</option><option value="recent">Active in last 30 days</option><option value="quiet">Last seen over 30 days ago</option><option value="unknown">No recorded activity</option><option value="declining">Fewer active days than prior period</option></Select>
        <Select name="sort" defaultValue={sort} label="Sort by"><option value="recent">Newest account</option><option value="oldest">Oldest account</option><option value="activity">Most recently active</option><option value="engagement">Most active days</option><option value="name">Name</option></Select>
        {ranked && <>
          <Input type="date" name="from" label="Activity from (UTC)" defaultValue={query.from} required />
          <Input type="date" name="to" label="Activity through (UTC)" defaultValue={query.to} required />
        </>}
        <Button type="submit">Apply filters</Button>
      </form>
      {ranked && <p className="mb-3 text-sm text-muted">Activity ranking · {query.from} through {query.to} UTC</p>}
      <RequestState result={result} />
      {!result.loading && data && <>
        <p className="mb-2 text-sm text-muted">{data.total} matching accounts · UTC timestamps</p>
        <DataTable headers={['Account', 'Status', 'Registered', 'Last recorded activity', ...(ranked ? ['Active days'] : [])]}>
          {data.users.map((user) => <tr key={user.id}>
            <td><Link to={user.id} className="font-semibold text-accent hover:underline">{user.name}</Link><span className="block text-muted">{user.email}</span></td>
            <td><Badge status={user.status} /></td><td>{date(user.createdAt)}</td><td>{date(user.lastActiveAt)}</td>
            {ranked && <td>{user.activeDays}{user.priorDays != null && <span className="text-muted"> · {user.priorDays} prior</span>}</td>}
          </tr>)}
          {!data.users.length && <tr><td colSpan={ranked ? 5 : 4}>No accounts match these filters.</td></tr>}
        </DataTable>
        <Pagination page={query.page} next={query.page < 5000 && data.page * data.pageSize < data.total} go={(page) => setParams({ ...query, page: String(page) })} />
      </>}
    </Card>
  </>;
}

export function Account() {
  const { id } = useParams();
  const result = useAdminGet('/users/' + encodeURIComponent(id));
  const [pending, setPending] = useState(null);
  const [saving, setSaving] = useState(false);
  const user = result.data;

  async function changeStatus() {
    setSaving(true);
    try {
      await adminApi.patch('/users/' + encodeURIComponent(id) + '/status', { status: pending, confirm: true });
      setPending(null);
      result.refetch();
      toast.success('Account access updated.');
    } catch (error) {
      toast.error(adminError(error));
    } finally {
      setSaving(false);
    }
  }

  return <>
    <Link className="inline-block text-accent hover:underline" to="/admin/users">← Accounts</Link>
    <Heading title="Account details">Usage timestamps are shown in UTC.</Heading>
    <RequestState result={result} />
    {!result.loading && user && <>
      <Card title={user.name} action={<Badge status={user.status} />}>
        <p className="mb-4 break-all text-muted">{user.email}</p>
        <dl className="grid gap-4 sm:grid-cols-3">
          {[['Registered', user.createdAt], ['Last recorded login', user.lastLoginAt], ['Last recorded activity', user.lastActiveAt]].map(([label, value]) =>
            <div key={label}><dt className="text-sm text-muted">{label}</dt><dd>{date(value)}</dd></div>)}
        </dl>
        <div className="mt-5 flex flex-wrap gap-2">
          {statuses.filter((status) => status !== user.status).map((status) => <Button key={status} size="sm"
            variant={status === 'active' ? 'secondary' : 'danger'} onClick={() => setPending(status)}>
            {{ active: 'Activate', inactive: 'Deactivate', suspended: 'Suspend' }[status]}
          </Button>)}
        </div>
      </Card>
      <div className="grid gap-4 xl:grid-cols-2">
        <Card title="Feature usage · Last 30 days">
          <DataTable headers={['Feature', 'Observed hours']}>
            {user.usage.map((item) => <tr key={item._id}><td>{item._id}</td><td>{item.hours}</td></tr>)}
            {!user.usage.length && <tr><td colSpan={2}>No recorded usage.</td></tr>}
          </DataTable>
        </Card>
        <Card title="Recent activity">
          <div className="max-h-96 overflow-auto"><DataTable headers={['Feature', 'Hour (UTC)']}>
            {user.events.map((entry) => <tr key={entry.hour + entry.feature}><td>{entry.feature}</td><td>{date(entry.hour)}</td></tr>)}
            {!user.events.length && <tr><td colSpan={2}>No recorded activity.</td></tr>}
          </DataTable></div>
        </Card>
      </div>
      <ConfirmDialog open={pending} loading={saving} onClose={() => { if (!saving) setPending(null); }}
        onConfirm={changeStatus} title="Change account access?" confirmLabel="Confirm change"
        message={pending === 'active' ? `${user.name} will be able to sign in again.` : `${user.name} will lose access and existing sessions will be revoked.`} />
    </>}
  </>;
}

export function AuditLog() {
  const [page, setPage] = useState(1);
  const result = useAdminGet('/audit', { page });
  const entries = result.data?.entries;
  const actions = { 'admin.login': 'Signed in', 'account.status': 'Changed account access', 'report.csv': 'Exported CSV', 'assistant.query': 'Queried Intelligence' };
  return <>
    <Heading title="Audit log">Review recorded administrative actions. Timestamps are in UTC.</Heading>
    <Card>
      <RequestState result={result} />
      {!result.loading && entries && <>
        <DataTable headers={['When', 'Action', 'Administrator ID', 'Target ID', 'Details']}>
          {entries.map((entry) => <tr key={entry._id}><td>{date(entry.createdAt)}</td><td>{actions[entry.action] || entry.action}</td>
            <td className="font-mono text-xs">{entry.adminId}</td><td className="font-mono text-xs">{entry.target || '—'}</td>
            <td>{entry.metadata?.previous ? entry.metadata.previous + ' → ' + entry.metadata.status :
              entry.metadata?.from ? entry.metadata.from + ' to ' + entry.metadata.to : '—'}</td></tr>)}
          {!entries.length && <tr><td colSpan={5}>No actions recorded.</td></tr>}
        </DataTable>
        <Pagination page={page} next={page < 5000 && result.data.hasMore} go={setPage} />
      </>}
    </Card>
  </>;
}
