import express from "express";
import cors from "cors";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import multer from "multer";
import crypto from "node:crypto";

const app = express();
const PORT = process.env.PORT || 4000;
const JWT_SECRET =
  process.env.JWT_SECRET || "kino-xii-demo-secret-change-before-deploy";
const HOLD_MINUTES = 8;
const MAX_SEATS = 3;
app.use(cors({ origin: true, credentials: true }));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 2 * 1024 * 1024 },
});

const today = () => new Date().toISOString().slice(0, 10);
const addDays = (date, n) => {
  const d = new Date(`${date}T12:00:00`);
  d.setDate(d.getDate() + n);
  return d.toISOString().slice(0, 10);
};
const dateTime = (date, time) => new Date(`${date}T${time}:00`).toISOString();
const slugify = (s) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
const response = (res, data, meta) =>
  res.json(meta ? { data, meta } : { data });
const fail = (res, status, message, errors) =>
  res.status(status).json({ message, ...(errors ? { errors } : {}) });

const formats = [
  { id: 1, slug: "2d", name: "2D", priceUplift: 0 },
  { id: 2, slug: "3d", name: "3D", priceUplift: 3 },
  { id: 3, slug: "imax", name: "IMAX", priceUplift: 7 },
  { id: 4, slug: "4dx", name: "4DX", priceUplift: 10 },
  { id: 5, slug: "vip", name: "VIP", priceUplift: 15 },
];
const languages = [
  { id: 1, code: "ka", slug: "georgian-dub", name: "Georgian dub" },
  { id: 2, code: "en", slug: "original-subtitles", name: "Original subtitles" },
  { id: 3, code: "en", slug: "georgian-subtitles", name: "Georgian subtitles" },
  { id: 4, code: "ru", slug: "russian-dub", name: "Russian dub" },
];
const venues = [
  {
    id: 1,
    slug: "cavea-east-point",
    name: "Cavea East Point",
    city: "Tbilisi",
  },
  {
    id: 2,
    slug: "cavea-tbilisi-mall",
    name: "Cavea Tbilisi Mall",
    city: "Tbilisi",
  },
  { id: 3, slug: "cavea-city-mall", name: "Cavea City Mall", city: "Tbilisi" },
  { id: 4, slug: "amirani", name: "Amirani Cinema", city: "Tbilisi" },
];
const genres = [
  { id: 1, slug: "action", name: "Action" },
  { id: 2, slug: "adventure", name: "Adventure" },
  { id: 3, slug: "drama", name: "Drama" },
  { id: 4, slug: "comedy", name: "Comedy" },
  { id: 5, slug: "science-fiction", name: "Science Fiction" },
  { id: 6, slug: "animation", name: "Animation" },
];
const movieSeed = [
  {
    id: 1,
    title: "Dune: Part Two",
    kind: "movie",
    runtimeMinutes: 166,
    releaseDate: "2024-02-28",
    synopsis:
      "Paul Atreides unites with Chani and the Fremen while seeking revenge against the conspirators who destroyed his family.",
    director: "Denis Villeneuve",
    cast: "Timothée Chalamet, Zendaya, Rebecca Ferguson",
    posterUrl:
      "https://image.tmdb.org/t/p/w500/1pdfLvkbY9ohJlCjQH2CZjjYVvJ.jpg",
    backdropUrl:
      "https://image.tmdb.org/t/p/w1280/xOMo8BRK7PfcJv9JCnx7s5hj0PX.jpg",
    fromPrice: 12,
    rating: "16",
    minAge: 16,
    genreIds: [1, 2, 5],
    isFeatured: true,
  },
  {
    id: 2,
    title: "Inside Out 2",
    kind: "movie",
    runtimeMinutes: 96,
    releaseDate: "2024-06-14",
    synopsis:
      "Riley enters a new chapter and meets a group of unexpected emotions.",
    director: "Kelsey Mann",
    cast: "Amy Poehler, Maya Hawke, Kensington Tallman",
    posterUrl:
      "https://image.tmdb.org/t/p/w500/vpnVM9B6NMmQpWeZvzLvDESb2QY.jpg",
    backdropUrl:
      "https://image.tmdb.org/t/p/w1280/vpnVM9B6NMmQpWeZvzLvDESb2QY.jpg",
    fromPrice: 10,
    rating: "6",
    minAge: 6,
    genreIds: [4, 6],
    isFeatured: true,
  },
  {
    id: 3,
    title: "Deadpool & Wolverine",
    kind: "movie",
    runtimeMinutes: 128,
    releaseDate: "2024-07-26",
    synopsis:
      "Deadpool changes the history of the Marvel Cinematic Universe with Wolverine.",
    director: "Shawn Levy",
    cast: "Ryan Reynolds, Hugh Jackman, Emma Corrin",
    posterUrl:
      "https://image.tmdb.org/t/p/w500/8cdWjvZQUExUUTzyp4t6EDMubfO.jpg",
    backdropUrl:
      "https://image.tmdb.org/t/p/w1280/9l1eZiJHmhr5jIlthMdJN5WYoff.jpg",
    fromPrice: 14,
    rating: "16",
    minAge: 16,
    genreIds: [1, 4],
    isFeatured: true,
  },
  {
    id: 4,
    title: "Oppenheimer",
    kind: "movie",
    runtimeMinutes: 180,
    releaseDate: "2023-07-21",
    synopsis:
      "The story of J. Robert Oppenheimer and his role in the development of the atomic bomb.",
    director: "Christopher Nolan",
    cast: "Cillian Murphy, Emily Blunt, Matt Damon",
    posterUrl:
      "https://image.tmdb.org/t/p/w500/ptpr0kGAckfQkJeJIt8st5dglvd.jpg",
    backdropUrl:
      "https://image.tmdb.org/t/p/w1280/ptpr0kGAckfQkJeJIt8st5dglvd.jpg",
    fromPrice: 11,
    rating: "16",
    minAge: 16,
    genreIds: [3, 2],
    isFeatured: true,
  },
  {
    id: 5,
    title: "The Batman",
    kind: "movie",
    runtimeMinutes: 176,
    releaseDate: "2022-03-04",
    synopsis:
      "Batman ventures into Gotham City’s underworld when a sadistic killer leaves behind a trail of clues.",
    director: "Matt Reeves",
    cast: "Robert Pattinson, Zoë Kravitz, Paul Dano",
    posterUrl:
      "https://image.tmdb.org/t/p/w500/74xTEgt7R36Fpooo50r9T25onhq.jpg",
    backdropUrl:
      "https://image.tmdb.org/t/p/w1280/b0PlSFdDwbyK0cf5RxwDpa8932h.jpg",
    fromPrice: 12,
    rating: "16",
    minAge: 16,
    genreIds: [1, 3],
    isFeatured: false,
  },
  // { id: 6, title: 'Spider-Man: Across the Spider-Verse', kind: 'movie', runtimeMinutes: 140, releaseDate: '2023-06-02', synopsis: 'Miles Morales catapults across the multiverse, where he encounters a team of Spider-People.', director: 'Joaquim Dos Santos', cast: 'Shameik Moore, Hailee Steinfeld, Brian Tyree Henry', posterUrl: 'https://image.tmdb.org/t/p/w500/8Vt6mWEReuy4Of61Lnj5Xj585v.jpg', backdropUrl: 'https://image.tmdb.org/t/p/w1280/4HodYYKEIsGOdinkGi2Ucz6X9i0.jpg', fromPrice: 10, rating: '6', minAge: 6, genreIds: [1,2,6], isFeatured: false },
  // { id: 7, title: 'Joker: Folie à Deux', kind: 'movie', runtimeMinutes: 138, releaseDate: '2024-10-04', synopsis: 'Arthur Fleck meets a kindred spirit while incarcerated at Arkham State Hospital.', director: 'Todd Phillips', cast: 'Joaquin Phoenix, Lady Gaga, Brendan Gleeson', posterUrl: 'https://image.tmdb.org/t/p/w500/aciP8Km0waTLXd1q8Hrb9f2QB7I.jpg', backdropUrl: 'https://image.tmdb.org/t/p/w1280/if8QiqCI7W7Wk7W9g9v9.jpg', fromPrice: 13, rating: '16', minAge: 16, genreIds: [3,4], isFeatured: false },
  {
    id: 8,
    title: "A Minecraft Movie",
    kind: "movie",
    runtimeMinutes: 101,
    releaseDate: addDays(today(), 20),
    synopsis:
      "Four misfits are pulled through a mysterious portal into a cubic wonderland.",
    director: "Jared Hess",
    cast: "Jason Momoa, Jack Black, Emma Myers",
    posterUrl:
      "https://image.tmdb.org/t/p/w500/yFHHfHcUgGAxziP1C3lLt0q2T4s.jpg",
    backdropUrl:
      "https://image.tmdb.org/t/p/w1280/2Nti3gYAX513wvhp8IiLL6ZDyOm.jpg",
    fromPrice: 12,
    rating: "6",
    minAge: 6,
    genreIds: [2, 4],
    isFeatured: false,
  },
  {
    id: 9,
    title: "How to Train Your Dragon",
    kind: "movie",
    runtimeMinutes: 125,
    releaseDate: addDays(today(), 35),
    synopsis:
      "A young Viking befriends a dragon and changes the future of his village.",
    director: "Dean DeBlois",
    cast: "Mason Thames, Nico Parker, Gerard Butler",
    posterUrl:
      "https://image.tmdb.org/t/p/w500/q5pXRYTycaeW6dEgsCrd4mYPmxM.jpg",
    backdropUrl:
      "https://image.tmdb.org/t/p/w1280/4HodYYKEIsGOdinkGi2Ucz6X9i0.jpg",
    fromPrice: 12,
    rating: "6",
    minAge: 6,
    genreIds: [2, 6],
    isFeatured: false,
  },
  {
    id: 10,
    title: "Toy Story 5",
    kind: "movie",
    runtimeMinutes: 105,
    releaseDate: addDays(today(), 75),
    synopsis:
      "Woody, Buzz and the gang face a new adventure in a changing world.",
    director: "Andrew Stanton",
    cast: "Tom Hanks, Tim Allen, Joan Cusack",
    posterUrl:
      "https://image.tmdb.org/t/p/w500/vpnVM9B6NMmQpWeZvzLvDESb2QY.jpg",
    backdropUrl:
      "https://image.tmdb.org/t/p/w1280/xOMo8BRK7PfcJv9JCnx7s5hj0PX.jpg",
    fromPrice: 11,
    rating: "6",
    minAge: 6,
    genreIds: [4, 6],
    isFeatured: false,
  },
  // {
  //   id: 11,
  //   title: "Spider-Man: Brand New Day",
  //   kind: "movie",
  //   runtimeMinutes: 130,
  //   releaseDate: addDays(today(), 110),
  //   synopsis: "Peter Parker faces a new chapter as he protects New York City.",
  //   director: "Destin Daniel Cretton",
  //   cast: "Tom Holland, Zendaya",
  //   posterUrl: "https://image.tmdb.org/t/p/w500/8Vt6mWEReuy4Of61Lnj5Xj585v.jpg",
  //   backdropUrl:
  //     "https://image.tmdb.org/t/p/w1280/4HodYYKEIsGOdinkGi2Ucz6X9i0.jpg",
  //   fromPrice: 13,
  //   rating: "12",
  //   minAge: 12,
  //   genreIds: [1, 2],
  //   isFeatured: false,
  // },
  {
    id: 12,
    title: "The Super Mario Galaxy Movie",
    kind: "movie",
    runtimeMinutes: 100,
    releaseDate: addDays(today(), 145),
    synopsis:
      "Mario and friends embark on a colorful adventure beyond the Mushroom Kingdom.",
    director: "Aaron Horvath",
    cast: "Chris Pratt, Anya Taylor-Joy, Charlie Day",
    posterUrl:
      "https://image.tmdb.org/t/p/w500/yFHHfHcUgGAxziP1C3lLt0q2T4s.jpg",
    backdropUrl:
      "https://image.tmdb.org/t/p/w1280/2Nti3gYAX513wvhp8IiLL6ZDyOm.jpg",
    fromPrice: 11,
    rating: "6",
    minAge: 6,
    genreIds: [2, 4, 6],
    isFeatured: false,
  },
  {
    id: 13,
    title: "Avengers: Doomsday",
    kind: "movie",
    runtimeMinutes: 150,
    releaseDate: addDays(today(), 190),
    synopsis:
      "The Avengers unite against a powerful new threat to the multiverse.",
    director: "Anthony Russo, Joe Russo",
    cast: "Robert Downey Jr., Pedro Pascal, Vanessa Kirby",
    posterUrl:
      "https://image.tmdb.org/t/p/w500/8cdWjvZQUExUUTzyp4t6EDMubfO.jpg",
    backdropUrl:
      "https://image.tmdb.org/t/p/w1280/9l1eZiJHmhr5jIlthMdJN5WYoff.jpg",
    fromPrice: 14,
    rating: "12",
    minAge: 12,
    genreIds: [1, 2, 5],
    isFeatured: false,
  },
];
const movies = movieSeed.map((m) => ({
  ...m,
  slug: slugify(m.title),
  isComingSoon: new Date(`${m.releaseDate}T00:00:00`) > new Date(),
  isNotified: false,
  ageRating: {
    code: m.rating,
    minAge: m.minAge,
    description:
      m.minAge === 6
        ? "Suitable for ages 6 and up"
        : "Suitable for ages 16 and up",
  },
  formats: formats.map((f) => ({ ...f })),
  genres: m.genreIds.map((id) => genres.find((g) => g.id === id)),
}));

