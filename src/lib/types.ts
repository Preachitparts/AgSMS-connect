
import { Timestamp } from "firebase/firestore";

export interface HubtelSettings {
  id?: string;
  clientId: string;
  clientSecret: string;
  senderId: string;
  createdAt?: Timestamp;
  // Letterhead settings
  churchLogoUrl?: string;
  churchName?: string;
  churchLocation?: string;
  churchEmail?: string;
  churchPhone?: string;
}

export interface Report {
  id?: string; // Firestore will generate this
  date: Timestamp;
  type: 'Single' | 'Bulk' | 'Manual';
  recipientsCount: number;
  message: string;
  status: 'Sent' | 'Failed';
  createdAt: Timestamp;
}

export interface Member {
  id?: string; // Firestore will generate this
  firstName: string;
  lastName: string;
  phone: string;
  dob: Timestamp;
  gender: 'Male' | 'Female';
  location: string;
  createdAt: Timestamp;
}

export interface Group {
  id?: string; // Firestore will generate this
  name: string;
  color: string;
  memberIds: string[];
  createdAt: Timestamp;
}

export interface AttendanceSession {
  id?: string;
  date: Timestamp;
  name: string;
  presentMemberIds: string[];
  createdAt: Timestamp;
}

export interface Letter {
  id?: string;
  name: string;
  content: string;
  createdAt: Timestamp;
}

export interface AppUser {
    uid: string;
    email: string;
    role: 'Admin' | 'Editor' | 'Viewer';
    disabled: boolean;
    createdAt: string;
}
