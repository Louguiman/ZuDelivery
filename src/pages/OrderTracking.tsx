import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { MapPin, Package, Clock, CheckCircle, Phone, LogOut, ArrowLeft } from 'lucide-react';

interface Delivery {
  id: string;
  pickup_address: string;
  delivery_address: string;
  status: string;
  service_type: string;
  total_price: number;
  estimated_delivery_time: string;
  actual_delivery_time: string | null;
  customer_notes: string;
  created_at: string;
  rider_id: string | null;
}

interface Rider {
  display_name: string;
  phone_number: string;
  rating: number;
}

interface DeliveryItem {
  id: string;
  description: string;
  quantity: number;
}

const STATUS_TIMELINE = [
  { status: 'pending', label: 'Order Placed', icon: Package },
  { status: 'accepted', label: 'Rider Assigned', icon: CheckCircle },
  { status: 'picked_up', label: 'Picked Up', icon: MapPin },
  { status: 'in_transit', label: 'In Transit', icon: Phone },
  { status: 'delivered', label: 'Delivered', icon: CheckCircle },
];

export default function OrderTracking() {
  const { orderId } = useParams();
  const navigate = useNavigate();
  const [delivery, setDelivery] = useState<Delivery | null>(null);
  const [rider, setRider] = useState<Rider | null>(null);
  const [items, setItems] = useState<DeliveryItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchDelivery = async () => {
      try {
        const { data: deliveryData, error: deliveryError } = await supabase
          .from('deliveries')
          .select('*')
          .eq('id', orderId)
          .maybeSingle();

        if (deliveryError) throw deliveryError;
        if (!deliveryData) {
          navigate('/request');
          return;
        }

        setDelivery(deliveryData);

        if (deliveryData.rider_id) {
          const { data: riderData, error: riderError } = await supabase
            .from('riders')
            .select('display_name, phone_number, rating')
            .eq('id', deliveryData.rider_id)
            .maybeSingle();

          if (!riderError && riderData) {
            setRider(riderData);
          }
        }

        const { data: itemsData, error: itemsError } = await supabase
          .from('delivery_items')
          .select('*')
          .eq('delivery_id', orderId);

        if (!itemsError && itemsData) {
          setItems(itemsData);
        }
      } catch (err) {
        console.error('Error:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchDelivery();
    const interval = setInterval(fetchDelivery, 5000);
    return () => clearInterval(interval);
  }, [orderId, navigate]);

  const handleLogout = async () => {
    await supabase.auth.signOut();
    navigate('/');
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <nav className="bg-white border-b border-gray-200">
          <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 bg-gradient-to-br from-blue-600 to-blue-700 rounded-lg flex items-center justify-center">
                <Package className="w-5 h-5 text-white" />
              </div>
              <span className="font-bold text-xl">ZuDelivery</span>
            </div>
          </div>
        </nav>
        <div className="flex items-center justify-center h-96">
          <div className="text-gray-600">Loading delivery details...</div>
        </div>
      </div>
    );
  }

  if (!delivery) {
    return (
      <div className="min-h-screen bg-gray-50">
        <nav className="bg-white border-b border-gray-200">
          <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 bg-gradient-to-br from-blue-600 to-blue-700 rounded-lg flex items-center justify-center">
                <Package className="w-5 h-5 text-white" />
              </div>
              <span className="font-bold text-xl">ZuDelivery</span>
            </div>
          </div>
        </nav>
        <div className="flex items-center justify-center h-96">
          <div className="text-gray-600">Delivery not found</div>
        </div>
      </div>
    );
  }

  const currentStatusIndex = STATUS_TIMELINE.findIndex((s) => s.status === delivery.status);

  return (
    <div className="min-h-screen bg-gray-50">
      <nav className="sticky top-0 z-40 bg-white border-b border-gray-200">
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
          <button
            onClick={() => navigate('/request')}
            className="flex items-center gap-2 text-gray-600 hover:text-gray-900 transition"
          >
            <ArrowLeft className="w-5 h-5" />
            <span>New Delivery</span>
          </button>
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-gradient-to-br from-blue-600 to-blue-700 rounded-lg flex items-center justify-center">
              <Package className="w-5 h-5 text-white" />
            </div>
            <span className="font-bold text-xl">ZuDelivery</span>
          </div>
          <button
            onClick={handleLogout}
            className="flex items-center gap-2 text-gray-600 hover:text-gray-900 transition"
          >
            <LogOut className="w-5 h-5" />
            <span>Logout</span>
          </button>
        </div>
      </nav>

      <div className="max-w-6xl mx-auto px-6 py-12">
        <div className="grid md:grid-cols-3 gap-8">
          <div className="md:col-span-2 space-y-8">
            <div className="bg-white p-8 rounded-xl border border-gray-200">
              <h1 className="text-3xl font-bold text-gray-900 mb-2">Order #{orderId?.slice(0, 8).toUpperCase()}</h1>
              <p className="text-gray-600 mb-6">
                Created {new Date(delivery.created_at).toLocaleString()}
              </p>

              <div className="space-y-6">
                <h2 className="text-lg font-bold text-gray-900">Status Timeline</h2>

                <div className="space-y-4">
                  {STATUS_TIMELINE.map((item, idx) => {
                    const Icon = item.icon;
                    const isCompleted = idx <= currentStatusIndex;
                    const isActive = idx === currentStatusIndex;

                    return (
                      <div key={item.status} className="flex gap-4">
                        <div className="flex flex-col items-center">
                          <div
                            className={`w-10 h-10 rounded-full flex items-center justify-center transition ${
                              isCompleted
                                ? 'bg-green-600 text-white'
                                : 'bg-gray-200 text-gray-600'
                            } ${isActive ? 'ring-4 ring-green-200' : ''}`}
                          >
                            <Icon className="w-5 h-5" />
                          </div>
                          {idx < STATUS_TIMELINE.length - 1 && (
                            <div
                              className={`w-1 h-12 mt-2 ${
                                isCompleted ? 'bg-green-600' : 'bg-gray-200'
                              }`}
                            />
                          )}
                        </div>
                        <div className="pt-2">
                          <p
                            className={`font-semibold ${
                              isActive ? 'text-green-600' : 'text-gray-900'
                            }`}
                          >
                            {item.label}
                          </p>
                          {isCompleted && idx < currentStatusIndex && (
                            <p className="text-sm text-gray-500">Completed</p>
                          )}
                          {isActive && (
                            <p className="text-sm text-green-600 font-medium">In progress</p>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="bg-white p-8 rounded-xl border border-gray-200">
              <h2 className="text-lg font-bold text-gray-900 mb-6">Delivery Details</h2>

              <div className="space-y-6">
                <div>
                  <p className="text-sm text-gray-600 mb-1">Pickup Location</p>
                  <div className="flex items-start gap-3">
                    <MapPin className="w-5 h-5 text-blue-600 mt-0.5 flex-shrink-0" />
                    <p className="text-gray-900 font-medium">{delivery.pickup_address}</p>
                  </div>
                </div>

                <div>
                  <p className="text-sm text-gray-600 mb-1">Delivery Location</p>
                  <div className="flex items-start gap-3">
                    <MapPin className="w-5 h-5 text-green-600 mt-0.5 flex-shrink-0" />
                    <p className="text-gray-900 font-medium">{delivery.delivery_address}</p>
                  </div>
                </div>

                {items.length > 0 && (
                  <div>
                    <p className="text-sm text-gray-600 mb-3">Items</p>
                    <ul className="space-y-2">
                      {items.map((item) => (
                        <li key={item.id} className="flex justify-between text-gray-700">
                          <span>{item.description}</span>
                          <span className="text-gray-500">×{item.quantity}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {delivery.customer_notes && (
                  <div>
                    <p className="text-sm text-gray-600 mb-1">Special Instructions</p>
                    <p className="text-gray-700">{delivery.customer_notes}</p>
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="md:col-span-1 space-y-6">
            <div className="bg-white p-8 rounded-xl border border-gray-200">
              <h2 className="text-lg font-bold text-gray-900 mb-6">Pricing</h2>

              <div className="space-y-4 pb-6 border-b border-gray-200">
                <div className="flex justify-between">
                  <span className="text-gray-600">Service</span>
                  <span className="font-medium text-gray-900 capitalize">{delivery.service_type}</span>
                </div>
                <div className="flex justify-between text-lg">
                  <span className="font-semibold text-gray-900">Total</span>
                  <span className="font-bold text-blue-600">{delivery.total_price} FCFA</span>
                </div>
              </div>

              <div className="pt-4 space-y-2">
                <div className="flex items-center gap-2 text-gray-700">
                  <Clock className="w-4 h-4 text-blue-600" />
                  <span className="text-sm">
                    Est. delivery:{' '}
                    {new Date(delivery.estimated_delivery_time).toLocaleString()}
                  </span>
                </div>

                {delivery.actual_delivery_time && (
                  <div className="flex items-center gap-2 text-green-700">
                    <CheckCircle className="w-4 h-4" />
                    <span className="text-sm">
                      Delivered:{' '}
                      {new Date(delivery.actual_delivery_time).toLocaleString()}
                    </span>
                  </div>
                )}
              </div>
            </div>

            {rider && (
              <div className="bg-white p-8 rounded-xl border border-gray-200">
                <h2 className="text-lg font-bold text-gray-900 mb-6">Your Driver</h2>

                <div className="space-y-4">
                  <div>
                    <p className="text-sm text-gray-600 mb-1">Name</p>
                    <p className="font-semibold text-gray-900">{rider.display_name}</p>
                  </div>

                  <div>
                    <p className="text-sm text-gray-600 mb-1">Phone</p>
                    <a
                      href={`tel:${rider.phone_number}`}
                      className="flex items-center gap-2 text-blue-600 hover:underline font-medium"
                    >
                      <Phone className="w-4 h-4" />
                      {rider.phone_number}
                    </a>
                  </div>

                  <div>
                    <p className="text-sm text-gray-600 mb-1">Rating</p>
                    <div className="flex items-center gap-1">
                      {[...Array(5)].map((_, i) => (
                        <div
                          key={i}
                          className={`w-4 h-4 rounded-full ${
                            i < Math.round(rider.rating)
                              ? 'bg-yellow-400'
                              : 'bg-gray-200'
                          }`}
                        />
                      ))}
                      <span className="text-sm text-gray-600 ml-2">{rider.rating.toFixed(1)}</span>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {delivery.status === 'pending' && (
              <div className="bg-blue-50 border border-blue-200 p-6 rounded-xl">
                <p className="text-sm text-blue-900">
                  Your delivery is being reviewed. A rider will be assigned shortly.
                </p>
              </div>
            )}

            {delivery.status === 'delivered' && (
              <div className="bg-green-50 border border-green-200 p-6 rounded-xl">
                <p className="text-sm text-green-900">
                  Delivery completed! Thank you for using ZuDelivery.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
