export interface IEvent {
  id: number;
  organizer_id: number;
  title: string;
  description: string;
  category: string;
  date: Date;
  location: string;
  total_seats: number;
  available_seats: number;
  price: string;
  created_at: Date;
  updated_at: Date;
}
