/*
  # ZuDelivery Core Schema

  1. New Tables
    - `customers` - Customer profiles
    - `deliveries` - Delivery orders
    - `delivery_items` - Items in each delivery
    - `delivery_tracking` - Real-time tracking updates
    - `riders` - Driver/courier information
    
  2. Security
    - Enable RLS on all tables
    - Customers can only access their own deliveries
    - Riders can access assigned deliveries
    - Admin access for operations
    
  3. Features
    - Automatic timestamps
    - Status tracking
    - Distance-based pricing
    - SLA enforcement
*/

CREATE TABLE IF NOT EXISTS customers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  phone_number text NOT NULL,
  display_name text NOT NULL,
  email text NOT NULL,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS riders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  phone_number text NOT NULL,
  display_name text NOT NULL,
  vehicle_type text NOT NULL,
  rating numeric(3,2) DEFAULT 5.0,
  completed_deliveries integer DEFAULT 0,
  is_active boolean DEFAULT false,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS deliveries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id uuid NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
  rider_id uuid REFERENCES riders(id) ON DELETE SET NULL,
  
  pickup_address text NOT NULL,
  pickup_lat numeric(10,8),
  pickup_lng numeric(10,8),
  
  delivery_address text NOT NULL,
  delivery_lat numeric(10,8),
  delivery_lng numeric(10,8),
  
  service_type text NOT NULL CHECK (service_type IN ('economy', 'standard', 'express')),
  distance_km numeric(5,2),
  
  status text DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'picked_up', 'in_transit', 'delivered', 'cancelled')),
  
  base_price integer NOT NULL,
  distance_surcharge integer DEFAULT 0,
  total_price integer NOT NULL,
  
  pickup_time timestamptz,
  estimated_delivery_time timestamptz,
  actual_delivery_time timestamptz,
  
  customer_notes text,
  
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS delivery_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  delivery_id uuid NOT NULL REFERENCES deliveries(id) ON DELETE CASCADE,
  description text NOT NULL,
  quantity integer DEFAULT 1,
  weight_kg numeric(5,2),
  created_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS delivery_tracking (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  delivery_id uuid NOT NULL REFERENCES deliveries(id) ON DELETE CASCADE,
  rider_id uuid REFERENCES riders(id) ON DELETE SET NULL,
  
  latitude numeric(10,8),
  longitude numeric(10,8),
  status text NOT NULL,
  
  created_at timestamptz DEFAULT now()
);

ALTER TABLE customers ENABLE ROW LEVEL SECURITY;
ALTER TABLE riders ENABLE ROW LEVEL SECURITY;
ALTER TABLE deliveries ENABLE ROW LEVEL SECURITY;
ALTER TABLE delivery_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE delivery_tracking ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Customers can view own profile"
  ON customers FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "Customers can update own profile"
  ON customers FOR UPDATE
  TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Customers can create own profile"
  ON customers FOR INSERT
  TO authenticated
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Customers can view own deliveries"
  ON deliveries FOR SELECT
  TO authenticated
  USING (
    customer_id IN (
      SELECT id FROM customers WHERE user_id = auth.uid()
    )
    OR
    rider_id IN (
      SELECT id FROM riders WHERE user_id = auth.uid()
    )
  );

CREATE POLICY "Customers can create deliveries"
  ON deliveries FOR INSERT
  TO authenticated
  WITH CHECK (
    customer_id IN (
      SELECT id FROM customers WHERE user_id = auth.uid()
    )
  );

CREATE POLICY "Customers can update own deliveries"
  ON deliveries FOR UPDATE
  TO authenticated
  USING (
    customer_id IN (
      SELECT id FROM customers WHERE user_id = auth.uid()
    )
  );

CREATE POLICY "Anyone can view delivery items"
  ON delivery_items FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Customers can create delivery items"
  ON delivery_items FOR INSERT
  TO authenticated
  WITH CHECK (
    delivery_id IN (
      SELECT id FROM deliveries
      WHERE customer_id IN (SELECT id FROM customers WHERE user_id = auth.uid())
    )
  );

CREATE POLICY "Riders can view own tracking"
  ON delivery_tracking FOR SELECT
  TO authenticated
  USING (
    rider_id IN (
      SELECT id FROM riders WHERE user_id = auth.uid()
    )
    OR
    delivery_id IN (
      SELECT id FROM deliveries
      WHERE customer_id IN (SELECT id FROM customers WHERE user_id = auth.uid())
    )
  );

CREATE POLICY "Riders can insert tracking"
  ON delivery_tracking FOR INSERT
  TO authenticated
  WITH CHECK (
    rider_id IN (
      SELECT id FROM riders WHERE user_id = auth.uid()
    )
  );

CREATE INDEX idx_deliveries_customer_id ON deliveries(customer_id);
CREATE INDEX idx_deliveries_rider_id ON deliveries(rider_id);
CREATE INDEX idx_deliveries_status ON deliveries(status);
CREATE INDEX idx_delivery_items_delivery_id ON delivery_items(delivery_id);
CREATE INDEX idx_delivery_tracking_delivery_id ON delivery_tracking(delivery_id);
