/**
 * Prénoms français courants (environ 400), embarqués pour détecter « Prénom Nom » sans civilité.
 * Liste volontairement sans prénoms qui sont aussi des mois, des jours ou des mots courants
 * (avril, mai, juin, rose, marin...) pour limiter les faux positifs.
 * Les comparaisons se font sans accents ni casse : « Hélène » et « helene » sont équivalents.
 */

const PRENOMS_ACCENTUES = `
Adam Adèle Adélaïde Adrien Adrienne Agathe Agnès Aimé Aimée Alain Alban Albert Alexandre Alexandra Alexis Alice Alicia Aline
Alix Alphonse Amandine Amaury Ambre Amélie Anaïs André Andrée Ange Angèle Angélique Anna Anne Annie Anthony Antoine Antoinette
Arnaud Arthur Astrid Aubin Audrey Augustin Aurélie Aurélien Axel Aymeric Baptiste Barbara Basile Bastien Béatrice Benjamin
Benoît Bernadette Bernard Bertrand Bérénice Blaise Brigitte Bruno Camille Capucine Carine Carole Caroline
Catherine Cécile Cédric Charles Charlène Charlotte Chloé Christelle Christian Christiane Christine Christophe
Claire Clara Clarisse Claude Claudette Claudine Clémence Clément Clémentine Colette Colin Constance Corentin Corinne
Cyril Cyrille Dalila Damien Daniel Danielle David Delphine Denis Denise Désiré Diane Didier Dimitri Dominique Dorian Dorothée
Edgar Edith Edmond Édouard Edwige Éléonore Élias Élise Éliane Élodie Éloïse Émeline Émile Émilie Emma Emmanuel
Emmanuelle Enzo Éric Erika Ernest Erwan Erwann Estelle Esther Étienne Eugène Eugénie Eva Évelyne Fabien Fabienne Fabrice
Fanny Fatima Félix Fernand Ferdinand Firmin Flavie Flora Florence Florent Florentin Florian Françoise François Francis Franck
Frédéric Frédérique Gabriel Gabrielle Gaël Gaëlle Gaëtan Gaspard Gaston Gautier Geneviève Geoffroy Georges Georgette Gérald
Gérard Géraldine Germain Germaine Ghislaine Gilbert Gilberte Gilles Ginette Gisèle Gladys Grégoire Grégory
Guillaume Gustave Guy Gwenaëlle Gwendoline Hadrien Hélène Henri Henriette Hermine Hervé Hippolyte Honorine Hubert Hugo
Hugues Ibrahim Inès Irène Isaac Isabelle Isidore Ismaël Jacqueline Jacques Jade Jason Jean Jeanne Jeannine Jérémie Jérémy
Jérôme Jessica Jocelyn Jocelyne Joël Joëlle Johan Johanna Jonathan Jordan Joseph Joséphine José Josette Josiane Jules Julia
Julie Julien Juliette Justin Justine Karim Karine Kévin Killian Kylian Laetitia Laura Laure Laurence Laurent Laurie Léa
Léon Léonard Léonie Léopold Lilian Liliane Lina Linda Lionel Lisa Lise Lola Lorraine Lou Louis Louise Loïc Lucas Lucie
Lucien Lucile Lucille Ludivine Ludovic Lydie Lydia Madeleine Magali Maël Maëlle Maëlys Malik Manon Manuel Manuela Marc Marcel
Marcelle Marceline Margaux Margot Marguerite Maria Marianne Marie Marielle Marine Marion Marius Marlène Martin Martine Marthe
Mathias Mathieu Mathilde Matthieu Maud Maurice Maxence Maxime Maximilien Mayeul Mélanie Mélissa Mélina Michel
Michèle Micheline Mickaël Mireille Mohamed Mohammed Monique Morgane Mustapha Nadège Nadia Nadine Natacha Nathalie Nathan
Nathanaël Nicolas Nicole Nina Noah Noé Noëlle Noémie Océane Octave Odette Odile Olivia Olivier Ophélie Oscar Pascal Pascale
Patrice Patricia Patrick Paul Paula Paulette Pauline Perrine Philibert Philippe Pierre Pierrette Pierrick Prosper Quentin
Rachel Rachida Raphaël Raphaëlle Raymond Raymonde Rébecca Régine Régis Rémi Rémy Renaud Renée René Reine Richard Robert Roger
Roland Romain Romane Romuald Ronan Rosalie Rosine Roxane Sabine Sabrina Sacha Salomé Samuel Sandra Sandrine Sarah Sébastien
Séraphin Serge Sergio Séverine Sidonie Simon Simone Sixtine Solange Soline Sonia Sophie Stanislas Stéphane Stéphanie
Sullivan Suzanne Suzette Sylvain Sylvaine Sylvestre Sylvie Tanguy Tatiana Théo Théodore Théophile Thérèse Thibault
Thibaut Thierry Thomas Tiphaine Timothée Titouan Tristan Ulysse Valentin Valentine Valérie Valéry Vanessa Véronique Victor
Victoire Victorien Vincent Violette Virginie Virgile Vivien Viviane Wendy William Xavier Yann Yannick Yasmine Yohan Yolande
Yvan Yves Yvette Yvonne Zacharie Zoé Ahmed Ali Amine Aya Fatou Karima Leïla Layla Samir Sofia Sonya Tom Théa
Anouk Apolline Bérengère Bertille Cassandre Célestin Clovis Coralie Cyprien Diego Dylan Elsa Elena Ethan Eliott Hortense
Inaya Jasmine Kamel Lenny Liam Louna Lyna Mathis Mehdi Nolan Noam Oriane Rayane Rania Sami Soraya Tessa Thaïs Yanis Yasmina
Youssef Zélie Nabil Naïma Omar Salim Sylviane Ursule Wilfried Maryse Marinette Mathéo Lorenzo Léna
Maëva Yoann Armand Armelle Arlette Aurore Brice Cyrielle Dany Eddy Elisabeth Enora Ernestine Flavien
Héloïse Jeannette Judith Kader Karl Ludmila Marylène Nelly Odilon Pamela Paola Quitterie
Luc Léo Ruben Samia Sandy Steve Steven Tamara Teddy Tony Valère Wanda Yael Zahra
`

const PRENOMS_BRUTS = PRENOMS_ACCENTUES.split(/\s+/).filter(Boolean)

/** Minuscules sans accents (même règle que `fold` des explications). */
export function foldName(s: string): string {
  return s
    .toLowerCase()
    .replace(/[àâä]/g, 'a')
    .replace(/[éèêë]/g, 'e')
    .replace(/[îï]/g, 'i')
    .replace(/[ôö]/g, 'o')
    .replace(/[ùûü]/g, 'u')
    .replace(/ç/g, 'c')
    .replace(/[’‘`]/g, "'")
}

/** Prénoms avec accents (forme d'origine), exposés pour les tests. */
export const PRENOMS: readonly string[] = Array.from(new Set(PRENOMS_BRUTS))

const PRENOMS_SET: ReadonlySet<string> = new Set(PRENOMS.flatMap((p) => [p.toLowerCase(), foldName(p)]))

/** Vrai si le mot (ou chaque partie d'un prénom composé : « Jean-Pierre ») est un prénom connu. */
export function isPrenom(word: string): boolean {
  const parts = word.split('-').filter(Boolean)
  if (parts.length === 0 || parts.length > 3) return false
  return parts.every((p) => PRENOMS_SET.has(p.toLowerCase()) || PRENOMS_SET.has(foldName(p)))
}
