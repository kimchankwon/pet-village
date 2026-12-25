export interface Resident {
  id: string;
  name: string;
  face: string;
  birthday: [month: number, day: number];
  loves: readonly string[];
  keepsake: string;
}

const resident = (id: string, name: string, birthday: [number, number], loves: string[], keepsake: string): Resident => ({
  id,
  name,
  face: id === 'bongbongee' ? 'bong-idle' : id === 'cinnamoroll' ? 'cinna-idle' : `mt-${id}-idle`,
  birthday,
  loves,
  keepsake,
});

export const RESIDENTS: readonly Resident[] = [
  resident('choitcherry', 'CHOITCHERRY', [8, 8], ['ramen', 'gem-pink', 'muffin'], 'trophy'),
  resident('jjongtoram', 'JJONGTORAM', [10, 4], ['acorn', 'ticket', 'pudding'], 'tent'),
  resident('shuasumi', 'SHUASUMI', [12, 30], ['teacup', 'ribbon', 'macaron'], 'teaset'),
  resident('ocl', 'O.C.L', [6, 10], ['oldkey', 'oceanfish-uncommon', 'dumplings'], 'photowall'),
  resident('tamtam', 'TAMTAM', [6, 15], ['ramen', 'gem-gold', 'bell'], 'discoball'),
  resident('foxdungee', 'FOXDUNGEE', [7, 17], ['compass', 'feather', 'cocoa'], 'bookshelf'),
  resident('ppyopuli', 'PPYOPULI', [11, 22], ['onigiri', 'musicbox', 'marble'], 'piano'),
  resident('doa', 'DOA', [2, 18], ['cookie', 'toast', 'watermelon'], 'kitchen'),
  resident('kimja', 'KIMJA', [4, 6], ['cake', 'gem-gold', 'button'], 'dresser'),
  resident('thepalee', 'THEpalee', [11, 7], ['teacup', 'shell', 'pinecone'], 'fishtank'),
  resident('bboogyuli', 'BBOOGYULI', [1, 16], ['tangerine', 'gem-clear', 'conch'], 'jukebox'),
  resident('nonver', 'NONVER', [2, 18], ['cocoa', 'bottle', 'marble'], 'guitar'),
  resident('chandalee', 'CHANDALEE', [2, 11], ['ticket', 'oceanfish-rare', 'popsicle'], 'discoball'),
  resident('bongbongee', 'Bongbongee', [5, 26], ['gem-clear', 'gem-blue', 'candy'], 'lightstick'),
  resident('cinnamoroll', 'Cinnamoroll', [3, 6], ['cocoa', 'pudding', 'feather'], 'sofa'),
];

export const residentById = (id: string) => RESIDENTS.find((one) => one.id === id);

export const birthdaysOn = (at = new Date()) =>
  RESIDENTS.filter(({ birthday: [month, day] }) => month === at.getMonth() + 1 && day === at.getDate());
