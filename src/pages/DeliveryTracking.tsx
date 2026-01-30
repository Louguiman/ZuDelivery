import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { MapPin, Phone, Package, CheckCircle2, Clock, AlertCircle, Navigation2 } from 'lucide-react';

interface Delivery {
  id: string;
  pickup_address: string;
  delivery_address: string;
  status: string;
  estimated_delivery_time: string;
  customer_notes: string;
  distance_km: number;
  total_price: number;
}

interface CustomerInfo {
  display_name: string;
  phone_number: string;
}

export default function DeliveryTracking() {
  const { deliveryId } = useParams<{ deliveryId: string }>();
  const navigate = useNavigate();
  const [delivery, setDelivery] = useState<Delivery | null>(null);
  const [customer, setCustomer] = useState<CustomerInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [currentStatus, setCurrentStatus] = useState('');
  const [updating, setUpdating] = useState(false);
  const [latitude, setLatitude] = useState<number | null>(null);
  const [longitude, setLongitude] = useState<number | null>(null);
  const [trackingActive, setTrackingActive] = useState(false);

  useEffect(() => {
    if (deliveryId) {
      fetchDelivery();
      subscribeToDeliveryUpdates();
    }
  }, [deliveryId]);

  useEffect(() => {
    if (trackingActive) {
      const watchId = navigator.geolocation.watchPosition(
        (position) => {
          setLatitude(position.coords.latitude);
          setLongitude(position.coords.longitude);
        },
        (err) => {
          console.error('Geolocation error:', err);
          setError('Could not access location');
        }
      );

      return () => navigator.geolocation.clearWatch(watchId);
    }
  }, [trackingActive]);

  const subscribeToDeliveryUpdates = () => {
    if (!deliveryId) return;

    const subscription = supabase
      .channel(`delivery_${deliveryId}`)
      .on('postgres_changes', {
        event: 'UPDATE',
        schema: 'public',
        table: 'deliveries',
        filter: `id=eq.${deliveryId}`,
      }, (payload) => {
        setDelivery(payload.new as Delivery);
        setCurrentStatus(payload.new.status);
      })
      .subscribe();

    return () => {
      subscription.unsubscribe();
    };
  };

  const fetchDelivery = async () => {
    try {
      setLoading(true);
      if (!deliveryId) return;

      const { data: deliveryData, error: deliveryError } = await supabase
        .from('deliveries')
        .select('*')
        .eq('id', deliveryId)
        .maybeSingle();

      if (deliveryError) throw deliveryError;
      if (!deliveryData) {
        setError('Delivery not found');
        return;
      }

      setDelivery(deliveryData);
      setCurrentStatus(deliveryData.status);

      if (deliveryData.customer_id) {
        const { data: customerData, error: customerError } = await supabase
          .from('customers')
          .select('display_name, phone_number')
          .eq('id', deliveryData.customer_id)
          .maybeSingle();

        if (customerError) throw customerError;
        if (customerData) {
          setCustomer(customerData);
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load delivery');
    } finally {
      setLoading(false);
    }
  };

  const updateDeliveryStatus = async (newStatus: string) => {
    if (!deliveryId) return;

    try {
      setUpdating(true);
      const { error: err } = await supabase
        .from('deliveries')
        .update({
          status: newStatus,
          updated_at: new Date().toISOString(),
          ...(newStatus === 'picked_up' && { pickup_time: new Date().toISOString() }),
          ...(newStatus === 'delivered' && { actual_delivery_time: new Date().toISOString() }),
        })
        .eq('id', deliveryId);

      if (err) throw err;

      if (latitude && longitude) {
        await supabase.from('delivery_tracking').insert({
          delivery_id: deliveryId,
          latitude,
          longitude,
          status: newStatus,
        });
      }

      setCurrentStatus(newStatus);
      if (newStatus === 'delivered') {
        setTrackingActive(false);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update status');
    } finally {
      setUpdating(false);
    }
  };

  const toggleTracking = () => {
    if (!trackingActive) {
      if ('geolocation' in navigator) {
        setTrackingActive(true);
      } else {
        setError('Geolocation is not supported');
      }
    } else {
      setTrackingActive(false);
    }
  };

  const getStatusColor = (status: string) => {
    const colors: Record<string, string> = {
      accepted: 'bg-blue-100 text-blue-800',
      picked_up: 'bg-yellow-100 text-yellow-800',
      in_transit: 'bg-purple-100 text-purple-800',
      delivered: 'bg-green-100 text-green-800',
      cancelled: 'bg-red-100 text-red-800',
      pending: 'bg-gray-100 text-gray-800',
    };
    return colors[status] || 'bg-gray-100 text-gray-800';
  };

  const getStatusSteps = () => {
    const steps = [
      { status: 'accepted', label: 'Accepted', icon: CheckCircle2 },
      { status: 'picked_up', label: 'Picked Up', icon: Package },
      { status: 'in_transit', label: 'In Transit', icon: Navigation2 },
      { status: 'delivered', label: 'Delivered', icon: CheckCircle2 },
    ];
    return steps;
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-gray-600">Loading delivery details...</div>
      </div>
    );
  }

  if (!delivery) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <AlertCircle className="w-12 h-12 text-red-500 mx-auto mb-4" />
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Delivery Not Found</h2>
          <button
            onClick={() => navigate('/driver-dashboard')}
            className="bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2 px-4 rounded-lg"
          >
            Back to Dashboard
          </button>
        </div>
      </div>
    );
  }

  const statusSteps = getStatusSteps();
  const currentStepIndex = statusSteps.findIndex(s => s.status === currentStatus);

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-blue-100 py-8 px-4">
      <div className="max-w-4xl mx-auto">
        <button
          onClick={() => navigate('/driver-dashboard')}
          className="mb-6 text-blue-600 hover:text-blue-800 font-semibold"
        >
          ← Back to Dashboard
        </button>

        {error && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg flex gap-3">
            <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0" />
            <p className="text-red-800">{error}</p>
          </div>
        )}

        <div className="bg-white rounded-lg shadow-lg overflow-hidden">
          <div className="bg-gradient-to-r from-blue-600 to-blue-700 px-8 py-6">
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-3xl font-bold text-white mb-1">Active Delivery</h1>
                <p className="text-blue-100">Order #{delivery.id.slice(0, 8)}</p>
              </div>
              <span className={`px-4 py-2 rounded-lg font-semibold text-lg ${getStatusColor(currentStatus)}`}>
                {currentStatus.toUpperCase().replace('_', ' ')}
              </span>
            </div>
          </div>

          <div className="p-8">
            <div className="mb-8">
              <h2 className="text-lg font-bold text-gray-900 mb-6">Status Progress</h2>
              <div className="flex justify-between">
                {statusSteps.map((step, index) => {
                  const IconComponent = step.icon;
                  const isCompleted = index < currentStepIndex;
                  const isCurrent = index === currentStepIndex;

                  return (
                    <div key={step.status} className="flex-1 flex flex-col items-center">
                      <div className={`w-12 h-12 rounded-full flex items-center justify-center mb-3 ${
                        isCompleted ? 'bg-green-100' :
                        isCurrent ? 'bg-blue-600' :
                        'bg-gray-200'
                      }`}>
                        <IconComponent className={`w-6 h-6 ${
                          isCompleted ? 'text-green-600' :
                          isCurrent ? 'text-white' :
                          'text-gray-400'
                        }`} />
                      </div>
                      <p className={`text-sm font-medium text-center ${
                        isCompleted || isCurrent ? 'text-gray-900' : 'text-gray-400'
                      }`}>
                        {step.label}
                      </p>
                      {index < statusSteps.length - 1 && (
                        <div className={`w-1 h-6 mt-3 ${isCompleted ? 'bg-green-600' : 'bg-gray-200'}`} />
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-8">
              <div className="bg-gray-50 rounded-lg p-6">
                <h3 className="font-bold text-gray-900 mb-4 flex items-center gap-2">
                  <MapPin className="w-5 h-5 text-blue-600" />
                  Pickup Location
                </h3>
                <p className="text-gray-700 mb-4">{delivery.pickup_address}</p>
                <button
                  className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2 rounded-lg transition"
                  onClick={() => window.open(`https://maps.google.com/?q=${encodeURIComponent(delivery.pickup_address)}`, '_blank')}
                >
                  Open in Maps
                </button>
              </div>

              <div className="bg-gray-50 rounded-lg p-6">
                <h3 className="font-bold text-gray-900 mb-4 flex items-center gap-2">
                  <MapPin className="w-5 h-5 text-green-600" />
                  Delivery Location
                </h3>
                <p className="text-gray-700 mb-4">{delivery.delivery_address}</p>
                <button
                  className="w-full bg-green-600 hover:bg-green-700 text-white font-semibold py-2 rounded-lg transition"
                  onClick={() => window.open(`https://maps.google.com/?q=${encodeURIComponent(delivery.delivery_address)}`, '_blank')}
                >
                  Open in Maps
                </button>
              </div>
            </div>

            {customer && (
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-6 mb-8">
                <h3 className="font-bold text-gray-900 mb-4">Customer Details</h3>
                <div className="space-y-3">
                  <div className="flex items-center gap-3">
                    <span className="font-medium text-gray-700 w-24">Name:</span>
                    <span className="text-gray-900">{customer.display_name}</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <Phone className="w-5 h-5 text-blue-600" />
                    <a href={`tel:${customer.phone_number}`} className="text-blue-600 hover:underline font-semibold">
                      {customer.phone_number}
                    </a>
                  </div>
                </div>
              </div>
            )}

            {delivery.customer_notes && (
              <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-6 mb-8">
                <h3 className="font-bold text-gray-900 mb-2">Customer Notes</h3>
                <p className="text-gray-700">{delivery.customer_notes}</p>
              </div>
            )}

            <div className="grid grid-cols-3 gap-4 mb-8">
              <div className="bg-gray-50 rounded-lg p-4 text-center">
                <p className="text-xs text-gray-500 mb-1">Distance</p>
                <p className="text-2xl font-bold text-gray-900">{delivery.distance_km} km</p>
              </div>
              <div className="bg-gray-50 rounded-lg p-4 text-center">
                <p className="text-xs text-gray-500 mb-1">Delivery By</p>
                <p className="text-lg font-bold text-gray-900">
                  {new Date(delivery.estimated_delivery_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </p>
              </div>
              <div className="bg-gray-50 rounded-lg p-4 text-center">
                <p className="text-xs text-gray-500 mb-1">Earnings</p>
                <p className="text-2xl font-bold text-green-600">₦{Math.round(delivery.total_price * 0.8).toLocaleString()}</p>
              </div>
            </div>

            <div className="space-y-3">
              <button
                onClick={toggleTracking}
                className={`w-full font-semibold py-3 rounded-lg transition flex items-center justify-center gap-2 ${
                  trackingActive
                    ? 'bg-red-600 hover:bg-red-700 text-white'
                    : 'bg-orange-600 hover:bg-orange-700 text-white'
                }`}
              >
                <Navigation2 className="w-5 h-5" />
                {trackingActive ? 'Stop Sharing Location' : 'Start Sharing Location'}
              </button>

              {currentStatus === 'accepted' && (
                <button
                  onClick={() => updateDeliveryStatus('picked_up')}
                  disabled={updating}
                  className="w-full bg-yellow-600 hover:bg-yellow-700 disabled:bg-yellow-400 text-white font-semibold py-3 rounded-lg transition"
                >
                  {updating ? 'Updating...' : 'Mark as Picked Up'}
                </button>
              )}

              {currentStatus === 'picked_up' && (
                <button
                  onClick={() => updateDeliveryStatus('in_transit')}
                  disabled={updating}
                  className="w-full bg-purple-600 hover:bg-purple-700 disabled:bg-purple-400 text-white font-semibold py-3 rounded-lg transition"
                >
                  {updating ? 'Updating...' : 'Start Transit'}
                </button>
              )}

              {currentStatus === 'in_transit' && (
                <button
                  onClick={() => updateDeliveryStatus('delivered')}
                  disabled={updating}
                  className="w-full bg-green-600 hover:bg-green-700 disabled:bg-green-400 text-white font-semibold py-3 rounded-lg transition"
                >
                  {updating ? 'Updating...' : 'Mark as Delivered'}
                </button>
              )}

              {currentStatus === 'delivered' && (
                <div className="bg-green-50 border border-green-200 rounded-lg p-4 text-center">
                  <CheckCircle2 className="w-8 h-8 text-green-600 mx-auto mb-2" />
                  <p className="font-semibold text-green-800">Delivery completed successfully!</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
