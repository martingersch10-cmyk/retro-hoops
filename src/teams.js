// Original fictional teams using familiar basketball-market cities.
// Each roster contains eight players: five starters and three reserves (roster[5] through roster[7]). The league has 20 teams, 10 per conference.
export const TEAMS = [
  { city: 'Atlanta', name: 'Flight', short: 'ATL', primary: '#d87955', secondary: '#26384e', roster: ['Kendrick Miles','Tariq Bell','Damon Brooks','Jalen Price','Micah Stone','Andre Wells'] },
  { city: 'Boston', name: 'Bees', short: 'BOS', primary: '#f4c84b', secondary: '#183b35', roster: ['Eddie Banks','Miles Carter','Theo Brooks','Jamal Price','Nico Reed','Calvin Stone'] },
  { city: 'Los Angeles', name: 'Stars', short: 'LA', primary: '#f1d45b', secondary: '#553b82', roster: ['Kai Rivers','Dante Cole','Jordan Hayes','Andre King','Leo Grant','Mason West'] },
  { city: 'Brooklyn', name: 'Knights', short: 'BKN', primary: '#5b6f91', secondary: '#182334', roster: ['Malik Ford','Evan Cross','Jace Miller','Noah Banks','Trey Ellis','Cameron Lane'] },
  { city: 'Charlotte', name: 'Swarm', short: 'CHA', primary: '#39b7a5', secondary: '#26345b', roster: ['Jaylen Moore','Isaiah Brooks','Darius Hill','Micah Reed','Tyson Bell','Andre Fox'] },
  { city: 'Chicago', name: 'Blaze', short: 'CHI', primary: '#e65c50', secondary: '#24384e', roster: ['Marcus Hill','Drew Ellis','Trey Morgan','Isaiah Bell','Noah James','Cory Lane'] },
  { city: 'Cleveland', name: 'Rocks', short: 'CLE', primary: '#b94c55', secondary: '#24324a', roster: ['Devin Carter','Luca Hayes','Miles Grant','Jordan Reed','Eli Brooks','Kai Turner'] },
  { city: 'Dallas', name: 'Outlaws', short: 'DAL', primary: '#7fb8db', secondary: '#26384b', roster: ['Tyler Reed','Milo King','Jalen Ross','Evan Price','Darius Lane','Cole Hayes'] },
  { city: 'Denver', name: 'Peaks', short: 'DEN', primary: '#f0a34a', secondary: '#263c55', roster: ['Carter Wells','Nate Brooks','Jace Turner','Mason Cole','Riley Grant','Theo Price'] },
  { city: 'Detroit', name: 'Motors', short: 'DET', primary: '#d75b55', secondary: '#253a5a', roster: ['Andre Miles','Jordan West','Kai Bennett','Trey Parker','Noah Cole','Eli Morgan'] },
  { city: 'Golden State', name: 'Gold', short: 'GS', primary: '#f1c84b', secondary: '#28548a', roster: ['Sam Parker','Kenny Wright','Malik Green','Chris Bell','Aiden Brooks','Reggie Young'] },
  { city: 'Houston', name: 'Comets', short: 'HOU', primary: '#e66b62', secondary: '#24354a', roster: ['Zion Carter','Dante Brooks','Amir Davis','Jalen Scott','Myles King','Rory Evans'] },
  { city: 'Indiana', name: 'Racers', short: 'IND', primary: '#e6b94f', secondary: '#24436a', roster: ['Caleb Turner','Micah James','Devin Price','Tyson Reed','Eli Walker','Nico Hayes'] },
  { city: 'Los Angeles', name: 'Waves', short: 'LAW', primary: '#48b9c7', secondary: '#173c59', roster: ['Zay Mitchell','Luca Moore','Ari Scott','Devon Cruz','Jaylen Fox','Owen Blake'] },
  { city: 'Memphis', name: 'Sound', short: 'MEM', primary: '#69a4d4', secondary: '#26334c', roster: ['Cam Brooks','Jace Howard','Milo Davis','Trey Lewis','Kai Morgan','Drew Parker'] },
  { city: 'Miami', name: 'Vice', short: 'MIA', primary: '#f28b68', secondary: '#17616a', roster: ['Zane Mitchell','Lucas Moore','Arlo Scott','Devon Cruz','Jaylen Fox','Owen Blake'] },
  { city: 'Milwaukee', name: 'Hammers', short: 'MIL', primary: '#78a98b', secondary: '#243d35', roster: ['Grant Ellis','Marcus Reed','Tyler James','Nate Hill','Cory West','Ben Carter'] },
  { city: 'Minnesota', name: 'Frost', short: 'MIN', primary: '#9bc8df', secondary: '#283d5b', roster: ['Aiden Frost','Noah Wells','Evan Brooks','Mason Hill','Riley James','Cole Turner'] },
  { city: 'New Orleans', name: 'Voodoo', short: 'NO', primary: '#a58acb', secondary: '#343052', roster: ['Jalen King','Andre Scott','Darius Moore','Micah Price','Theo Lane','Calvin Reed'] },
  { city: 'New York', name: 'Empire', short: 'NY', primary: '#67a8dc', secondary: '#26344e', roster: ['Jace Walker','Rico Davis','Eli Turner','Cam Young','Ben Foster','Ty Brooks'] },
  { city: 'Oklahoma City', name: 'Storm', short: 'OKC', primary: '#e97850', secondary: '#24466a', roster: ['Logan Hayes','Myles Carter','Drew King','Isaiah West','Nico Brooks','Jordan Price'] },
  { city: 'Orlando', name: 'Kingdom', short: 'ORL', primary: '#5e9ed5', secondary: '#263a64', roster: ['Cameron Reed','Trey Hayes','Amir Cole','Evan James','Kai Brooks','Dante Hill'] },
  { city: 'Philadelphia', name: 'Foundry', short: 'PHI', primary: '#72a9cf', secondary: '#b64d50', roster: ['Amir Lewis','Zion Clark','Nate Cooper','Toby Hill','KJ Martin','Rory Evans'] },
  { city: 'Phoenix', name: 'Firebirds', short: 'PHX', primary: '#e9794d', secondary: '#39305d', roster: ['Mason Wright','Darius King','Jalen Brooks','Tyler Fox','Noah Grant','Eli Carter'] },
  { city: 'Portland', name: 'Pines', short: 'POR', primary: '#6fa987', secondary: '#263b35', roster: ['Riley Morgan','Cole Davis','Marcus West','Jaylen Reed','Theo Scott','Milo Hayes'] },
  { city: 'Sacramento', name: 'Royals', short: 'SAC', primary: '#9a83c5', secondary: '#30304d', roster: ['Devin Brooks','Kai Price','Andre Turner','Nate Ellis','Jordan Lane','Cam Parker'] },
  { city: 'San Antonio', name: 'Mission', short: 'SA', primary: '#a8aeb4', secondary: '#34404c', roster: ['Isaiah Carter','Myles Reed','Drew Walker','Ben Hayes','Cory James','Zay Brooks'] },
  { city: 'Toronto', name: 'Towers', short: 'TOR', primary: '#d75a60', secondary: '#28364e', roster: ['Luca Bennett','Trey Morgan','Evan Price','Jace Cole','Malik Turner','Rico Hayes'] },
  { city: 'Utah', name: 'Summit', short: 'UTA', primary: '#8e9eaa', secondary: '#3c4c62', roster: ['Carter James','Noah Scott','Mason Reed','Tyson Wells','Dante Price','Aiden Lane'] },
  { city: 'Washington', name: 'Monuments', short: 'WAS', primary: '#d66c68', secondary: '#293d5a', roster: ['Jordan Carter','Amir Brooks','Kai Davis','Milo West','Eli Price','Marcus Lane'] }
];



