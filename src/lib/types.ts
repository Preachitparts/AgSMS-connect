export interface HubtelSettings {
  clientId: string;
  clientSecret: string;
  senderId: string;
}

export interface Report {
  id: string;
  date: string;
  type: 'Single' | 'Bulk' | 'Manual';
  recipientsCount: number;
  message: string;
  status: 'Sent' | 'Failed';
}

export interface Member {
  id: string;
  name: string;
  phone: string;
}

export interface Group {
  id: string;
  name: string;
  memberIds: string[];
}