const halls = venues.map((venue, i) => ({
  id: i + 1,
  name: `Hall ${i + 1}`,
  venue,
}));
const sessions = [];
let sessionId = 1;
for (let day = 0; day < 14; day++) {
  const date = addDays(today(), day);
  movies
    .filter((m) => !m.isComingSoon || day > 2)
    .forEach((movie, mi) => {
      const times = ["12:30", "15:20", "18:10", "21:00"];
      times.slice(0, 2 + (mi % 3)).forEach((time, ti) => {
        const venue = venues[(mi + ti + day) % venues.length];
        const hall = halls.find((h) => h.venue.id === venue.id);
        const format = formats[(mi + ti) % formats.length];
        const language = languages[(mi + day) % languages.length];
        const price = movie.fromPrice + format.priceUplift;
        sessions.push({
          id: sessionId++,
          startsAt: dateTime(date, time),
          date,
          time,
          timeBand:
            Number(time.slice(0, 2)) < 12
              ? "morning"
              : Number(time.slice(0, 2)) < 17
                ? "afternoon"
                : "evening",
          format,
          hall,
          language,
          movie,
          venue,
          price,
          seatsLeft: 54,
          isSoldOut: false,
        });
      });
    });
}

const users = [];
const holds = new Map();
const orders = [];
const notifications = new Set();
let userId = 1,
  orderId = 1;