// Retro Hoops league: 20 franchises, split evenly into two conferences.
const leagueOrder = ['BOS','LA','ATL','BKN','CHA','CHI','CLE','DET','MIA','NY','PHI','DAL','DEN','GS','HOU','MEM','MIN','PHX','POR','SA'];
const easternCodes = new Set(['BOS','ATL','BKN','CHA','CHI','CLE','DET','MIA','NY','PHI']);
const westernCodes = new Set(['LA','DAL','DEN','GS','HOU','MEM','MIN','PHX','POR','SA']);
const selectedTeams = new Map(TEAMS.filter(team => leagueOrder.includes(team.short)).map(team => [team.short, team]));
TEAMS.splice(0, TEAMS.length, ...leagueOrder.map(code => selectedTeams.get(code)).filter(Boolean));
TEAMS.forEach(team => { team.conference = easternCodes.has(team.short) ? 'Eastern' : 'Western'; });
export const EASTERN_CONFERENCE = TEAMS.filter(team => team.conference === 'Eastern');
export const WESTERN_CONFERENCE = TEAMS.filter(team => team.conference === 'Western');

// Fill every team to an eight-player roster with fictional reserve prospects.
const reserveFirst = ['Avery','Jordan','Cameron','Rylan','Quincy','DeAndre','Tatum','Kobe','Marley','Jules','Rene','Shawn','Dylan','Terrence','Corey','Jaden','Reese','Kendall','Skyler','Payton','Lennox','Dorian','Ari','Terry','Rory','Micah','Zaire','Ellis','Noel','Emery','Blaine','Sage','Tristan','Kieran','Milan','Remy','Drew','Jalen','Tyson','Cruz','Nico','Malik','Elliot','Aiden','Marquis','Sterling','Tobias','Cade','Luka','Kellan','Zion','Amari','Bryce','Devin','Marcus','Caleb','Jace','Myles','Andre','Theo'];
const reserveLast = ['Bennett','Foster','Holloway','Maddox','Porter','Sullivan','Warren','Caldwell','Donovan','Fletcher','Griffin','Hendrix','Irving','Jefferson','Keller','Lawson','Mercer','Nash','Owens','Prescott','Ramsey','Sawyer','Turner','Vaughn','Walker','Young','Zimmer','Banks','Coleman','Dawson','Everett','Franklin','Gibson','Hayes','Ingram','Jackson','Knight','Lewis','Mitchell','Nolan','Parker','Reed','Stewart','Taylor','Underwood','West','Xavier','York','Brooks','Carter','Davis','Edwards','Ford','Green','Hill','James','King','Lane','Moore','Price'];
TEAMS.forEach((team, teamIndex) => {
  while (team.roster.length < 8) {
    const slot = team.roster.length - 6;
    const seed = teamIndex * 2 + slot;
    team.roster.push(reserveFirst[seed % reserveFirst.length] + ' ' + reserveLast[(seed * 7 + teamIndex) % reserveLast.length]);
  }
});

export function getLineup(team) {
  return { starters: team.roster.slice(0, 5), sixthMan: team.roster[5] };
}
