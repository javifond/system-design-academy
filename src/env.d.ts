declare namespace App {
  interface Locals {
    /** Set by the lesson page so <Cite id> can number and link sources. */
    lessonSources?: import('./data/schemas').Source[];
  }
}
