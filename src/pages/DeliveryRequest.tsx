import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { MapPin, Package, ArrowRight, Truck, LogOut } from 'lucide-react';

type ServiceType = 'economy' | 'standard' | 'express';

const PRICING = {
  base: 500,
  distance: [
    { max: 3, surcharge: 0 },
    { max: 7, surcharge: 300 },
    { max: 12, surcharge: 600 },
    { max: Infinity, surcharge: 1000 },
  ],
  multiplier: {
    economy: 1,
    standard: 1.5,
    express: 2,
  },
};

export default function DeliveryRequest() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const [pickupAddress, setPickupAddress] = useState('');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [serviceType, setServiceType] = useState<ServiceType>('standard');
  const [distance, setDistance] = useState('');
  const [items, setItems] = useState([{ description: '', quantity: 1 }]);
  const [notes, setNotes] = useState('');

  const calculatePrice = (): number => {
    if (!distance) return 0;
    const dist = parseFloat(distance);
    if (isNaN(dist)) return 0;

    const surchargeObj = PRICING.distance.find((d) => dist <= d.max);
    const surcharge = surchargeObj ? surchargeObj.surcharge : 1000;
    const basePrice = PRICING.base + surcharge;
    const multiplier = PRICING.multiplier[serviceType];

    return Math.round(basePrice * multiplier);
  };

  const getSLA = () => {
    switch (serviceType) {
      case 'economy':
        return '>2 days';
      case 'standard':
        return '3–5 hours';
      case 'express':
        return '≤6 hours';
    }
  };

  const handleAddItem = () => {
    setItems([...items, { description: '', quantity: 1 }]);
  };

  const handleRemoveItem = (idx: number) => {
    setItems(items.filter((_, i) => i !== idx));
  };

  const handleItemChange = (idx: number, field: string, value: any) => {
    const updated = [...items];
    updated[idx] = { ...updated[idx], [field]: value };
    setItems(updated);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) throw new Error('Not authenticated');

      const { data: customer } = await supabase
        .from('customers')
        .select('id')
        .eq('user_id', user.id)
        .maybeSingle();

      if (!customer) throw new Error('Customer profile not found');

      const totalPrice = calculatePrice();
      const estimatedDeliveryTime = new Date();
      if (serviceType === 'economy') {
        estimatedDeliveryTime.setDate(estimatedDeliveryTime.getDate() + 2);
      } else if (serviceType === 'standard') {
        estimatedDeliveryTime.setHours(estimatedDeliveryTime.getHours() + 4);
      } else {
        estimatedDeliveryTime.setHours(estimatedDeliveryTime.getHours() + 6);
      }

      const { data: delivery, error: deliveryError } = await supabase
        .from('deliveries')
        .insert({
          customer_id: customer.id,
          pickup_address: pickupAddress,
          delivery_address: deliveryAddress,
          service_type: serviceType,
          distance_km: parseFloat(distance),
          base_price: PRICING.base,
          distance_surcharge: calculatePrice() - PRICING.base,
          total_price: totalPrice,
          estimated_delivery_time: estimatedDeliveryTime.toISOString(),
          customer_notes: notes,
        })
        .select()
        .single();

      if (deliveryError) throw deliveryError;

      for (const item of items) {
        if (item.description) {
          const { error: itemError } = await supabase.from('delivery_items').insert({
            delivery_id: delivery.id,
            description: item.description,
            quantity: item.quantity,
          });
          if (itemError) throw itemError;
        }
      }

      setSubmitted(true);
      setTimeout(() => {
        navigate(`/track/${delivery.id}`);
      }, 2000);
    } catch (err) {
      console.error('Error:', err);
      alert('Failed to create delivery: ' + (err instanceof Error ? err.message : 'Unknown error'));
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    navigate('/');
  };

  if (submitted) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center p-6">
        <div className="text-center">
          <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <div className="text-3xl">✓</div>
          </div>
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Delivery Requested!</h1>
          <p className="text-gray-600 mb-6">Your delivery has been confirmed. Redirecting to tracking...</p>
          <div className="inline-flex items-center gap-2">
            <div className="w-4 h-4 bg-blue-600 rounded-full animate-pulse"></div>
            <span className="text-sm text-gray-600">Preparing your order</span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <nav className="sticky top-0 z-40 bg-white border-b border-gray-200">
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-gradient-to-br from-blue-600 to-blue-700 rounded-lg flex items-center justify-center">
              <Truck className="w-5 h-5 text-white" />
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

      <div className="max-w-4xl mx-auto px-6 py-12">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">Request a Delivery</h1>
        <p className="text-gray-600 mb-8">Fill in your delivery details and we'll calculate the price instantly.</p>

        <form onSubmit={handleSubmit} className="grid md:grid-cols-3 gap-8">
          <div className="md:col-span-2 space-y-6">
            <div className="bg-white p-8 rounded-xl border border-gray-200">
              <h2 className="text-lg font-bold text-gray-900 mb-6 flex items-center gap-2">
                <MapPin className="w-5 h-5 text-blue-600" />
                Pickup & Delivery Locations
              </h2>

              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Pickup Address
                  </label>
                  <input
                    type="text"
                    value={pickupAddress}
                    onChange={(e) => setPickupAddress(e.target.value)}
                    placeholder="Enter pickup location"
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Delivery Address
                  </label>
                  <input
                    type="text"
                    value={deliveryAddress}
                    onChange={(e) => setDeliveryAddress(e.target.value)}
                    placeholder="Enter delivery location"
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Distance (km)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    value={distance}
                    onChange={(e) => setDistance(e.target.value)}
                    placeholder="Enter distance"
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    required
                  />
                </div>
              </div>
            </div>

            <div className="bg-white p-8 rounded-xl border border-gray-200">
              <h2 className="text-lg font-bold text-gray-900 mb-6 flex items-center gap-2">
                <Package className="w-5 h-5 text-blue-600" />
                What are you sending?
              </h2>

              <div className="space-y-4 mb-4">
                {items.map((item, idx) => (
                  <div key={idx} className="flex gap-3 items-end">
                    <div className="flex-1">
                      <input
                        type="text"
                        value={item.description}
                        onChange={(e) => handleItemChange(idx, 'description', e.target.value)}
                        placeholder="Item description"
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                    </div>
                    <div className="w-20">
                      <input
                        type="number"
                        min="1"
                        value={item.quantity}
                        onChange={(e) => handleItemChange(idx, 'quantity', parseInt(e.target.value))}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                    </div>
                    {items.length > 1 && (
                      <button
                        type="button"
                        onClick={() => handleRemoveItem(idx)}
                        className="px-3 py-2 text-red-600 hover:bg-red-50 rounded-lg transition"
                      >
                        Remove
                      </button>
                    )}
                  </div>
                ))}
              </div>

              <button
                type="button"
                onClick={handleAddItem}
                className="text-blue-600 font-medium text-sm hover:underline"
              >
                + Add another item
              </button>

              <div className="mt-6 pt-6 border-t border-gray-200">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Additional Notes
                </label>
                <textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Any special instructions?"
                  rows={3}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>
          </div>

          <div className="md:col-span-1">
            <div className="bg-white p-8 rounded-xl border border-gray-200 sticky top-24">
              <h2 className="text-lg font-bold text-gray-900 mb-6">Pricing Summary</h2>

              <div className="space-y-4 mb-6 pb-6 border-b border-gray-200">
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600">Base fare</span>
                  <span className="text-gray-900 font-medium">{PRICING.base} FCFA</span>
                </div>

                {distance && (
                  <>
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-600">Distance surcharge</span>
                      <span className="text-gray-900 font-medium">
                        {calculatePrice() - PRICING.base} FCFA
                      </span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-600">Service multiplier</span>
                      <span className="text-gray-900 font-medium">×{PRICING.multiplier[serviceType]}</span>
                    </div>
                  </>
                )}
              </div>

              <div className="mb-8">
                <div className="flex justify-between items-end mb-2">
                  <span className="text-gray-600">Total Price</span>
                  <span className="text-3xl font-bold text-blue-600">{calculatePrice()}</span>
                </div>
                <p className="text-xs text-gray-500">FCFA</p>
              </div>

              <div className="space-y-3 mb-6">
                <h3 className="text-sm font-semibold text-gray-900">Service Options</h3>
                {['economy', 'standard', 'express'].map((type) => (
                  <label key={type} className="flex items-center gap-3 cursor-pointer">
                    <input
                      type="radio"
                      name="serviceType"
                      value={type}
                      checked={serviceType === type}
                      onChange={(e) => setServiceType(e.target.value as ServiceType)}
                      className="w-4 h-4 text-blue-600"
                    />
                    <span className="flex-1">
                      <span className="text-sm font-medium text-gray-900 capitalize">{type}</span>
                      <span className="text-xs text-gray-500 block">
                        {type === 'economy'
                          ? '>2 days'
                          : type === 'standard'
                            ? '3–5 hours'
                            : '≤6 hours'}
                      </span>
                    </span>
                  </label>
                ))}
              </div>

              <button
                type="submit"
                disabled={loading || !pickupAddress || !deliveryAddress || !distance}
                className="w-full flex items-center justify-center gap-2 py-3 bg-blue-600 text-white font-semibold rounded-lg hover:bg-blue-700 transition disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? 'Processing...' : 'Request Delivery'}
                {!loading && <ArrowRight className="w-4 h-4" />}
              </button>

              <p className="text-xs text-gray-500 text-center mt-4">
                SLA: {getSLA()}
              </p>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
