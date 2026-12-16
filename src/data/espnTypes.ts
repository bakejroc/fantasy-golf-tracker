export interface EspnScoreboardResponse {
  day?: {
    date?: string;
  };
  leagues?: EspnLeague[];
  events?: EspnEvent[];
}

export interface EspnLeague {
  season?: {
    year?: number;
  };
  calendar?: EspnCalendarEvent[];
}

export interface EspnCalendarEvent {
  id?: string;
  label?: string;
  startDate?: string;
  endDate?: string;
}

interface EspnStatus {
  type?: { state?: string; completed?: boolean };
  period?: number;
}

export interface EspnEvent {
  status?: EspnStatus;
  id?: string;
  name?: string;
  shortName?: string;
  date?: string;
  endDate?: string;
  competitions?: EspnCompetition[];
}

export interface EspnCompetition {
  status?: EspnStatus;
  id?: string;
  date?: string;
  endDate?: string;
  competitors?: EspnCompetitor[];
}

export interface EspnCompetitor {
  id?: string;
  order?: number;
  score?: string;
  teeTime?: string;
  teeTimeDisplay?: string;
  startTee?: number;
  startHole?: number;
  groupId?: string;
  group?: {
    id?: string;
  };
  athlete?: {
    id?: string;
    fullName?: string;
    displayName?: string;
    shortName?: string;
    flag?: {
      alt?: string;
    };
  };
  linescores?: EspnRoundScore[];
}

export interface EspnRoundScore {
  value?: number;
  displayValue?: string;
  period?: number;
  linescores?: EspnHoleScore[];
}

export interface EspnHoleScore {
  value?: number;
  displayValue?: string;
  period?: number;
  scoreType?: {
    displayValue?: string;
  };
}
