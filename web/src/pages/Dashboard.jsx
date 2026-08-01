import { useEffect, useState, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';

const STATUS_OPTIONS = [
  { value: '', label: 'All Statuses' },
  { value: 'available', label: 'Available' },
  { value: 'unavailable', label: 'Unavailable' },
  { value: 'on_job', label: 'On Job' },
  { value: 'offline', label: 'Offline' },
];

const STATUS_COLORS = {
  available: '#4caf50',
  unavailable: '#f44336',
  on_job: '#ff9800',
  offline: '#9e9e9e',
};

function Dashboard() {
  const { user, token, logout } = useAuth();
  const socket = useSocket();

  const [technicians, setTechnicians] = useState([]);
  const [branches, setBranches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Filters
  const [statusFilter, setStatusFilter] = useState('');
  const [branchFilter, setBranchFilter] = useState('');

  const fetchTechnicians = useCallback(async () => {
    try {
      const params = new URLSearchParams();
      if (statusFilter) params.append('status', statusFilter);
      if (branchFilter) params.append('branch', branchFilter);

      const res = await fetch(`/api/technicians?${params}`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (!res.ok) throw new Error('Failed to fetch technicians');
      const data = await res.json();
      setTechnicians(data.technicians);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [token, statusFilter, branchFilter]);

  const fetchBranches = useCallback(async () => {
    try {
      const res = await fetch('/api/branches', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        setBranches(data.branches);
      }
    } catch (err) {
      console.error('Failed to fetch branches:', err);
    }
  }, [token]);

  useEffect(() => {
    fetchTechnicians();
    fetchBranches();
  }, [fetchTechnicians, fetchBranches]);

  // Real-time status updates
  useEffect(() => {
    if (!socket) return;

    const handleStatusChange = (data) => {
      setTechnicians((prev) =>
        prev.map((tech) =>
          tech._id === data.technicianId ? { ...tech, status: data.status } : tech
        )
      );
    };

    socket.on('technician:statusChanged', handleStatusChange);
    return () => socket.off('technician:statusChanged', handleStatusChange);
  }, [socket]);

  // Summary counts
  const counts = {
    total: technicians.length,
    available: technicians.filter((t) => t.status === 'available').length,
    on_job: technicians.filter((t) => t.status === 'on_job').length,
    unavailable: technicians.filter((t) => t.status === 'unavailable').length,
    offline: technicians.filter((t) => t.status === 'offline').length,
  };

  return (
    <div className="dashboard">
      <header className="dashboard-header">
        <div className="header-left">
          <h1>Technician Availability Monitor</h1>
          <p>
            {user?.role === 'admin' ? 'Admin' : 'Branch Manager'} &mdash;{' '}
            {user?.firstName} {user?.lastName}
          </p>
        </div>
        <button className="btn-logout" onClick={logout}>
          Sign Out
        </button>
      </header>

      {/* Summary Cards */}
      <section className="summary-cards">
        <div className="summary-card">
          <span className="summary-count">{counts.total}</span>
          <span className="summary-label">Total</span>
        </div>
        <div className="summary-card available">
          <span className="summary-count">{counts.available}</span>
          <span className="summary-label">Available</span>
        </div>
        <div className="summary-card on-job">
          <span className="summary-count">{counts.on_job}</span>
          <span className="summary-label">On Job</span>
        </div>
        <div className="summary-card unavailable">
          <span className="summary-count">{counts.unavailable}</span>
          <span className="summary-label">Unavailable</span>
        </div>
        <div className="summary-card offline">
          <span className="summary-count">{counts.offline}</span>
          <span className="summary-label">Offline</span>
        </div>
      </section>

      {/* Filters */}
      <section className="filters">
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          aria-label="Filter by status"
        >
          {STATUS_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>

        <select
          value={branchFilter}
          onChange={(e) => setBranchFilter(e.target.value)}
          aria-label="Filter by branch"
        >
          <option value="">All Branches</option>
          {branches.map((b) => (
            <option key={b._id} value={b._id}>
              {b.name} ({b.code})
            </option>
          ))}
        </select>
      </section>

      {/* Technician List */}
      <main className="technician-list">
        {loading && <p className="loading-text">Loading technicians...</p>}
        {error && <p className="error-text">{error}</p>}
        {!loading && !error && technicians.length === 0 && (
          <p className="empty-text">No technicians found.</p>
        )}

        {technicians.map((tech) => (
          <div key={tech._id} className="technician-card">
            <div className="tech-info">
              <div className="tech-name">
                {tech.firstName} {tech.lastName}
              </div>
              <div className="tech-branch">
                {tech.branch?.name || 'Unassigned'} &middot; {tech.phone || 'No phone'}
              </div>
            </div>
            <div className="tech-status">
              <span
                className="status-dot"
                style={{ backgroundColor: STATUS_COLORS[tech.status] }}
                aria-hidden="true"
              />
              <span className="status-text">{tech.status.replace('_', ' ')}</span>
            </div>
          </div>
        ))}
      </main>
    </div>
  );
}

export default Dashboard;
