// A first guess of somebody's province for the 2027 map, from where their connection seems to be. Vercel works that out from the
// network address and passes only a place name along; the address itself is not kept. Mobile internet often looks like it comes from
// another city, so on the map they can change the guess or take it off. No clear place = no guess.

type Headers = Record<string, string | string[] | undefined>;

// every city, and the towns with a lot of people. A name that is in more than one province is in TWICE instead
const CITIES: Record<string, string> = {
  NCR: "manila,metro manila,quezon city,makati,taguig,pasig,pasay,caloocan,paranaque,las pinas,mandaluyong,marikina,muntinlupa,san juan,navotas,malabon,valenzuela,pateros",
  ABR: "bangued", AGN: "butuan,cabadbaran", AGS: "bayugan,prosperidad", AKL: "kalibo,malay,boracay", ALB: "legazpi,legaspi,tabaco,ligao,daraga", ANT: "san jose de buenavista",
  APA: "kabugao", AUR: "baler", BAS: "lamitan", BAN: "balanga,mariveles,dinalupihan", BTN: "basco", BTG: "batangas,lipa,tanauan,santo tomas,nasugbu,lemery,calaca", BEN: "baguio,la trinidad",
  BIL: "naval", BOH: "tagbilaran,panglao,dauis", BUK: "malaybalay,valencia", BUL: "malolos,meycauayan,san jose del monte,baliuag,baliwag,marilao,bocaue,santa maria,guiguinto,plaridel,balagtas",
  CAG: "tuguegarao,aparri", CAN: "daet", CAS: "iriga,pili", CAM: "mambajao", CAP: "roxas", CAT: "virac", CAV: "cavite,bacoor,imus,dasmarinas,tagaytay,general trias,trece martires,carmona,silang,kawit,rosario,tanza,naic",
  CEB: "cebu,mandaue,lapu-lapu,lapu lapu,toledo,danao,carcar,bogo,consolacion,liloan,minglanilla,cordova,compostela", NCO: "kidapawan,midsayap", COM: "nabunturan", DAV: "tagum,panabo,samal",
  DAS: "davao,digos", DVO: "malita", DAO: "mati", DIN: "dinagat", EAS: "borongan", GUI: "jordan", IFU: "lagawe,banaue", ILN: "laoag,batac", ILS: "vigan,candon", ILI: "iloilo,passi,oton,pavia",
  ISA: "ilagan,cauayan,santiago", KAL: "tabuk", LUN: "bauang,agoo", LAG: "calamba,santa rosa,binan,cabuyao,san pedro,san pablo,los banos,santa cruz", LAN: "iligan,tubod", LAS: "marawi",
  LEY: "tacloban,ormoc,baybay,palo", MGN: "cotabato,datu odin sinsuat", MGS: "buluan", MAD: "boac", MAS: "masbate", MSC: "oroquieta,ozamiz,ozamis,tangub", MSR: "cagayan de oro,gingoog,el salvador,opol",
  MOU: "bontoc,sagada", NEC: "bacolod,silay,kabankalan,bago,cadiz,escalante,himamaylan,la carlota,sagay,sipalay", NER: "dumaguete,bais,bayawan,canlaon,guihulngan,tanjay,sibulan", NSA: "catarman",
  NUE: "cabanatuan,gapan,palayan,munoz", NUV: "bayombong,solano", MDC: "mamburao", MDR: "calapan,puerto galera", PLW: "puerto princesa,el nido,coron", PAM: "angeles,mabalacat,guagua,mexico,apalit,lubao",
  PAN: "dagupan,urdaneta,alaminos,lingayen,mangaldan,calasiao", QUE: "lucena,tayabas,candelaria,sariaya", QUI: "cabarroguis", RIZ: "antipolo,taytay,cainta,rodriguez,montalban,san mateo,binangonan,angono,tanay",
  ROM: "romblon,odiongan", WSA: "catbalogan,calbayog", SAR: "alabel,glan", SIG: "siquijor,larena", SOR: "sorsogon", SCO: "general santos,koronadal,polomolok", SLE: "maasin", SUK: "tacurong,isulan",
  SLU: "jolo", SUN: "surigao,general luna,dapa", SUR: "bislig,tandag", TAR: "tarlac,concepcion,capas", TAW: "bongao", ZMB: "olongapo,subic,iba", ZAN: "dipolog,dapitan", ZAS: "zamboanga,pagadian", ZSI: "ipil",
};
// the same name in two provinces: the region decides (ISO 3166-2:PH), and without a region there is no guess
const TWICE: Record<string, Record<string, string>> = {
  naga: { "05": "CAS", "07": "CEB" }, talisay: { "07": "CEB", "06": "NEC", "18": "NEC" }, "san fernando": { "03": "PAM", "01": "LUN" }, "san carlos": { "01": "PAN", "06": "NEC", "18": "NEC" },
  "san jose": { "03": "NUE" }, isabela: { "09": "BAS", "14": "BAS", "02": "ISA" },
};
const PLACE = new Map(Object.entries(CITIES).flatMap(([part, list]) => list.split(",").map((city) => [city, part] as const)));
const one = (v: string | string[] | undefined) => String((Array.isArray(v) ? v[0] : v) ?? "").trim();
const plain = (v: string) => {
  try { v = decodeURIComponent(v); } catch { /* it was not encoded */ }
  return v.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/\s+/g, " ").trim();
};

/** Which country the connection seems to be in, like "PH", or null. */
export const nearHome = (headers: Headers) => /^[A-Z]{2}$/.exec(one(headers["x-vercel-ip-country"]).toUpperCase())?.[0] ?? null;

/** A province code like "CEB", or null. parts: the codes the map knows. */
export function nearPart(headers: Headers, parts: Set<string>): string | null {
  if (nearHome(headers) !== "PH") return null;
  const region = one(headers["x-vercel-ip-country-region"]).toUpperCase().replace(/^PH-/, ""), city = plain(one(headers["x-vercel-ip-city"]));
  if (parts.has(region)) return region;
  if (region === "00") return "NCR";
  const short = city.replace(/^city of /, "").replace(/ city$/, "");
  const found = PLACE.get(city) ?? PLACE.get(short) ?? TWICE[short]?.[region] ?? null;
  return found && parts.has(found) ? found : null;
}
