// Content of the three universe pages (/atlas, /la-mer, /sahara) and of the 404 page.
// Edit the text here, then run:  node tools/build-pages.mjs
// Straight apostrophes and plain spaces are fine: the build turns them into French typography (’ and non-breaking spaces).

export const mysteryNote =
  "Ces villes sont nos territoires — les routes que notre crew éclaire toute l'année. Votre ticket n'en révélera qu'une, ou aucune : si l'endroit parfait pour vos dates est ailleurs, nous y allons. Le mystère reste entier.";

export const placesTitle = "Les villes et lieux que nous éclairons";
export const placesCredits = "Crédits des photos";
export const cta = { book: "Réserver votre ticket", home: "Retour à l'accueil" };

// Hotel-style reservation module shown on every universe page.
export const booking = {
  title: "Réservez votre départ",
  lead: "Comme pour une chambre d'hôtel : choisissez vos voyageurs et demandez votre ticket. La date exacte, le lieu et le séjour restent notre travail — nous les scellons dans l'enveloppe.",
  note: "Aucun paiement maintenant : nous répondons sous 48 h, en général avec une date et une liste de bagages.",
  ticketLabel: "Ticket",
  adultes: "Adultes",
  enfants: "Enfants",
  dates: "Dates souhaitées — optionnel",
  datesPlaceholder: "ex. un week-end de mars, 5 jours en avril…",
  nom: "Nom et prénom",
  nomPlaceholder: "ex. Youssef El Amrani",
  tel: "Numéro de téléphone",
  telPlaceholder: "ex. +212 6 12 34 56 78",
  emailLabel: "Email",
  emailPlaceholder: "ex. vous@email.com",
  ville: "Ville de résidence",
  villePlaceholder: "ex. Casablanca",
  submit: "Réserver ce ticket",
  email: "mohamed.bakkouri26@gmail.com",
  confirm: "Nous avons bien reçu votre demande.",
  confirmId: "Demande ID :",
  confirmNext: "Notre équipe vous contactera d'ici 24 heures pour la confirmation et plus de détails.",
  // Le code de la demande ouvre aussi le fil du voyage dans ONMAP.
  copy: "Copier le code",
  copied: "Code copié",
  copyFailed: "Copie impossible : sélectionnez le code",
  codeHint: "Gardez ce code : collez-le dans ONMAP, à côté du fil de votre voyage, pour suivre votre départ.",
  codeLink: "Ouvrir ONMAP",
};

