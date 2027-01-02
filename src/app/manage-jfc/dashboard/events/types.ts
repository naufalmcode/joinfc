export interface EventReg {
  id: string;
  name: string;
  phone: string;
  invitedBy: string | null;
  position: string;
  status: string;
  createdAt: string;
  paymentStatus: string;
  paidAt: string | null;
  positionPrefs: string;
  assignedPosition: string | null;
  teamNumber: number | null;
  groupNumber: number | null;
}

export interface EventItem {
  id: string;
  title: string;
  description: string | null;
  location: string;
  locationUrl: string | null;
  eventDate: string;
  endDate: string | null;
  bankAccount: string;
  fee: number | null;
  goalkeeperFee: number | null;
  opponent: string | null;
  eventType: string | null;
  surface: string | null;
  strategy: string | null;
  result: string | null;
  maxPlayers: number;
  maxGoalkeepers: number;
  status: string;
  gameType: string | null;
  teamInfo: string | null;
  matchMode: boolean;
  teamCount: number;
  matchPositions: string;
  choiceMode: string;
  teamOrder: string;
  registrations: EventReg[];
}