const seatState = new Map();
const seatCode = (id) =>
  `${String.fromCharCode(65 + Math.floor((id - 1) / 12))}${((id - 1) % 12) + 1}`;
const makeSeatMap = (session, currentUserId) => {
  const all = Array.from({ length: 72 }, (_, i) => {
    const id = i + 1;
    const state = getSeatState(session.id, id);
    return {
      id,
      code: seatCode(id),
      label: seatCode(id),
      state: state?.status || (id % 29 === 0 ? "unavailable" : "available"),
      aisleAfter: id % 12 === 6,
      isMine: Boolean(state?.userId && state.userId === currentUserId),
    };
  });
  return {
    sessionId: session.id,
    hall: session.hall,
    sections: [
      {
        name: "Left",
        rows: [0, 1, 2].map((r) => ({
          label: String.fromCharCode(65 + r),
          seats: all.slice(r * 12, r * 12 + 12),
        })),
      },
      {
        name: "Right",
        rows: [3, 4, 5].map((r) => ({
          label: String.fromCharCode(65 + r),
          seats: all.slice(r * 12, r * 12 + 12),
        })),
      },
    ],
  };
};
function getSeatState(sid, seatId) {
  const key = `${sid}:${seatId}`;
  const current = seatState.get(key);
  if (current?.status === "held" && current.expiresAt <= Date.now())
    seatState.delete(key);
  return seatState.get(key);
}
const auth = (req, res, next) => {
  const token = (req.headers.authorization || "").replace(/^Bearer\s+/i, "");
  if (!token) return fail(res, 401, "Unauthenticated.");
  try {
    const payload = jwt.verify(token, JWT_SECRET);
    req.user = users.find((u) => u.id === payload.sub);
    if (!req.user) return fail(res, 401, "Unauthenticated.");
    next();
  } catch {
    return fail(res, 401, "Unauthenticated.");
  }
};
const publicUser = (u) => ({
  id: u.id,
  username: u.username,
  email: u.email,
  fullName: u.fullName ?? u.username,
  avatar: u.avatar,
  mobileNumber: u.mobileNumber ?? null,
  dateOfBirth: u.dateOfBirth ?? null,
  age: u.age ?? null,
  preferredVenue: u.preferredVenue ?? null,
  profileComplete: Boolean(u.fullName && u.mobileNumber && u.dateOfBirth),
});
const movieCard = (m) => ({
  id: m.id,
  slug: m.slug,
  title: m.title,
  kind: m.kind,
  runtimeMinutes: m.runtimeMinutes,
  releaseDate: m.releaseDate,
  posterUrl: m.posterUrl,
  backdropUrl: m.backdropUrl,
  fromPrice: m.fromPrice,
  isComingSoon: m.isComingSoon,
  isFeatured: m.isFeatured,
  isNotified: m.isNotified,
  ageRating: m.ageRating,
  formats: m.formats,
  genres: m.genres,
});
const sessionCard = (s) => ({
  id: s.id,
  startsAt: s.startsAt,
  date: s.date,
  time: s.time,
  timeBand: s.timeBand,
  format: s.format,
  hall: s.hall,
  language: s.language,
  movie: movieCard(s.movie),
  venue: s.venue,
  price: s.price,
  seatsLeft: Math.max(0, s.seatsLeft - countUnavailable(s.id)),
  isSoldOut: countUnavailable(s.id) >= s.seatsLeft,
});
function countUnavailable(sid) {
  let n = 0;
  for (let i = 1; i <= 72; i++) if (getSeatState(sid, i)) n++;
  return n;
}
function filteredSessions(list, q) {
  let out = [...list];
  const getAll = (key) =>
    q[key] ? (Array.isArray(q[key]) ? q[key] : [q[key]]) : [];
  const venueFilters = getAll("venues[]"),
    formatFilters = getAll("formats[]"),
    langFilters = getAll("languages[]"),
    bands = getAll("bands[]");
  if (q.date) out = out.filter((s) => s.date === q.date);
  if (venueFilters.length)
    out = out.filter((s) => venueFilters.includes(s.venue.slug));
  if (formatFilters.length)
    out = out.filter((s) => formatFilters.includes(s.format.slug));
  if (langFilters.length)
    out = out.filter((s) => langFilters.includes(s.language.slug));
  if (bands.length) out = out.filter((s) => bands.includes(s.timeBand));
  if (q.search)
    out = out.filter((s) =>
      s.movie.title.toLowerCase().includes(String(q.search).toLowerCase()),
    );
  if (q.sort === "time_desc")
    out.sort((a, b) => b.startsAt.localeCompare(a.startsAt));
  else out.sort((a, b) => a.startsAt.localeCompare(b.startsAt));
  return out;
}
function groupedSessions(list) {
  const map = new Map();
  list.forEach((s) => {
    if (!map.has(s.movie.id))
      map.set(s.movie.id, { movie: movieCard(s.movie), sessions: [] });
    map.get(s.movie.id).sessions.push(sessionCard(s));
  });
  return [...map.values()];
}