export const universes = [
  {
    slug: "atlas",
    name: "Atlas",
    tagline: "Montagnes · Villages · Lodges",
    intro:
      "L'Atlas, c'est l'air qui se rafraîchit à mesure que la route monte : noyeraies, cèdres, villages de torchis et lodges de vallée. Voici les villes et lieux que notre crew éclaire toute l'année.",
    photo: { src: "images/offmaps/univers-atlas.webp", width: 1536, height: 2304, position: "50% 62%", alt: "Village de l'Atlas et son minaret au pied de sommets enneigés" },
    places: [
      { name: "Imouzzer Kandar", text: "Village de sources et de vergers au pied du Moyen Atlas, tout près d'Ifrane : air pur, neige en hiver, pique-nique au bord de l'eau et premières pistes dans les cèdres." },
      { name: "Ifrane", text: "La « petite Suisse » du Maroc : toits de tuiles rouges, sapinières et cèdres, neige l'hiver. Base idéale des sentiers du parc national, entre macaques de Barbarie et lacs de montagne." },
      { name: "Toubkal", text: "Le toit de l'Afrique du Nord (4 167 m) : vallées du Haut Atlas, villages de torchis, refuges de montagne et, pour les départs qui le veulent, un sommet qui se mérite." },
      { name: "Khénifra", text: "Capitale du tapis amazighe du Moyen Atlas, entre rivière et lacs d'altitude : vallées tranquilles, gorges discrètes et villages où chaque tapis raconte la vallée qui l'a vu naître." },
      { name: "Azrou", text: "Son nom amazigh signifie « le rocher ». Forêts de cèdres centenaires, troupes de macaques, coopératives de tapis et l'un des marchés berbères les plus vivants du Moyen Atlas." },
    ],
    meta: {
      title: "Atlas — univers montagnes, villages et lodges · OFFmaps",
      description: "Les villes et territoires de l'univers Atlas d'OFFmaps : Imouzzer Kandar, Ifrane, Toubkal, Khénifra, Azrou. Choisissez l'ambiance, nous scellons le lieu.",
    },
  },
  {
    slug: "la-mer",
    name: "La Mer",
    tagline: "Océan · Surf · Villages de pêcheurs",
    intro:
      "La Mer, c'est l'Atlantique au quotidien : bateaux bleus, ruelles blanches, matins de surf et après-midis de terrasse. Voici les côtes que nous connaissons par cœur.",
    photo: { src: "images/offmaps/univers-la-mer.webp", width: 2304, height: 1728, position: "42% 60%", alt: "Coucher de soleil sur l'Atlantique, vagues sur une plage tranquille" },
    places: [
      { name: "Essaouira", text: "La cité fortifiée face à l'Atlantique : remparts et bateaux bleus, alizés toute l'année, port de pêche, musique gnaoua. Matins de surf, après-midis de terrasses et de ruelles blanches." },
      { name: "Sidi Kaouki", text: "Le calme à vingt minutes au sud d'Essaouira : une dune, un phare, des cavaliers au galop sur la plage et une ferme perdue pour les déjeuners longs." },
      { name: "Imsouane", text: "La baie aux deux vagues, entre Essaouira et Agadir : des rides tranquilles qui durent des minutes, des cabanes de pêcheurs et des nuits au son des vagues." },
      { name: "Taghazout", text: "Le village de surf devenu légende : points de classe mondiale, cafés de bord de mer où pêcheurs et surfeurs partagent la table, couchers de soleil sur les spots du nord." },
      { name: "Mirleft", text: "Plus au sud, les falaises rouges et les plages sauvages : débuts en surf tranquilles, promenades entre palmiers et océan, couchers de soleil qui font oublier l'heure du retour." },
    ],
    meta: {
      title: "La Mer — univers océan, surf et villages de pêcheurs · OFFmaps",
      description: "Les villes et côtes de l'univers La Mer d'OFFmaps : Essaouira, Sidi Kaouki, Imsouane, Taghazout, Mirleft. Choisissez l'ambiance, nous scellons le lieu.",
    },
  },
  {
    slug: "sahara",
    name: "Sahara",
    tagline: "Dunes · Camps · Culture nomade",
    intro:
      "Le Sahara, c'est le moment où la route s'arrête et que le sable commence : dunes, camps, thé nomade et un ciel qui n'a pas de fin. Voici nos portes du désert.",
    photo: { src: "images/offmaps/univers-sahara.webp", width: 1536, height: 1920, position: "60% 58%", alt: "Caravane de chameaux sur une crête de dunes dorées" },
    places: [
      { name: "Merzouga", text: "Au pied de l'Erg Chebbi, les dunes de l'imaginaire : sable orange, bivouacs au bord des dunes, caravanes au lever du jour et nuits avec plus d'étoiles que de ciel." },
      { name: "Rissani", text: "Héritière de Sijilmassa, la cité caravanière aux dizaines de ksour : son souk — dattes, ânes, épices — est l'un des plus authentiques du sud-est, et les dattes Majhoul y ont leur royaume." },
      { name: "Zagora", text: "Les portes du désert profond : palmeraies de la vallée du Drâa, jardins de dattes, et ce fameux panneau qui annonce Tombouctou à 52 jours. Premier goût du silence." },
      { name: "M'Hamid El Ghizlane", text: "Le bout de la route goudronnée, dernière porte avant le sable infini : caravanes chamelières, bivouacs nomades et l'accès à l'Erg Chigaga par trois heures de piste." },
      { name: "Erg Chigaga", text: "Les grandes dunes sauvages : plus loin que Chebbi, presque personne, des crêtes à perte de vue et des couchers de soleil que les photos n'attrapent pas." },
    ],
    meta: {
      title: "Sahara — univers dunes, camps et culture nomade · OFFmaps",
      description: "Les villes et portes du désert de l'univers Sahara d'OFFmaps : Merzouga, Rissani, Zagora, M'Hamid El Ghizlane, Erg Chigaga. Choisissez l'ambiance, nous scellons le lieu.",
    },
  },
];

