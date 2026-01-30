import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { TrendingUp, DollarSign, Truck, Star, LogOut, Navigation2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

interface RiderProfile {
  id: string;
  display_name: string;
  phone_number: string;
  vehicle_type: string;
  rating: number;
  completed_deliveries: number;
  is_active: boolean;
}

interface DailyStats {
  completedToday: number;
  earningsToday: number;
  acceptedDeliveries: number;
}

export default function DriverDashboard() {
  const navigate = useNavigate();
  const [rider, setRider] = useState<RiderProfile | null>(null);
  const [stats, setStats] = useState<DailyStats>({
    completedToday: 0,
    earningsToday: 0,
    acceptedDeliveries: 0,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchRiderProfile();
    fetchDailyStats();
  }, []);

  const fetchRiderProfile = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        navigate('/auth');
        return;
      }

      const { data, error: err } = await supabase
        .from('riders')
        .select('*')
        .eq('user_id', user.id)
        .maybeSingle();

      if (err) throw err;
      if (!data) {
        navigate('/driver-onboarding');
        return;
      }

      setRider(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load profile');
    } finally {
      setLoading(false);
    }
  };

  const fetchDailyStats = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data: riderData } = await supabase
        .from('riders')
        .select('id')
        .eq('user_id', user.id)
        .maybeSingle();

      if (!riderData) return;

      const today = new Date().toISOString().split('T')[0];

      const { data: deliveries, error: err } = await supabase
        .from('deliveries')
        .select('*')
        .eq('rider_id', riderData.id)
        .gte('created_at', `${today}T00:00:00`);

      if (err) throw err;

      const completed = deliveries?.filter(d => d.status === 'delivered') || [];
      const accepted = deliveries?.filter(d => d.status !== 'delivered' && d.status !== 'cancelled') || [];

      const earnings = completed.reduce((sum, d) => sum + Math.round(d.total_price * 0.8), 0);

      setStats({
        completedToday: completed.length,
        earningsToday: earnings,
        acceptedDeliveries: accepted.length,
      });
    } catch (err) {
      console.error('Failed to load stats:', err);
    }
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    navigate('/');
  };

  const toggleAvailability = async () => {
    if (!rider) return;

    try {
      const { error: err } = await supabase
        .from('riders')
        .update({ is_active: !rider.is_active })
        .eq('id', rider.id);

      if (err) throw err;
      setRider({ ...rider, is_active: !rider.is_active });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update status');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-gray-600">Loading dashboard...</div>
      </div>
    );
  }

  if (!rider) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <p className="text-gray-600 mb-4">Profile not found</p>
          <button
            onClick={() => navigate('/driver-onboarding')}
            className="bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2 px-4 rounded-lg"
          >
            Complete Onboarding
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="bg-gradient-to-r from-blue-600 to-blue-700 text-white">
        <div className="max-w-6xl mx-auto px-4 py-8">
          <div className="flex items-center justify-between mb-8">
            <div>
              <h1 className="text-4xl font-bold mb-2">Welcome, {rider.display_name}</h1>
              <p className="text-blue-100">Ready to earn? Accept deliveries and complete them</p>
            </div>
            <button
              onClick={handleLogout}
              className="flex items-center gap-2 bg-red-600 hover:bg-red-700 text-white font-semibold py-2 px-4 rounded-lg transition"
            >
              <LogOut className="w-5 h-5" />
              Logout
            </button>
          </div>

          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className={`w-3 h-3 rounded-full ${rider.is_active ? 'bg-green-400' : 'bg-red-400'}`} />
              <span className="text-blue-100">{rider.is_active ? 'Online' : 'Offline'}</span>
            </div>
            <button
              onClick={toggleAvailability}
              className={`font-semibold py-2 px-6 rounded-lg transition ${
                rider.is_active
                  ? 'bg-red-600 hover:bg-red-700'
                  : 'bg-green-600 hover:bg-green-700'
              } text-white`}
            >
              {rider.is_active ? 'Go Offline' : 'Go Online'}
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 py-8">
        {error && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg text-red-800">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-500 text-sm mb-1">Today's Earnings</p>
                <p className="text-3xl font-bold text-green-600">₦{stats.earningsToday.toLocaleString()}</p>
              </div>
              <DollarSign className="w-12 h-12 text-green-100" />
            </div>
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-500 text-sm mb-1">Completed Today</p>
                <p className="text-3xl font-bold text-blue-600">{stats.completedToday}</p>
              </div>
              <Truck className="w-12 h-12 text-blue-100" />
            </div>
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-500 text-sm mb-1">Active Deliveries</p>
                <p className="text-3xl font-bold text-orange-600">{stats.acceptedDeliveries}</p>
              </div>
              <Navigation2 className="w-12 h-12 text-orange-100" />
            </div>
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-500 text-sm mb-1">Your Rating</p>
                <p className="text-3xl font-bold text-yellow-600">{rider.rating.toFixed(1)}/5.0</p>
              </div>
              <Star className="w-12 h-12 text-yellow-100" />
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-8">
          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-xl font-bold text-gray-900 mb-6">Profile Information</h2>
            <div className="space-y-4">
              <div>
                <p className="text-gray-500 text-sm mb-1">Full Name</p>
                <p className="text-gray-900 font-medium">{rider.display_name}</p>
              </div>
              <div>
                <p className="text-gray-500 text-sm mb-1">Phone Number</p>
                <p className="text-gray-900 font-medium">{rider.phone_number}</p>
              </div>
              <div>
                <p className="text-gray-500 text-sm mb-1">Vehicle Type</p>
                <p className="text-gray-900 font-medium capitalize">{rider.vehicle_type}</p>
              </div>
              <div>
                <p className="text-gray-500 text-sm mb-1">Total Deliveries</p>
                <p className="text-gray-900 font-medium">{rider.completed_deliveries}</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-xl font-bold text-gray-900 mb-6">Quick Actions</h2>
            <div className="space-y-3">
              <button
                onClick={() => navigate('/available-deliveries')}
                className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 rounded-lg transition flex items-center justify-center gap-2"
              >
                <Truck className="w-5 h-5" />
                Browse Available Deliveries
              </button>
              <button
                onClick={() => navigate('/earnings')}
                className="w-full bg-green-600 hover:bg-green-700 text-white font-semibold py-3 rounded-lg transition flex items-center justify-center gap-2"
              >
                <DollarSign className="w-5 h-5" />
                View Earnings History
              </button>
              <button
                className="w-full bg-gray-200 hover:bg-gray-300 text-gray-800 font-semibold py-3 rounded-lg transition"
              >
                Edit Profile
              </button>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <h2 className="text-xl font-bold text-gray-900 mb-6 flex items-center gap-2">
            <TrendingUp className="w-6 h-6 text-blue-600" />
            Performance This Week
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-lg p-6">
              <p className="text-gray-600 text-sm mb-2">Weekly Deliveries</p>
              <p className="text-4xl font-bold text-blue-600">0</p>
            </div>
            <div className="bg-gradient-to-br from-green-50 to-green-100 rounded-lg p-6">
              <p className="text-gray-600 text-sm mb-2">Weekly Earnings</p>
              <p className="text-4xl font-bold text-green-600">₦0</p>
            </div>
            <div className="bg-gradient-to-br from-purple-50 to-purple-100 rounded-lg p-6">
              <p className="text-gray-600 text-sm mb-2">On-Time Rate</p>
              <p className="text-4xl font-bold text-purple-600">0%</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
