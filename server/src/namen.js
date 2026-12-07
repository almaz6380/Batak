// Namen-Filter: Spielernamen sehen auch Fremde. Beleidigungen in den 12 App-Sprachen werden abgelehnt.
// Kurze Wörter zählen nur als ganzes Wort, lange auch als Teil eines Namens.
const WOERTER = [
  // de
  "arsch", "arschloch", "fotze", "hure", "hurensohn", "wichser", "fick", "ficken", "schlampe", "nutte", "missgeburt", "spast", "spasti",
  "schwuchtel", "neger", "nazi", "hitler", "kanake", "opfer", "behindert", "penner", "pisser", "votze", "titten", "schwanz",
  // tr
  "amk", "aq", "amcik", "amına", "amina", "orospu", "orosbu", "pic", "piç", "sik", "sikik", "sikerim", "siktir", "yarrak", "yarak", "göt", "got",
  "gotveren", "götveren", "ibne", "kahpe", "pezevenk", "gavat", "kaltak", "gerizekali", "gerizekalı", "serefsiz", "şerefsiz", "pust", "puşt",
  "ananı", "anani", "ananisikim",
  // en
  "fuck", "fucker", "fucking", "shit", "bitch", "cunt", "dick", "cock", "pussy", "whore", "slut", "nigger", "nigga", "faggot", "fag", "retard",
  "asshole", "bastard", "wanker", "twat", "porn", "rape", "rapist", "sex", "penis", "vagina", "kkk",
  // ar
  "كس", "زب", "شرموط", "شرموطة", "منيوك", "قحبة", "متناك", "خول", "عرص", "كلب", "حمار", "نيك",
  // fa
  "کس", "کیر", "جنده", "کونی", "حرومزاده", "کصکش", "گاییدم", "لاشی",
  // ku
  "qehpe", "quz", "kîr", "gû",
  // fr
  "merde", "pute", "salope", "connard", "connasse", "encule", "enculé", "batard", "bâtard", "nique", "niquer", "pd", "bite", "couille",
  // es
  "puta", "puto", "mierda", "cabron", "cabrón", "pendejo", "maricon", "maricón", "coño", "joder", "polla", "gilipollas", "zorra",
  // it
  "cazzo", "stronzo", "stronza", "vaffanculo", "puttana", "troia", "frocio", "minchia", "coglione", "merda", "figa",
  // nl
  "kut", "lul", "klootzak", "hoer", "tering", "kanker", "mongool", "flikker", "godverdomme", "eikel", "neuk",
  // pl
  "kurwa", "chuj", "huj", "pierdole", "pierdolę", "jebac", "jebać", "pizda", "skurwysyn", "cipa", "dziwka", "pedał", "spierdalaj",
  // ru
  "хуй", "хуи", "пизда", "блять", "бля", "ебать", "ебан", "сука", "мудак", "гандон", "пидор", "пидорас", "шлюха", "залупа", "нахуй",
];
const LEET = { "0": "o", "1": "i", "3": "e", "4": "a", "5": "s", "7": "t", "@": "a", "$": "s", "!": "i" };
const norm = s => String(s).toLowerCase().normalize("NFC").replace(/[013457@$!]/g, c => LEET[c]);
const ohneAkzente = s => s.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/ı/g, "i");
const KURZ = new Set(), LANG = [];
for (const w of WOERTER) for (const v of new Set([norm(w), ohneAkzente(norm(w))])) (v.length < 5 ? KURZ.add(v) : LANG.push(v));

// Gibt den bereinigten Namen zurück oder null, wenn er nicht erlaubt ist
export function pruefeName(roh) {
  const name = String(roh || "").replace(/[\u0000-\u001f\u007f-\u009f​-‏‪-‮⁦-⁩<>]/g, "").replace(/\s+/g, " ").trim().slice(0, 14);
  if (name.length < 2) return null;
  for (const v of new Set([norm(name), ohneAkzente(norm(name))])) {
    const woerter = v.split(/[^\p{L}\p{N}]+/u).filter(Boolean);
    const zusammen = woerter.join("");
    if (woerter.some(w => KURZ.has(w)) || KURZ.has(zusammen) || LANG.some(w => zusammen.includes(w))) return null;
    // Buchstaben-Wiederholungen („fuuuck“) zusammenziehen
    const kurz = zusammen.replace(/(.)\1+/g, "$1");
    if (LANG.some(w => kurz.includes(w.replace(/(.)\1+/g, "$1")))) return null;
  }
  return name;
}