// Carte cadeau : la page /carte-cadeau/ (tools/build-pages.mjs) et l'envoi par /api/gift.
export const gift = {
  metaTitle: "Carte cadeau — offrez un voyage mystère · OFFmaps",
  metaDescription: "Offrez un voyage mystère OFFmaps à un ami, à votre moitié ou à un collègue : choisissez un univers ou une ville, une date, et nous envoyons le billet cadeau par e-mail.",
  tagline: "Gift card",
  title: "Offrez un voyage mystère",
  lead: "Un ami, votre moitié, un collègue : choisissez l'univers ou la ville et proposez une date. La personne invitée reçoit son billet cadeau par e-mail, en PDF.",
  steps: ["Vous remplissez la carte", "Nous envoyons le billet par e-mail", "Notre crew prépare le départ"],
  sender: "Vous offrez",
  recipient: "Vous invitez",
  trip: "Le voyage",
  firstName: "Prénom",
  lastName: "Nom",
  senderEmail: "Votre e-mail",
  senderEmailHint: "Vous recevez une copie du billet.",
  recipientEmail: "Son e-mail",
  recipientPhone: "Son téléphone",
  phonePlaceholder: "+212 6 12 34 56 78",
  destination: "Destination",
  destinationButton: "Choisir la destination",
  destinationHint: "Une carte entière, ou une ville précise à l'intérieur.",
  wholeCard: "Toute la carte",
  date: "Date proposée",
  dateHint: "Notre crew la confirme avec la personne invitée.",
  submit: "Envoyer",
  sending: "Envoi en cours…",
  errorsTitle: "Vérifiez les champs signalés.",
  required: "Ce champ est obligatoire.",
  badEmail: "Cette adresse e-mail ne semble pas valide.",
  badPhone: "Le numéro de téléphone doit contenir de 8 à 15 chiffres (ex. +212 6 12 34 56 78).",
  badDate: "Choisissez une date à venir.",
  sameEmail: "Le cadeau doit partir vers une autre adresse que la vôtre.",
  noDestination: "Choisissez une carte ou une ville.",
  network: "Envoi impossible : vérifiez votre connexion et réessayez.",
  doneTitle: "Votre cadeau est parti !",
  doneText: "Le billet cadeau vient d'être envoyé par e-mail à",
  doneCopy: "Une copie vous attend dans votre boîte.",
  doneRef: "Référence",
  again: "Offrir un autre voyage",
  privacy: "Nous utilisons ces coordonnées seulement pour envoyer le billet et organiser le voyage.",
};

export const notFound = {
  metaTitle: "Cette page a raté le départ · OFFmaps",
  title: "Cette page a raté le départ",
  text: "Nous avons marché toute la route et rien trouvé à cette adresse. Les univers, les départs et le formulaire de réservation sont sur la première page.",
  button: "Retour au premier écran",
};

