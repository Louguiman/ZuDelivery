import { useNavigate } from 'react-router-dom';
import { Zap, Clock, Truck, ArrowRight } from 'lucide-react';

export default function Landing() {
  const navigate = useNavigate();

  const services = [
    {
      title: 'Economy',
      description: 'Non-urgent, batched shipments',
      sla: '>2 days',
      icon: Truck,
      color: 'bg-blue-50 border-blue-200',
      badge: 'Most Affordable',
    },
    {
      title: 'Standard',
      description: 'Balanced speed and cost',
      sla: '3–5 hours',
      icon: Clock,
      color: 'bg-emerald-50 border-emerald-200',
      badge: 'Most Popular',
    },
    {
      title: 'Express',
      description: 'Urgent business needs',
      sla: '≤6 hours',
      icon: Zap,
      color: 'bg-orange-50 border-orange-200',
      badge: 'Premium Service',
    },
  ];

  return (
    <div className="min-h-screen bg-white">
      <nav className="sticky top-0 z-50 bg-white border-b border-gray-200">
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-gradient-to-br from-blue-600 to-blue-700 rounded-lg flex items-center justify-center">
              <Truck className="w-5 h-5 text-white" />
            </div>
            <span className="font-bold text-xl">ZuDelivery</span>
          </div>
          <button
            onClick={() => navigate('/auth')}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 transition"
          >
            Sign In
          </button>
        </div>
      </nav>

      <section className="max-w-6xl mx-auto px-6 py-20">
        <div className="text-center mb-16">
          <h1 className="text-5xl md:text-6xl font-bold text-gray-900 mb-6 leading-tight">
            Move packages. <br />
            <span className="text-blue-600">Reliably. Affordably.</span>
          </h1>
          <p className="text-xl text-gray-600 mb-8 max-w-2xl mx-auto leading-relaxed">
            ZuDelivery is Africa's courier-first logistics platform for individuals, businesses, and online sellers.
          </p>
          <button
            onClick={() => navigate('/auth')}
            className="inline-flex items-center gap-2 px-8 py-4 bg-blue-600 text-white text-lg font-semibold rounded-lg hover:bg-blue-700 transition"
          >
            Get Started
            <ArrowRight className="w-5 h-5" />
          </button>
        </div>

        <div className="grid md:grid-cols-3 gap-6 mb-20">
          {services.map((service) => {
            const Icon = service.icon;
            return (
              <div
                key={service.title}
                className={`p-8 rounded-2xl border-2 ${service.color} transition-all hover:shadow-lg`}
              >
                <div className="flex items-center justify-between mb-4">
                  <Icon className="w-8 h-8 text-gray-700" />
                  <span className="text-xs font-semibold text-gray-600 bg-white px-3 py-1 rounded-full">
                    {service.badge}
                  </span>
                </div>
                <h3 className="text-2xl font-bold text-gray-900 mb-2">{service.title}</h3>
                <p className="text-gray-600 mb-4">{service.description}</p>
                <div className="pt-4 border-t-2 border-gray-300">
                  <p className="text-sm text-gray-600">Delivery SLA</p>
                  <p className="text-lg font-bold text-gray-900">{service.sla}</p>
                </div>
              </div>
            );
          })}
        </div>

        <div className="bg-gradient-to-r from-gray-50 to-gray-100 rounded-2xl p-12 mb-20">
          <h2 className="text-3xl font-bold text-gray-900 mb-8">Simple, Transparent Pricing</h2>
          <div className="grid md:grid-cols-3 gap-6 mb-8">
            <div>
              <p className="text-sm text-gray-600 mb-2">Base Fare</p>
              <p className="text-3xl font-bold text-gray-900">500 FCFA</p>
            </div>
            <div>
              <p className="text-sm text-gray-600 mb-2">Distance Add-on</p>
              <p className="text-gray-700">0–3 km: +0 | 3–7 km: +300 | 7–12 km: +600 | 12+ km: +1,000</p>
            </div>
            <div>
              <p className="text-sm text-gray-600 mb-2">Example: 5km Economy</p>
              <p className="text-3xl font-bold text-blue-600">800 FCFA</p>
            </div>
          </div>
          <button
            onClick={() => navigate('/auth')}
            className="w-full md:w-auto px-6 py-3 bg-blue-600 text-white font-semibold rounded-lg hover:bg-blue-700 transition"
          >
            Calculate Your Price
          </button>
        </div>

        <div className="grid md:grid-cols-2 gap-12">
          <div>
            <h3 className="text-2xl font-bold text-gray-900 mb-4">For Individuals</h3>
            <ul className="space-y-3 text-gray-700">
              <li className="flex items-start gap-3">
                <div className="w-5 h-5 rounded-full bg-blue-600 flex items-center justify-center text-white text-xs mt-1">✓</div>
                Send documents, parcels, and packages
              </li>
              <li className="flex items-start gap-3">
                <div className="w-5 h-5 rounded-full bg-blue-600 flex items-center justify-center text-white text-xs mt-1">✓</div>
                Real-time tracking from pickup to delivery
              </li>
              <li className="flex items-start gap-3">
                <div className="w-5 h-5 rounded-full bg-blue-600 flex items-center justify-center text-white text-xs mt-1">✓</div>
                Three service levels to fit your budget
              </li>
            </ul>
          </div>
          <div>
            <h3 className="text-2xl font-bold text-gray-900 mb-4">For Businesses</h3>
            <ul className="space-y-3 text-gray-700">
              <li className="flex items-start gap-3">
                <div className="w-5 h-5 rounded-full bg-blue-600 flex items-center justify-center text-white text-xs mt-1">✓</div>
                Reliable, same-day delivery for your customers
              </li>
              <li className="flex items-start gap-3">
                <div className="w-5 h-5 rounded-full bg-blue-600 flex items-center justify-center text-white text-xs mt-1">✓</div>
                Volume discounts and partner pricing available
              </li>
              <li className="flex items-start gap-3">
                <div className="w-5 h-5 rounded-full bg-blue-600 flex items-center justify-center text-white text-xs mt-1">✓</div>
                API integration for seamless automation
              </li>
            </ul>
          </div>
        </div>
      </section>

      <footer className="bg-gray-900 text-white mt-20">
        <div className="max-w-6xl mx-auto px-6 py-12">
          <div className="grid md:grid-cols-4 gap-8 mb-8">
            <div>
              <div className="flex items-center gap-2 mb-4">
                <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center">
                  <Truck className="w-5 h-5" />
                </div>
                <span className="font-bold text-lg">ZuDelivery</span>
              </div>
              <p className="text-gray-400 text-sm">Africa's courier-first logistics platform.</p>
            </div>
            <div>
              <h4 className="font-semibold mb-4">Product</h4>
              <ul className="space-y-2 text-gray-400 text-sm">
                <li>Services</li>
                <li>Pricing</li>
                <li>API Docs</li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold mb-4">Company</h4>
              <ul className="space-y-2 text-gray-400 text-sm">
                <li>About</li>
                <li>Contact</li>
                <li>Careers</li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold mb-4">Legal</h4>
              <ul className="space-y-2 text-gray-400 text-sm">
                <li>Terms</li>
                <li>Privacy</li>
                <li>Support</li>
              </ul>
            </div>
          </div>
          <div className="border-t border-gray-800 pt-8 text-center text-gray-400 text-sm">
            <p>&copy; 2026 ZuDelivery. All rights reserved.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
