import { loadFont } from "@remotion/fonts";
import { staticFile } from "remotion";
export const SERIF = "MapSerif, Gelasio, Georgia, serif";
export const DISPLAY = "MapDisplay, Anton, Impact, sans-serif";
export const loadFonts = () =>
  Promise.all([
    loadFont({ family: "MapSerif", url: staticFile("fonts/Gelasio.ttf"), weight: "100 900" }),
    loadFont({ family: "MapDisplay", url: staticFile("fonts/Anton.ttf") }),
  ]);