app.get("/api/health", (_req, res) =>
  res.json({ status: "ok", mode: "mock-api", persistence: "in-memory" }),
);
app.get("/api/movies/featured", (_req, res) =>
  response(res, movies.filter((m) => m.isFeatured).map(movieCard)),
);
app.get("/api/movies/now-playing", (_req, res) =>
  response(res, movies.filter((m) => !m.isComingSoon).map(movieCard)),
);
app.get("/api/movies/coming-soon", (_req, res) =>
  response(res, movies.filter((m) => m.isComingSoon).map(movieCard)),
);
app.get("/api/movies/:slug", (req, res) => {
  const m = movies.find((x) => x.slug === req.params.slug);
  if (!m) return fail(res, 404, "Movie not found.");
  response(res, {
    ...movieCard(m),
    synopsis: m.synopsis,
    director: m.director,
    cast: m.cast,
    availableDates: [
      ...new Set(
        sessions.filter((s) => s.movie.id === m.id).map((s) => s.date),
      ),
    ],
  });
});
app.get("/api/movies/:slug/sessions", (req, res) => {
  const m = movies.find((x) => x.slug === req.params.slug);
  if (!m) return fail(res, 404, "Movie not found.");
  const list = filteredSessions(
    sessions.filter((s) => s.movie.id === m.id),
    req.query,
  );
  const groups = new Map();
  list.forEach((s) => {
    if (!groups.has(s.venue.id))
      groups.set(s.venue.id, { venue: s.venue, sessions: [] });
    groups.get(s.venue.id).sessions.push(sessionCard(s));
  });
  response(res, [...groups.values()]);
});
app.get("/api/filter-options", (_req, res) =>
  response(res, {
    ageRatings: [
      { id: 1, slug: "6", name: "6+" },
      { id: 2, slug: "12", name: "12+" },
      { id: 3, slug: "16", name: "16+" },
      { id: 4, slug: "18", name: "18+" },
    ],
    formats,
    holdMinutes: HOLD_MINUTES,
    languages,
    maxSeatsPerOrder: MAX_SEATS,
    sorts: [
      { id: "time_asc", label: "Earliest first" },
      { id: "time_desc", label: "Latest first" },
    ],
    ticketTypes: [
      { id: "adult", slug: "adult", name: "Adult", priceRatio: 1 },
      { id: "student", slug: "student", name: "Student", priceRatio: 0.8 },
      { id: "child", slug: "child", name: "Child", priceRatio: 0.7 },
    ],
    timeBands: [
      { id: "morning", label: "Morning" },
      { id: "afternoon", label: "Afternoon" },
      { id: "evening", label: "Evening" },
    ],
    venues: venues.map((v) => ({ ...v, formats })),
  }),
);
app.get("/api/sessions", (req, res) => {
  const list = filteredSessions(sessions, req.query);
  const page = Math.max(1, Number(req.query.page) || 1),
    pageSize = 12,
    total = list.length;
  const pageList = list.slice((page - 1) * pageSize, page * pageSize);
  response(res, groupedSessions(pageList), {
    currentPage: page,
    date: req.query.date || today(),
    lastPage: Math.max(1, Math.ceil(total / pageSize)),
    totalMovies: new Set(list.map((s) => s.movie.id)).size,
    totalSessions: total,
  });
});
app.get("/api/search", (req, res) => {
  const q = String(req.query.q || "")
    .trim()
    .toLowerCase();
  const result = q
    ? movies.filter((m) => m.title.toLowerCase().includes(q)).slice(0, 6)
    : [];
  response(res, result.map(movieCard));
});

