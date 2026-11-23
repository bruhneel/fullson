import { Route, Routes } from 'react-router-dom';
import { AdminLogin, AdminShell } from './AdminShell.jsx';
import { AdminAnalytics, Heading } from './Analytics.jsx';
import { Account, Accounts, AuditLog } from './Accounts.jsx';
import { AdminSettings, Intelligence } from './Intelligence.jsx';

export default function AdminRoutes() {
  return (
    <Routes>
      <Route path="login" element={<AdminLogin />} />
      <Route element={<AdminShell />}>
        <Route index element={<AdminAnalytics />} />
        <Route path="users" element={<Accounts />} />
        <Route path="users/:id" element={<Account />} />
        <Route path="analytics" element={<AdminAnalytics detail />} />
        <Route path="intelligence" element={<Intelligence />} />
        <Route path="audit" element={<AuditLog />} />
        <Route path="settings" element={<AdminSettings />} />
        <Route path="*" element={<Heading title="Admin page not found" />} />
      </Route>
    </Routes>
  );
}
