export type F1SessionSlot = {
  label: string;
  emoji: string;
  date: string;
  time?: string;
};

export type F1Race = {
  season: string;
  round: string;
  raceName: string;
  date: string;
  time?: string;
  circuitId: string;
  circuitName: string;
  locality: string;
  country: string;
  url?: string;
  FirstPractice?: { date: string; time?: string };
  SecondPractice?: { date: string; time?: string };
  ThirdPractice?: { date: string; time?: string };
  Qualifying?: { date: string; time?: string };
  Sprint?: { date: string; time?: string };
  SprintQualifying?: { date: string; time?: string };
};

export type F1DriverRef = {
  driverId: string;
  code?: string;
  givenName: string;
  familyName: string;
  nationality?: string;
  permanentNumber?: string;
};

export type F1ConstructorRef = {
  constructorId: string;
  name: string;
  nationality?: string;
};

export type F1DriverStanding = {
  position: string;
  points: string;
  wins: string;
  driver: F1DriverRef;
  constructors: F1ConstructorRef[];
};

export type F1ConstructorStanding = {
  position: string;
  points: string;
  wins: string;
  constructor: F1ConstructorRef;
};

export type F1QualifyingResult = {
  position: string;
  driver: F1DriverRef;
  constructor: F1ConstructorRef;
  Q1?: string;
  Q2?: string;
  Q3?: string;
};

export type F1RaceResult = {
  position: string;
  positionText: string;
  points: string;
  driver: F1DriverRef;
  constructor: F1ConstructorRef;
  status: string;
  grid: string;
  Time?: { time?: string; millis?: string };
  FastestLap?: { rank: string; lap: string; Time?: { time: string } };
};

export type F1StandingsMeta = {
  season: string;
  round?: string;
};

export type CurrentGpInfo = {
  race: F1Race;
  mode: 'live' | 'upcoming';
};
