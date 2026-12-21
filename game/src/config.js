// Aurora Mail Run — mission table and tuning constants.
export const VIEW = { w: 1280, h: 720, horizon: 318 };
export const MISSIONS = [
  { id: 0, name: 'Dawn Archipelago', brief: 'Island post at first light. Thread the beacons, drop two crates, splash down on the lagoon strip.',
    length: 5200, rings: 6, barges: 2, fuel: 100, wind: 0.25, sky: ['#7ec8e3', '#f7d9a8', '#fff3d6'], sea: '#1d7f8c', land: '#3e8e5a', sand: '#ecd9a0', sun: '#fff2b0', dark: false },
  { id: 1, name: 'Aurora Night Mail', brief: 'Northern lights over black water. Lit rings, stronger gusts, one crate for the lighthouse barge.',
    length: 6400, rings: 8, barges: 3, fuel: 92, wind: 0.65, sky: ['#07142e', '#123a5e', '#1d6a6a'], sea: '#0b3550', land: '#1d4d3a', sand: '#9db8a4', sun: '#e8f4ff', dark: true },
  { id: 2, name: 'Storm Courier', brief: 'Grey squalls and thermals. Ride the lift, mind the hull, land slow between the buoys.',
    length: 5800, rings: 7, barges: 2, fuel: 84, wind: 1.0, sky: ['#5a6b7a', '#93a5ad', '#c8cfc9'], sea: '#2e5f6b', land: '#41684c', sand: '#cbbd96', sun: '#f2f2e4', dark: false },
];
export const TUNING = {
  minSpeed: 38, maxSpeed: 118, stallSpeed: 46, cruiseThrottle: 0.62,
  bankRate: 2.4, pitchRate: 1.9, turnGain: 26, climbGain: 15,
  ringRadius: 46, ringScore: 300, centreBonus: 200, crateScore: 450,
  fuelBurn: 0.55, gustEvery: 7,
};
export function missionById(id) { return MISSIONS[Math.max(0, Math.min(MISSIONS.length - 1, id))]; }
