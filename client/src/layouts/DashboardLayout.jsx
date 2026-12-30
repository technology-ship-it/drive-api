// Desktop page frame: fixed sidebar on the left, header on top, page content below.
// min-w keeps the layout at desktop size; smaller windows scroll sideways.
import { Outlet } from 'react-router-dom';
import Sidebar from '../components/Sidebar.jsx';
import Header from '../components/Header.jsx';

export default function DashboardLayout() {
  return (
    <div className="min-h-screen min-w-[1200px] print:min-w-0">
      <Sidebar />
      <div className="pl-64 print:pl-0">
        <Header />
        <main className="mx-auto max-w-7xl p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
