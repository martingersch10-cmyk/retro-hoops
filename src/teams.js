// Fictional teams use familiar NBA city markets without copying NBA team identities.
export const TEAMS = [
  { city: 'Boston', name: 'Bees', short: 'BOS', primary: '#f4c84b', secondary: '#183b35', roster: ['Eddie Banks','Miles Carter','Theo Brooks','Jamal Price','Nico Reed','Calvin Stone'] },
  { city: 'Los Angeles', name: 'Stars', short: 'LA', primary: '#f1d45b', secondary: '#553b82', roster: ['Kai Rivers','Dante Cole','Jordan Hayes','Andre King','Leo Grant','Mason West'] },
  { city: 'Chicago', name: 'Forge', short: 'CHI', primary: '#e65c50', secondary: '#24384e', roster: ['Marcus Hill','Drew Ellis','Trey Morgan','Isaiah Bell','Noah James','Cory Lane'] },
  { city: 'New York', name: 'Empire', short: 'NY', primary: '#67a8dc', secondary: '#26344e', roster: ['Jace Walker','Rico Davis','Eli Turner','Cam Young','Ben Foster','Ty Brooks'] },
  { city: 'Miami', name: 'Waves', short: 'MIA', primary: '#f28b68', secondary: '#17616a', roster: ['Zay Mitchell','Luca Moore','Ari Scott','Devon Cruz','Jaylen Fox','Owen Blake'] },
  { city: 'Golden State', name: 'Comets', short: 'GSC', primary: '#f1c84b', secondary: '#28548a', roster: ['Sam Parker','Kenny Wright','Malik Green','Chris Bell','Aiden Brooks','Reggie Young'] },
  { city: 'Dallas', name: 'Outlaws', short: 'DAL', primary: '#7fb8db', secondary: '#26384b', roster: ['Tyler Reed','Milo King','Jalen Ross','Evan Price','Darius Lane','Cole Hayes'] },
  { city: 'Philadelphia', name: 'Liberty', short: 'PHI', primary: '#72a9cf', secondary: '#b64d50', roster: ['Amir Lewis','Zion Clark','Nate Cooper','Toby Hill','KJ Martin','Rory Evans'] }
];
// roster[5] is the sixth man: first substitute available from the bench.
export function getLineup(team) {
  return { starters: team.roster.slice(0, 5), sixthMan: team.roster[5] };
}
