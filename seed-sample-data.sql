-- Sample data for development and testing
-- Insert sample organization
INSERT INTO organizations (id, name, address, contact_email, contact_phone) VALUES 
('550e8400-e29b-41d4-a716-446655440000', 'QuickDelivery Co.', '123 Warehouse St, Business District', 'admin@quickdelivery.com', '+1-555-0123');

-- Insert sample users
INSERT INTO users (id, organization_id, email, name, role) VALUES 
('550e8400-e29b-41d4-a716-446655440001', '550e8400-e29b-41d4-a716-446655440000', 'admin@quickdelivery.com', 'John Admin', 'admin'),
('550e8400-e29b-41d4-a716-446655440002', '550e8400-e29b-41d4-a716-446655440000', 'manager@quickdelivery.com', 'Sarah Manager', 'manager'),
('550e8400-e29b-41d4-a716-446655440003', '550e8400-e29b-41d4-a716-446655440000', 'driver@quickdelivery.com', 'Mike Driver', 'operator');

-- Insert sample vehicles
INSERT INTO vehicles (id, organization_id, name, type, max_weight, max_volume, cost_per_km, is_active) VALUES 
('550e8400-e29b-41d4-a716-446655440010', '550e8400-e29b-41d4-a716-446655440000', 'Van Alpha', 'van', 1000.00, 10.00, 0.50, true),
('550e8400-e29b-41d4-a716-446655440011', '550e8400-e29b-41d4-a716-446655440000', 'Truck Beta', 'truck', 3000.00, 25.00, 0.80, true),
('550e8400-e29b-41d4-a716-446655440012', '550e8400-e29b-41d4-a716-446655440000', 'Bike Charlie', 'bike', 20.00, 0.50, 0.10, true);

-- Insert sample customers
INSERT INTO customers (id, organization_id, name, email, phone, address, latitude, longitude) VALUES 
('550e8400-e29b-41d4-a716-446655440020', '550e8400-e29b-41d4-a716-446655440000', 'Tech Solutions Inc.', 'orders@techsolutions.com', '+1-555-0201', '456 Business Ave, Downtown', 40.7128, -74.0060),
('550e8400-e29b-41d4-a716-446655440021', '550e8400-e29b-41d4-a716-446655440000', 'Retail Plus', 'logistics@retailplus.com', '+1-555-0202', '789 Commerce St, Midtown', 40.7589, -73.9851),
('550e8400-e29b-41d4-a716-446655440022', '550e8400-e29b-41d4-a716-446655440000', 'Global Imports', null, null, '321 Trade Blvd, Industrial Zone', 40.6892, -74.0445),
('550e8400-e29b-41d4-a716-446655440023', '550e8400-e29b-41d4-a716-446655440000', 'Local Cafe', 'orders@localcafe.com', '+1-555-0203', '654 Main St, Uptown', 40.7831, -73.9712),
('550e8400-e29b-41d4-a716-446655440024', '550e8400-e29b-41d4-a716-446655440000', 'Office Supplies Co.', 'delivery@officesupplies.com', '+1-555-0204', '987 Corporate Dr, Business Park', 40.7282, -74.0776);

-- Insert sample orders
INSERT INTO orders (id, organization_id, customer_id, order_number, weight, volume, value, priority, status, delivery_date, time_window_start, time_window_end, special_instructions) VALUES 
('550e8400-e29b-41d4-a716-446655440030', '550e8400-e29b-41d4-a716-446655440000', '550e8400-e29b-41d4-a716-446655440020', 'ORD-2024-001', 25.00, 0.50, 500.00, 'high', 'pending', '2024-12-28', '09:00', '12:00', 'Fragile items - handle with care'),
('550e8400-e29b-41d4-a716-446655440031', '550e8400-e29b-41d4-a716-446655440000', '550e8400-e29b-41d4-a716-446655440021', 'ORD-2024-002', 15.00, 0.30, 300.00, 'medium', 'pending', '2024-12-28', '13:00', '17:00', null),
('550e8400-e29b-41d4-a716-446655440032', '550e8400-e29b-41d4-a716-446655440000', '550e8400-e29b-41d4-a716-446655440022', 'ORD-2024-003', 40.00, 1.20, 800.00, 'urgent', 'pending', '2024-12-28', null, null, 'Requires signature on delivery'),
('550e8400-e29b-41d4-a716-446655440033', '550e8400-e29b-41d4-a716-446655440000', '550e8400-e29b-41d4-a716-446655440020', 'ORD-2024-004', 8.00, 0.20, 150.00, 'low', 'pending', '2024-12-29', '10:00', '16:00', null),
('550e8400-e29b-41d4-a716-446655440034', '550e8400-e29b-41d4-a716-446655440000', '550e8400-e29b-41d4-a716-446655440021', 'ORD-2024-005', 30.00, 0.80, 600.00, 'high', 'pending', '2024-12-28', '08:00', '11:00', 'Loading dock access required'),
('550e8400-e29b-41d4-a716-446655440035', '550e8400-e29b-41d4-a716-446655440000', '550e8400-e29b-41d4-a716-446655440023', 'ORD-2024-006', 5.00, 0.10, 75.00, 'medium', 'pending', '2024-12-28', '14:00', '18:00', 'Ring doorbell twice'),
('550e8400-e29b-41d4-a716-446655440036', '550e8400-e29b-41d4-a716-446655440000', '550e8400-e29b-41d4-a716-446655440024', 'ORD-2024-007', 50.00, 2.00, 1000.00, 'urgent', 'pending', '2024-12-28', '07:00', '09:00', 'Heavy items - use loading equipment'),
('550e8400-e29b-41d4-a716-446655440037', '550e8400-e29b-41d4-a716-446655440000', '550e8400-e29b-41d4-a716-446655440022', 'ORD-2024-008', 12.00, 0.25, 200.00, 'low', 'pending', '2024-12-29', '11:00', '15:00', null);