app.post("/api/register", upload.single("avatar"), async (req, res) => {
  const { username, email, password, password_confirmation } = req.body || {};
  const errors = {};
  if (!username?.trim()) errors.username = ["Username is required."];
  if (!/^\S+@\S+\.\S+$/.test(email || ""))
    errors.email = ["Enter a valid email address."];
  if (!password || password.length < 6)
    errors.password = ["Password must contain at least 6 characters."];
  if (password !== password_confirmation)
    errors.password_confirmation = ["Passwords do not match."];
  if (
    users.some(
      (u) => u.email.toLowerCase() === String(email || "").toLowerCase(),
    )
  )
    errors.email = ["Email is already registered."];
  if (Object.keys(errors).length)
    return fail(res, 422, "The given data was invalid.", errors);
  const user = {
    id: userId++,
    username: username.trim(),
    email: email.toLowerCase(),
    password: await bcrypt.hash(password, 10),
    avatar: req.file
      ? `data:${req.file.mimetype};base64,${req.file.buffer.toString("base64")}`
      : null,
  };
  users.push(user);
  const token = jwt.sign({ sub: user.id }, JWT_SECRET, { expiresIn: "7d" });
  res.status(201).json({ data: { user: publicUser(user), token } });
});
app.post("/api/login", async (req, res) => {
  const { email, password } = req.body || {};
  const user = users.find(
    (u) => u.email.toLowerCase() === String(email || "").toLowerCase(),
  );
  if (!user || !(await bcrypt.compare(password || "", user.password)))
    return fail(res, 422, "Invalid email or password.", {
      email: ["The provided credentials are incorrect."],
    });
  const token = jwt.sign({ sub: user.id }, JWT_SECRET, { expiresIn: "7d" });
  response(res, { user: publicUser(user), token });
});
app.post("/api/logout", auth, (_req, res) =>
  res.json({ message: "Logged out successfully." }),
);
app.get("/api/me", auth, (req, res) => response(res, publicUser(req.user)));
app.get("/api/profile", auth, (req, res) =>
  response(res, publicUser(req.user)),
);
app.put("/api/profile", auth, upload.none(), (req, res) => {
  const { fullName, mobileNumber, dateOfBirth, preferredVenueId } =
    req.body || {};
  Object.assign(req.user, {
    fullName,
    mobileNumber,
    dateOfBirth,
    preferredVenue:
      venues.find((v) => v.id === Number(preferredVenueId)) || null,
  });
  response(res, publicUser(req.user));
});
app.post("/api/movies/:id/notify", auth, (req, res) => {
  const id = Number(req.params.id);
  if (!movies.some((m) => m.id === id))
    return fail(res, 404, "Movie not found.");
  notifications.add(`${req.user.id}:${id}`);
  res.json({ message: "You will be notified." });
});
app.get("/api/tickets", auth, (req, res) => {
  const now = Date.now();
  let list = orders.filter((o) => o.userId === req.user.id);
  if (req.query.filter === "upcoming")
    list = list.filter(
      (o) =>
        new Date(o.session.startsAt).getTime() > now &&
        o.public.status !== "refunded",
    );
  if (req.query.filter === "past")
    list = list.filter(
      (o) =>
        new Date(o.session.startsAt).getTime() <= now ||
        o.public.status === "refunded",
    );
  response(
    res,
    list.map((o) => o.public),
  );
});
app.get("/api/sessions/:id/seats", (req, res) => {
  const session = sessions.find((s) => s.id === Number(req.params.id));
  if (!session) return fail(res, 404, "Session not found.");
  response(res, makeSeatMap(session, req.user?.id));
});
app.post("/api/sessions/:id/holds", auth, (req, res) => {
  const session = sessions.find((s) => s.id === Number(req.params.id));
  if (!session) return fail(res, 404, "Session not found.");
  const selected = req.body?.seats;
  if (!Array.isArray(selected) || !selected.length)
    return fail(res, 422, "Select at least one seat.");
  if (selected.length > MAX_SEATS)
    return fail(res, 422, `You can select up to ${MAX_SEATS} seats.`);
  const unique = [...new Set(selected.map((s) => Number(s.seatId)))];
  if (unique.length !== selected.length)
    return fail(res, 422, "Duplicate seats are not allowed.");
  for (const id of unique) {
    if (id < 1 || id > 72) return fail(res, 422, "Invalid seat.");
    if (getSeatState(session.id, id))
      return fail(res, 409, "One or more seats are no longer available.");
  }
  const holdId = crypto.randomUUID(),
    expiresAt = new Date(Date.now() + HOLD_MINUTES * 60_000).toISOString();
  const heldSeats = selected.map((s) => {
    const ticketType = ["adult", "student", "child"].includes(s.ticketType)
      ? s.ticketType
      : "adult";
    const ratio = { adult: 1, student: 0.8, child: 0.7 }[ticketType];
    const ticket = {
      seatId: Number(s.seatId),
      code: seatCode(Number(s.seatId)),
      ticketType: {
        slug: ticketType,
        name: ticketType[0].toUpperCase() + ticketType.slice(1),
      },
      price: Math.round(session.price * ratio * 100) / 100,
    };
    seatState.set(`${session.id}:${ticket.seatId}`, {
      status: "held",
      userId: req.user.id,
      holdId,
      expiresAt: Date.parse(expiresAt),
    });
    return ticket;
  });
  const hold = {
    holdId,
    sessionId: session.id,
    expiresAt,
    seats: heldSeats,
    subtotal: heldSeats.reduce((a, s) => a + s.price, 0),
    userId: req.user.id,
  };
  holds.set(holdId, hold);
  response(res, { ...hold, secondsRemaining: HOLD_MINUTES * 60, isLive: true });
});
app.get("/api/holds/:id", auth, (req, res) => {
  const h = holds.get(req.params.id);
  if (!h || h.userId !== req.user.id) return fail(res, 404, "Hold not found.");
  const secondsRemaining = Math.max(
    0,
    Math.ceil((Date.parse(h.expiresAt) - Date.now()) / 1000),
  );
  if (!secondsRemaining) {
    releaseHold(h);
    return fail(res, 410, "Hold has expired.");
  }
  response(res, { ...h, secondsRemaining, isLive: true });
});
function releaseHold(h) {
  h.seats.forEach((s) => {
    const key = `${h.sessionId}:${s.seatId}`;
    const state = seatState.get(key);
    if (state?.holdId === h.holdId) seatState.delete(key);
  });
  holds.delete(h.holdId);
}
app.delete("/api/holds/:id", auth, (req, res) => {
  const h = holds.get(req.params.id);
  if (h && h.userId === req.user.id) releaseHold(h);
  res.json({ message: "Hold cancelled." });
});
app.post("/api/orders", auth, (req, res) => {
  const { holdId, fullName, email, mobileNumber, cardNumber } = req.body || {};
  const h = holds.get(holdId);
  if (!h || h.userId !== req.user.id)
    return res
      .status(410)
      .json({ message: "Your seat reservation has expired.", data: null });
  if (Date.parse(h.expiresAt) <= Date.now()) {
    releaseHold(h);
    return res
      .status(410)
      .json({ message: "Your seat reservation has expired.", data: null });
  }
  if (
    !fullName ||
    !email ||
    !mobileNumber ||
    String(cardNumber || "").replace(/\D/g, "").length < 12
  )
    return res
      .status(422)
      .json({ message: "Please provide valid checkout details.", data: null });
  const session = sessions.find((s) => s.id === h.sessionId);
  const ref = `KX${Date.now().toString().slice(-8)}${String(orderId).padStart(4, "0")}`;
  const now = new Date().toISOString();
  const ticketRows = h.seats.map((s, i) => ({
    id: orderId * 10 + i,
    seatCode: s.code,
    price: s.price,
    ticketType: s.ticketType,
  }));
  h.seats.forEach((s) =>
    seatState.set(`${h.sessionId}:${s.seatId}`, {
      status: "sold",
      userId: req.user.id,
      orderId,
    }),
  );
  const publicOrder = {
    id: orderId,
    reference: ref,
    status: "paid",
    totalPrice: h.subtotal,
    paidAt: now,
    refundedAt: null,
    contact: { fullName, email, mobileNumber },
    isUpcoming: new Date(session.startsAt) > new Date(),
    isRefundable: new Date(session.startsAt) > new Date(),
    cardLastFour: String(cardNumber).replace(/\D/g, "").slice(-4),
    session: {
      id: session.id,
      startsAt: session.startsAt,
      date: session.date,
      time: session.time,
      timeBand: session.timeBand,
      price: session.price,
      seatsLeft: Math.max(0, session.seatsLeft - countUnavailable(session.id)),
      isSoldOut: false,
      hall: { id: session.hall.id, name: session.hall.name },
      venue: session.venue,
      format: session.format,
      language: session.language,
      movie: {
        id: session.movie.id,
        slug: session.movie.slug,
        title: session.movie.title,
        runtimeMinutes: session.movie.runtimeMinutes,
        posterUrl: session.movie.posterUrl,
        backdropUrl: session.movie.backdropUrl,
        ageRating: session.movie.ageRating,
      },
    },
    tickets: ticketRows,
  };
  orders.push({
    id: orderId++,
    userId: req.user.id,
    session,
    public: publicOrder,
  });
  releaseHold(h);
  res.status(201).json({ data: publicOrder });
});
app.post("/api/orders/:reference/refund", auth, (req, res) => {
  const order = orders.find(
    (o) =>
      o.public.reference === req.params.reference && o.userId === req.user.id,
  );
  if (!order) return fail(res, 404, "Order not found.");
  if (new Date(order.session.startsAt) <= new Date())
    return fail(res, 422, "This ticket is no longer refundable.");
  order.public.status = "refunded";
  order.public.refundedAt = new Date().toISOString();
  order.public.isRefundable = false;
  order.public.isUpcoming = false;
  order.public.tickets.forEach((t) => {
    const seatId =
      Number(t.seatCode.slice(1)) + (t.seatCode.charCodeAt(0) - 65) * 12;
    seatState.delete(`${order.session.id}:${seatId}`);
  });
  response(res, order.public);
});

app.use((_req, res) => fail(res, 404, "Endpoint not found."));
app.listen(PORT, () =>
  console.log(`Kino XII mock API running at http://localhost:${PORT}/api`),
);
