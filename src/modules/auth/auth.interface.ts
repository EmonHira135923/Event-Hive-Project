export type userRole = "attendee" | "organizer";
export interface IUser {
  id: number;
  name: string;
  email: string;
  password: string;
  role?: userRole;
  created_at?: Date;
  updated_at?: Date;
}
