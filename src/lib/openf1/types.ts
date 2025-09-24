export type OpenF1Driver = {
  driver_number: number;
  broadcast_name?: string;
  full_name?: string;
  name_acronym?: string;
  team_name?: string;
  country_code?: string;
};

export type OpenF1Session = {
  session_key: number;
  meeting_key?: number;
  country_name?: string;
  location?: string;
  circuit_short_name?: string;
  year?: number;
  meeting_name?: string;
  session_name?: string; // FP1/Qualifying/Race
  date_start?: string;
  date_end?: string;
};


