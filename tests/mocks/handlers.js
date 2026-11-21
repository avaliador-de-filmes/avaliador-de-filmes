import { http, HttpResponse } from "msw";

const OMDB_BASE_URL = "https://www.omdbapi.com/";

const OMDB_MEDIA = {
  tt0133093: {
    imdbID: "tt0133093",
    Title: "The Matrix",
    Year: "1999",
    Type: "movie",
    Poster: "https://example.com/posters/the-matrix.jpg",
    Plot: "Um programador descobre que a realidade é uma simulação.",
    Genre: "Action, Sci-Fi",
    imdbRating: "8.7",
  },
  tt0903747: {
    imdbID: "tt0903747",
    Title: "Breaking Bad",
    Year: "2008–2013",
    Type: "series",
    Poster: "https://example.com/posters/breaking-bad.jpg",
    Plot: "Um professor de química se transforma em traficante.",
    Genre: "Crime, Drama, Thriller",
    imdbRating: "9.5",
  },
  tt15239678: {
    imdbID: "tt15239678",
    Title: "Dune: Part Two",
    Year: "2024",
    Type: "movie",
    Poster: "https://example.com/posters/dune-part-two.jpg",
    Plot: "Paul Atreides une forças com os Fremen em Arrakis.",
    Genre: "Action, Adventure, Drama",
    imdbRating: "8.5",
  },
  tt15398776: {
    imdbID: "tt15398776",
    Title: "Oppenheimer",
    Year: "2023",
    Type: "movie",
    Poster: "https://example.com/posters/oppenheimer.jpg",
    Plot: "A história do físico que ajudou a criar a bomba atômica.",
    Genre: "Biography, Drama, History",
    imdbRating: "8.3",
  },
  tt11280740: {
    imdbID: "tt11280740",
    Title: "Severance",
    Year: "2022–",
    Type: "series",
    Poster: "https://example.com/posters/severance.jpg",
    Plot: "Funcionários separam memórias do trabalho e da vida pessoal.",
    Genre: "Drama, Mystery, Sci-Fi",
    imdbRating: "8.7",
  },
  tt13238346: {
    imdbID: "tt13238346",
    Title: "Past Lives",
    Year: "2023",
    Type: "movie",
    Poster: "https://example.com/posters/past-lives.jpg",
    Plot: "Dois amigos de infância se reencontram depois de décadas.",
    Genre: "Drama, Romance",
    imdbRating: "7.8",
  },
  tt14230458: {
    imdbID: "tt14230458",
    Title: "Poor Things",
    Year: "2023",
    Type: "movie",
    Poster: "https://example.com/posters/poor-things.jpg",
    Plot: "Uma mulher ressuscitada redescobre o mundo.",
    Genre: "Comedy, Drama, Romance",
    imdbRating: "7.8",
  },
  tt14452776: {
    imdbID: "tt14452776",
    Title: "The Bear",
    Year: "2022–",
    Type: "series",
    Poster: "https://example.com/posters/the-bear.jpg",
    Plot: "Um chef retorna a Chicago para administrar a lanchonete da família.",
    Genre: "Comedy, Drama",
    imdbRating: "8.6",
  },
};

function toSearchItem(media) {
  return {
    Title: media.Title,
    Year: media.Year,
    imdbID: media.imdbID,
    Type: media.Type,
    Poster: media.Poster,
  };
}

export const handlers = [
  http.get(OMDB_BASE_URL, ({ request }) => {
    const url = new URL(request.url);
    const imdbId = url.searchParams.get("i");
    const searchTerm = url.searchParams.get("s");
    const type = url.searchParams.get("type");

    if (imdbId) {
      const media = OMDB_MEDIA[imdbId];

      if (!media) {
        return HttpResponse.json({
          Response: "False",
          Error: "Movie not found!",
        });
      }

      return HttpResponse.json({ ...media, Response: "True" });
    }

    if (searchTerm) {
      const normalizedTerm = searchTerm.trim().toLowerCase();
      const matches = Object.values(OMDB_MEDIA).filter((media) => {
        const matchesTerm =
          media.Title.toLowerCase().includes(normalizedTerm) ||
          media.imdbID === searchTerm.trim();
        const matchesType = !type || media.Type === type;

        return matchesTerm && matchesType;
      });

      if (matches.length === 0) {
        return HttpResponse.json({
          Response: "False",
          Error: "Movie not found!",
        });
      }

      return HttpResponse.json({
        Search: matches.map(toSearchItem),
        totalResults: String(matches.length),
        Response: "True",
      });
    }

    return HttpResponse.json({
      Response: "False",
      Error: "Incorrect IMDb ID.",
    });
  }),
];