// Espace utilisateur (ONMAP) : la page générée à /onmaps par tools/build-pages.mjs.
// La session remplit les champs via le script d'authentification de index.html.
export const onmaps = {
  metaTitle: "ONMAP — votre espace · OFFmaps",
  title: "ONMAP",
  tagline: "Votre espace OFFmaps",
  intro:
    "Créez votre compte ou connectez-vous : ONMAP garde votre univers, vos demandes de tickets et vos départs au même endroit, et s'ouvre dès votre premier ticket.",
  labels: { name: "Nom complet", email: "Email", since: "Membre depuis" },
  signOut: "Se déconnecter",
  backToUniverses: "Voir les univers",
  lockedTitle: "Cet espace s'ouvre avec un compte",
  lockedText:
    "Connectez-vous avec Google ou avec votre email et votre mot de passe, ou créez votre compte en une minute — puis ONMAP s'ouvre.",
  lockedButton: "Se connecter ou créer un compte",
  // Photo de profil : un emoji choisi par le membre, gardé sur son compte.
  avatar: {
    change: "Changer l'emoji",
    title: "Choisissez votre photo de profil",
    hint: "Touchez un emoji : il remplace votre photo partout sur le site, et vous le retrouvez à votre prochaine connexion.",
    saved: "Photo de profil enregistrée.",
    error: "Enregistrement impossible : réessayez dans un instant.",
    emojis: ["😎", "🙂", "😊", "🤠", "🥳", "🤩", "🧐", "😇", "🧕", "🧔", "👩", "👨", "🐪", "🦂", "🌵", "🏜️", "🏔️", "⛰️", "🌲", "🌊", "🏄", "🐬", "🐢", "🐚", "⚓", "🌴", "🌅", "🌙", "⭐", "🔥", "🍵", "🧭", "🗺️", "🎒", "⛺", "🥾", "📸", "🚐", "🧳", "🎫"],
  },
  noteTitle: "ONMAP est en construction",
  note: "Votre compte et le suivi du voyage sont en place. L'historique de vos tickets et vos voyages ouverts arrivent ici, étape par étape.",
  // Suivi du voyage : la ligne de progression affichée une fois connecté.
  trip: {
    title: "Suivi de votre voyage",
    kindDemo: "Exemple de trajet",
    kindReal: "Votre voyage",
    here: "Vous êtes ici",
    labels: { start: "Départ", end: "Arrivée prévue", left: "Temps restant" },
    demoNote: "Ceci est un exemple : votre vrai trajet s'affiche ici, en direct, dès que notre crew l'a ouvert pour vous.",
    geoButton: "Utiliser ma position",
    geoStop: "Revenir à l'horaire prévu",
    // Le code de réservation (donné sur la page univers) relie le fil à votre ticket.
    codeLabel: "Code de réservation",
    codePlaceholder: "ex. M7KQD",
    codeButton: "Ouvrir mon voyage",
    codeBad: "Ce code ne ressemble pas à un code OFFmaps : une lettre M suivie de 4 caractères, ex. M7KQD.",
    codeUnknown: "Code introuvable : vérifiez-le, ou écrivez-nous si votre demande vient d'être envoyée.",
    codeError: "Le fil ne répond pas pour le moment : réessayez dans un instant.",
    codeLinked: "Ticket lié à votre espace.",
    codeWaiting: "Ticket lié : votre vrai trajet remplace cet exemple dès que notre crew l'a ouvert pour vous.",
    kindTicket: "Ticket",
    // Trajet d'exemple (minutes depuis le départ, coordonnées pour le suivi par position).
    // Le fil part toujours de Fès (position actuelle du voyageur et point de départ), puis suit la route
    // du Moyen Atlas dans l'ordre : Imouzzer Kandar, Ifrane, Azrou, Khénifra.
    demoStops: [
      { name: "Fès", min: 0, lat: 34.0331, lng: -5.0003 },
      { name: "Imouzzer Kandar", min: 40, lat: 33.7303, lng: -5.0111 },
      { name: "Ifrane", min: 70, lat: 33.5228, lng: -5.1106 },
      { name: "Azrou", min: 95, lat: 33.4342, lng: -5.2213 },
      { name: "Khénifra", min: 180, lat: 32.9349, lng: -5.6686 },
    ],
    demoElapsedMin: 0, // l'exemple s'ouvre à Fès, à 3 h de la destination, puis avance en temps réel
  },
};
