export type BookingStatus = "confirmed" | "cancelled" | "completed" | "no_show";

export interface Property {
  id: string;
  name: string;
  project_name: string | null;
  address: string | null;
  property_code: string | null;
  visit_duration_minutes: number;
  buffer_minutes: number;
  active: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface AvailabilityRule {
  id?: string;
  property_id: string;
  day_of_week: number;
  start_time: string;
  end_time: string;
  active: boolean;
}

export interface Blackout {
  id?: string;
  property_id: string | null;
  starts_at: string;
  ends_at: string;
  reason?: string | null;
}

export interface Booking {
  id: string;
  public_code: string;
  property_id: string;
  broker_name: string;
  broker_email: string;
  broker_phone: string;
  brokerage_name: string | null;
  attendee_count: number;
  notes: string | null;
  starts_at: string;
  ends_at: string;
  occupied_until: string;
  status: BookingStatus;
  created_at: string;
  updated_at: string;
  properties?: Pick<Property, "name" | "project_name" | "address" | "property_code"> | null;
}
