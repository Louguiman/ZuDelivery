import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { MapPin, Package, Clock, DollarSign, AlertCircle } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

interface Delivery {
  id: string;
  pickup_address: string;
  delivery_address: string;
  service_type: string;
  distance_km: number;
  total_price: number;
  estimated_delivery_time: string;
  customer_notes: string;
}

type FilterType = 'all' | 'express' | 'standard' | 'economy';

export default function AvailableDeliveries() {
  const navigate = useNavigate();
  const [deliveries, setDeliveries] = useState<Delivery[]>([]);
  const [filteredDeliveries, setFilteredDeliveries] = useState<Delivery[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState<FilterType>('all');
  const [sortBy, setSortBy] = useState<'price' | 'distance' | 'time'>('price');
  const [riderId, setRiderId] = useState<string | null>(null);

  useEffect(() => {
    fetchRiderId();
  }, []);

  useEffect(() => {
    if (riderId) {
      fetchAvailableDeliveries();
      const subscription = supabase
        .channel(`deliveries_${riderId}`)
        .on('postgres_changes', {
          event: '*',
          schema: 'public',
          table: 'deliveries',
          filter: 'status=eq.pending',
        }, (payload) => {
          if (payload.eventType === 'INSERT') {
            setDeliveries(prev => [payload.new as Delivery, ...prev]);
          }
        })
        .subscribe();

      return () => {
        subscription.unsubscribe();
      };
    }
  }, [riderId]);

  useEffect(() => {
    let sorted = [...deliveries];
    if (filter !== 'all') {
      sorted = sorted.filter(d => d.service_type === filter);
    }

    sorted.sort((a, b) => {
      if (sortBy === 'price') return b.total_price - a.total_price;
      if (sortBy === 'distance') return a.distance_km - b.distance_km;
      if (sortBy === 'time') {
        return new Date(a.estimated_delivery_time).getTime() - new Date(b.estimated_delivery_time).getTime();
      }
      return 0;
    });

    setFilteredDeliveries(sorted);
  }, [deliveries, filter, sortBy]);

  const fetchRiderId = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        navigate('/auth');
        return;
      }

      const { data, error: err } = await supabase
        .from('riders')
        .select('id')
        .eq('user_id', user.id)
        .maybeSingle();

      if (err) throw err;
      if (!data) {
        navigate('/driver-onboarding');
        return;
      }

      setRiderId(data.id);
    } catch (err) {
      setError('Failed to load rider profile');
    }
  };

  const fetchAvailableDeliveries = async () => {
    try {
      setLoading(true);
      const { data, error: err } = await supabase
        .from('deliveries')
        .select('*')
        .eq('status', 'pending')
        .eq('rider_id', null)
        .order('created_at', { ascending: false });

      if (err) throw err;
      setDeliveries(data || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load deliveries');
    } finally {
      setLoading(false);
    }
  };

  const handleAcceptDelivery = async (deliveryId: string) => {
    if (!riderId) return;

    try {
      const { error: err } = await supabase
        .from('deliveries')
        .update({
          rider_id: riderId,
          status: 'accepted',
          updated_at: new Date().toISOString(),
        })
        .eq('id', deliveryId);

      if (err) throw err;
      navigate(`/delivery/${deliveryId}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to accept delivery');
    }
  };

  const getServiceBadgeColor = (type: string) => {
    const colors: Record<string, string> = {
      express: 'bg-red-100 text-red-800',
      standard: 'bg-blue-100 text-blue-800',
      economy: 'bg-green-100 text-green-800',
    };
    return colors[type] || 'bg-gray-100 text-gray-800';
  };

  const calculateEarnings = (price: number) => {
    return Math.round(price * 0.8);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-gray-600">Loading available deliveries...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-6xl mx-auto px-4 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Available Deliveries</h1>
          <p className="text-gray-600">Browse and accept deliveries to start earning</p>
        </div>

        {error && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg flex gap-3">
            <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0" />
            <p className="text-red-800">{error}</p>
          </div>
        )}

        <div className="bg-white rounded-lg shadow-md p-6 mb-6">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Service Type</label>
              <select
                value={filter}
                onChange={(e) => setFilter(e.target.value as FilterType)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="all">All Types</option>
                <option value="express">Express</option>
                <option value="standard">Standard</option>
                <option value="economy">Economy</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Sort By</label>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as 'price' | 'distance' | 'time')}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="price">Highest Price</option>
                <option value="distance">Shortest Distance</option>
                <option value="time">Earliest Time</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Available</label>
              <div className="px-3 py-2 bg-green-50 border border-green-200 rounded-lg text-green-800 font-semibold">
                {filteredDeliveries.length}
              </div>
            </div>
            <div className="flex items-end">
              <button
                onClick={fetchAvailableDeliveries}
                className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2 rounded-lg transition"
              >
                Refresh
              </button>
            </div>
          </div>
        </div>

        {filteredDeliveries.length === 0 ? (
          <div className="bg-white rounded-lg shadow-md p-12 text-center">
            <Package className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-gray-900 mb-2">No deliveries available</h3>
            <p className="text-gray-600">Check back soon or adjust your filters</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4">
            {filteredDeliveries.map((delivery) => (
              <div key={delivery.id} className="bg-white rounded-lg shadow-md hover:shadow-lg transition p-6">
                <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-3">
                      <span className={`px-3 py-1 rounded-full text-sm font-semibold ${getServiceBadgeColor(delivery.service_type)}`}>
                        {delivery.service_type.toUpperCase()}
                      </span>
                    </div>

                    <div className="space-y-2 mb-4">
                      <div className="flex gap-3">
                        <MapPin className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" />
                        <div>
                          <p className="text-xs text-gray-500 mb-1">Pickup</p>
                          <p className="text-sm font-medium text-gray-900">{delivery.pickup_address}</p>
                        </div>
                      </div>
                      <div className="flex gap-3">
                        <MapPin className="w-5 h-5 text-green-600 flex-shrink-0 mt-0.5" />
                        <div>
                          <p className="text-xs text-gray-500 mb-1">Delivery</p>
                          <p className="text-sm font-medium text-gray-900">{delivery.delivery_address}</p>
                        </div>
                      </div>
                    </div>

                    {delivery.customer_notes && (
                      <p className="text-sm text-gray-600 italic">Note: {delivery.customer_notes}</p>
                    )}
                  </div>

                  <div className="bg-gray-50 rounded-lg p-6 md:w-48">
                    <div className="space-y-4">
                      <div>
                        <p className="text-xs text-gray-500 mb-1">Distance</p>
                        <p className="text-lg font-bold text-gray-900">{delivery.distance_km} km</p>
                      </div>
                      <div>
                        <p className="text-xs text-gray-500 mb-1">You'll Earn</p>
                        <p className="text-2xl font-bold text-green-600">₦{calculateEarnings(delivery.total_price).toLocaleString()}</p>
                      </div>
                      <div>
                        <p className="text-xs text-gray-500 mb-1 flex items-center gap-1">
                          <Clock className="w-4 h-4" />
                          Deliver by
                        </p>
                        <p className="text-sm font-medium text-gray-900">
                          {new Date(delivery.estimated_delivery_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </p>
                      </div>
                      <button
                        onClick={() => handleAcceptDelivery(delivery.id)}
                        className="w-full bg-green-600 hover:bg-green-700 text-white font-semibold py-2 rounded-lg transition mt-2"
                      >
                        Accept Delivery
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
