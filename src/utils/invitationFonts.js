import { toast } from "react-toastify";

export const fonts = [
  // System
  "Arial",
  "Times New Roman",
  "Courier New",
  "Cursive",
  // Modern
  "Montserrat",
  "Lato",
  "Roboto",
  "Open Sans",
  "Poppins",
  "Nunito",
  "Inter",
  // Serif
  "Playfair Display",
  "Merriweather",
  "Cinzel",
  "Cormorant Garamond",
  "Libre Baskerville",
  "Bodoni Moda",
  "Marcellus",
  "EB Garamond",
  "Prata",
  "Italiana",
  "DM Serif Display",
  "Cormorant SC",
  "Forum",
  "GFS Didot",
  // Script and handwriting
  "Great Vibes",
  "Dancing Script",
  "Pacifico",
  "Satisfy",
  "Allura",
  "Alex Brush",
  "Parisienne",
  "Italianno",
  "Pinyon Script",
  "Tangerine",
  "Imperial Script",
  "Ballet",
  "Ephesis",
  "MonteCarlo",
  "Carattere",
  "Mrs Saint Delafield",
  "Sacramento",
  "Cookie",
  "Yellowtail",
  "Qwigley",
  "WindSong",
  "Mea Culpa",
  "Whisper",
  "Oooh Baby",
  // Display
  "Bebas Neue",
  "Oswald",
  "Anton",
  "Raleway",
  "Abril Fatface",
  "Lobster",
  "Fredoka",
  "Baloo 2",
];

export async function loadCardFonts(placeholders, guestName, guestType) {
  const values = { name: guestName, type: guestType };
  await Promise.all(placeholders.map(async ({ id, fontSize, fontFamily }) => {
    if (!values[id]) return;
    try {
      await document.fonts.load(`${fontSize}px ${fontFamily}`, values[id]);
    } catch {
      toast.warn(`Could not load ${fontFamily}. Using a fallback font.`, {
        toastId: `font-${fontFamily}`,
      });
    }
  }));
}
