import { Timestamp } from "firebase/firestore";

export interface HubtelSettings {
  clientId: string;
  clientSecret: string;
  senderId: string;
}

export interface Report {
  id?: string; // Firestore will generate this
  date: Timestamp;
  type: 'Single' | 'Bulk' | 'Manual';
  recipientsCount: number;
  message: string;
  status: 'Sent' | 'Failed';
}

export interface Member {
  id?: string; // Firestore will generate this
  firstName: string;
  lastName: string;
  phone: string;
  dob: Timestamp;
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
