export interface Profile {
  id: string
  email: string
  name: string
  role: 'guru' | 'admin'
  created_at: string
  updated_at: string
}

export interface Room {
  id: string
  name: string
  image: string | null
  location: string | null
  capacity: number | null
  facilities: string[] | null
  status: 'active' | 'inactive' | 'maintenance'
  notes: string | null
  operating_hours: {
    start: string
    end: string
  }
  created_at: string
  updated_at: string
}

export interface Reservation {
  id: string
  user_id: string
  room_id: string
  date: string
  start_time: string
  end_time: string
  class: string | null
  subject: string | null
  purpose: string | null
  status: 'pending' | 'approved' | 'rejected' | 'cancelled' | 'completed'
  rejection_reason: string | null
  created_at: string
  updated_at: string
  // Joined fields
  profiles?: Profile
  rooms?: Room
}

export interface Notification {
  id: string
  user_id: string
  message: string
  read: boolean
  created_at: string
}

export interface BlockedDate {
  id: string
  scope: 'room' | 'school'
  room_id: string | null
  date: string
  reason: string | null
  created_by: string | null
  created_at: string
}
