import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { DollarSign, TrendingUp, Calendar } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

interface Earning {
  id: string;
  delivery_id: string;
  amount_earned: number;
  created_at: string;
  payment_status: string;
}

type PeriodFilter = 'today' | 'week' | 'month' | 'all';

export default function EarningsPage() {
  const navigate = useNavigate();
  const [earnings, setEarnings] = useState<Earning[]>([]);
  const [filteredEarnings, setFilteredEarnings] = useState<Earning[]>([]);
  const [loading, setLoading] = useState(true);
  const [period, setPeriod] = useState<PeriodFilter>('month');
  const [totals, setTotals] = useState({
    total: 0,
    pending: 0,
    paid: 0,
  });

  useEffect(() => {
    fetchEarnings();
  }, []);

  useEffect(() => {
    filterEarnings();
  }, [earnings, period]);

  const fetchEarnings = async () => {
    try {
      setLoading(true);
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        navigate('/auth');
        return;
      }

      const { data: riderData } = await supabase
        .from('riders')
        .select('id')
        .eq('user_id', user.id)
        .maybeSingle();

      if (!riderData) return;

      const { data, error: err } = await supabase
        .from('rider_earnings')
        .select('*')
        .eq('rider_id', riderData.id)
        .order('created_at', { ascending: false });

      if (err) throw err;
      setEarnings(data || []);
    } catch (err) {
      console.error('Failed to load earnings:', err);
    } finally {
      setLoading(false);
    }
  };

  const filterEarnings = () => {
    const now = new Date();
    let filtered = [...earnings];

    if (period === 'today') {
      const today = new Date().toISOString().split('T')[0];
      filtered = filtered.filter(e => e.created_at.startsWith(today));
    } else if (period === 'week') {
      const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
      filtered = filtered.filter(e => new Date(e.created_at) >= weekAgo);
    } else if (period === 'month') {
      const monthAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
      filtered = filtered.filter(e => new Date(e.created_at) >= monthAgo);
    }

    setFilteredEarnings(filtered);

    const total = filtered.reduce((sum, e) => sum + e.amount_earned, 0);
    const pending = filtered
      .filter(e => e.payment_status === 'pending')
      .reduce((sum, e) => sum + e.amount_earned, 0);
    const paid = filtered
      .filter(e => e.payment_status === 'paid')
      .reduce((sum, e) => sum + e.amount_earned, 0);

    setTotals({ total, pending, paid });
  };

  const getStatusBadge = (status: string) => {
    const colors: Record<string, string> = {
      paid: 'bg-green-100 text-green-800',
      pending: 'bg-yellow-100 text-yellow-800',
      processing: 'bg-blue-100 text-blue-800',
    };
    return colors[status] || 'bg-gray-100 text-gray-800';
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-gray-600">Loading earnings...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-6xl mx-auto px-4 py-8">
        <button
          onClick={() => navigate('/driver-dashboard')}
          className="mb-6 text-blue-600 hover:text-blue-800 font-semibold"
        >
          ← Back to Dashboard
        </button>

        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Earnings</h1>
          <p className="text-gray-600">Track your earnings and payment status</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-500 text-sm mb-1">Total Earnings</p>
                <p className="text-3xl font-bold text-blue-600">₦{totals.total.toLocaleString()}</p>
              </div>
              <DollarSign className="w-12 h-12 text-blue-100" />
            </div>
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-500 text-sm mb-1">Pending Payment</p>
                <p className="text-3xl font-bold text-yellow-600">₦{totals.pending.toLocaleString()}</p>
              </div>
              <Calendar className="w-12 h-12 text-yellow-100" />
            </div>
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-500 text-sm mb-1">Paid Out</p>
                <p className="text-3xl font-bold text-green-600">₦{totals.paid.toLocaleString()}</p>
              </div>
              <TrendingUp className="w-12 h-12 text-green-100" />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-6 mb-8">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl font-bold text-gray-900">Earnings History</h2>
            <select
              value={period}
              onChange={(e) => setPeriod(e.target.value as PeriodFilter)}
              className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="today">Today</option>
              <option value="week">Last 7 Days</option>
              <option value="month">Last 30 Days</option>
              <option value="all">All Time</option>
            </select>
          </div>

          {filteredEarnings.length === 0 ? (
            <div className="text-center py-8">
              <DollarSign className="w-12 h-12 text-gray-300 mx-auto mb-4" />
              <p className="text-gray-600">No earnings in this period</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-gray-200">
                    <th className="text-left py-3 px-4 font-semibold text-gray-700">Date</th>
                    <th className="text-left py-3 px-4 font-semibold text-gray-700">Delivery ID</th>
                    <th className="text-left py-3 px-4 font-semibold text-gray-700">Amount</th>
                    <th className="text-left py-3 px-4 font-semibold text-gray-700">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredEarnings.map((earning) => (
                    <tr key={earning.id} className="border-b border-gray-100 hover:bg-gray-50">
                      <td className="py-3 px-4 text-gray-900">
                        {new Date(earning.created_at).toLocaleDateString()} {new Date(earning.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </td>
                      <td className="py-3 px-4 text-gray-600 font-mono text-sm">
                        {earning.delivery_id.slice(0, 8)}...
                      </td>
                      <td className="py-3 px-4">
                        <span className="text-green-600 font-bold">₦{earning.amount_earned.toLocaleString()}</span>
                      </td>
                      <td className="py-3 px-4">
                        <span className={`px-3 py-1 rounded-full text-sm font-semibold ${getStatusBadge(earning.payment_status)}`}>
                          {earning.payment_status.charAt(0).toUpperCase() + earning.payment_status.slice(1)}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
