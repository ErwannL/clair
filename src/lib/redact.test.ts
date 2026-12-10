import { describe, expect, it } from 'vitest'
import { FIXTURES } from '../fixtures'
import { redact } from './redact'

const types = (t: string) => redact(t).findings.map((f) => f.type)

describe('numéro fiscal', () => {
  it('masque 13 chiffres collés', () => {
    const r = redact('Numéro fiscal : 1234567890123 merci')
    expect(r.text).toBe('Numéro fiscal : [NUMÉRO FISCAL MASQUÉ] merci')
    expect(r.findings[0]).toMatchObject({ type: 'numero-fiscal', original: '1234567890123' })
  })
  it('masque le format espacé 12 34 567 890 123', () => {
    expect(redact('N° 12 34 567 890 123.').text).toBe('N° [NUMÉRO FISCAL MASQUÉ].')
  })
  it('accepte un premier chiffre 0 ou 3', () => {
    expect(types('0123456789012')).toEqual(['numero-fiscal'])
    expect(types('3123456789012')).toEqual(['numero-fiscal'])
  })
  it('ignore 13 chiffres commençant par 9', () => {
    expect(types('9123456789012')).not.toContain('numero-fiscal')
  })
  it('ne masque pas un nombre de 14 chiffres', () => {
    expect(types('12345678901234')).not.toContain('numero-fiscal')
  })
})

describe('sécurité sociale', () => {
  // NIR FICTIF : valeur d'exemple, ne correspond à aucune personne réelle.
  it('masque un NIR de 15 chiffres collés', () => {
    expect(types('185057800608436')).toEqual(['securite-sociale'])
  })
  it('masque le format espacé', () => {
    const r = redact('NIR 1 85 05 78 006 084 36 fin')
    expect(r.text).toBe('NIR [NUMÉRO DE SÉCURITÉ SOCIALE MASQUÉ] fin')
  })
  it('masque un NIR corse 2A', () => {
    expect(types('2 90 03 2A 004 123 45')).toEqual(['securite-sociale'])
  })
  it('masque un NIR corse 2B', () => {
    expect(types('190122B00412345')).toEqual(['securite-sociale'])
  })
  it('refuse un mois invalide (00)', () => {
    expect(types('1 85 00 78 006 084 36')).not.toContain('securite-sociale')
  })
})

describe('IBAN', () => {
  it('masque un IBAN français espacé', () => {
    const r = redact('IBAN : FR76 3000 6000 0112 3456 7890 189 Merci')
    expect(r.text).toBe('IBAN : [IBAN MASQUÉ] Merci')
  })
  it('masque un IBAN français compact', () => {
    expect(types('FR7630006000011234567890189')).toEqual(['iban'])
  })
  it('masque un IBAN étranger (DE)', () => {
    expect(types('DE89 3704 0044 0532 0130 00')).toEqual(['iban'])
  })
  it('masque un IBAN belge', () => {
    expect(types('BE68 5390 0754 7034')).toEqual(['iban'])
  })
  it("n'avale pas un mot en majuscules qui suit", () => {
    const r = redact('FR76 3000 6000 0112 3456 7890 189 MERCI')
    expect(r.text).toBe('[IBAN MASQUÉ] MERCI')
  })
  it('ne prend pas un simple code pour un IBAN', () => {
    expect(types('Code AB12 CD34')).toEqual([])
  })
})

describe('adresse postale', () => {
  it('masque numéro + rue + code postal + ville', () => {
    const r = redact('Adresse : 12 rue de la Paix, 75002 Paris. Bonjour')
    expect(r.text).toBe('Adresse : [ADRESSE MASQUÉE]. Bonjour')
    expect(r.findings).toHaveLength(1)
  })
  it('masque une avenue', () => {
    expect(types('Vous habitez 45 avenue Victor Hugo')).toEqual(['adresse'])
  })
  it('masque boulevard abrégé bd', () => {
    expect(types('3 bd Saint-Germain')).toEqual(['adresse'])
  })
  it('masque chemin, allée, impasse, place, route, quai, cours', () => {
    for (const a of [
      '8 chemin des Vignes',
      '2 allée des Tilleuls',
      '7 impasse du Moulin',
      '1 place de la République',
      '10 route de Lyon',
      '4 quai des Orfèvres',
      '9 cours Mirabeau',
    ]) {
      expect(types(a)).toEqual(['adresse'])
    }
  })
  it('masque un bis', () => {
    expect(types('14 bis rue des Lilas')).toEqual(['adresse'])
  })
  it('masque code postal + ville seuls', () => {
    const r = redact('Fait à 69003 Lyon le jour')
    expect(r.text).toBe('Fait à [ADRESSE MASQUÉE] le jour')
  })
  it('masque une adresse sur deux lignes', () => {
    const r = redact('3 rue Haute\n31000 Toulouse')
    expect(r.text).toBe('[ADRESSE MASQUÉE]')
  })
  it('masque un code postal en capitales', () => {
    expect(types('13001 MARSEILLE')).toEqual(['adresse'])
  })
  it('ne masque pas un nombre de 5 chiffres suivi de euros', () => {
    expect(types('Vous devez 12345 euros')).toEqual([])
  })
})

describe('email et téléphone', () => {
  it('masque un email', () => {
    expect(redact('Écrire à jean.dupont+x@exemple.fr svp').text).toBe(
      'Écrire à [EMAIL MASQUÉ] svp',
    )
  })
  it('masque un téléphone FR espacé', () => {
    expect(redact('Tél 01 23 45 67 89.').text).toBe('Tél [TÉLÉPHONE MASQUÉ].')
  })
  it('masque un téléphone avec points et +33', () => {
    expect(types('06.12.34.56.78')).toEqual(['telephone'])
    expect(types('+33 6 12 34 56 78')).toEqual(['telephone'])
    expect(types('0033 6 12 34 56 78')).toEqual(['telephone'])
  })
})

describe('pas de faux positifs', () => {
  it('ignore les montants', () => {
    expect(redact('Montant : 1 234,56 €').findings).toEqual([])
    expect(redact('Total 12 345,67 euros').findings).toEqual([])
    expect(redact('Somme de 1 234 567,89 €').findings).toEqual([])
  })
  it('ignore les dates', () => {
    expect(redact('Avant le 15/03/2025, ou le 15 mars 2025, ou 2025-03-15').findings).toEqual([])
  })
  it('laisse un texte neutre intact', () => {
    const t = 'Bonjour, votre dossier est en cours de traitement.'
    expect(redact(t)).toEqual({ text: t, findings: [] })
  })
  it('retourne une chaîne vide pour une entrée vide', () => {
    expect(redact('')).toEqual({ text: '', findings: [] })
  })
})

describe('findings et cas combinés', () => {
  it('donne des positions exactes dans le texte original', () => {
    const t = 'IBAN FR7630006000011234567890189 ok'
    const f = redact(t).findings[0]
    expect(f).toBeDefined()
    expect(t.slice(f!.start, f!.end)).toBe(f!.original)
  })
  it('masque plusieurs éléments et les trie par position', () => {
    const t = 'Mail a@b.fr, fiscal 1234567890123, tel 0102030405'
    const r = redact(t)
    expect(r.findings.map((f) => f.type)).toEqual(['email', 'numero-fiscal', 'telephone'])
    expect(r.text).toBe(
      'Mail [EMAIL MASQUÉ], fiscal [NUMÉRO FISCAL MASQUÉ], tel [TÉLÉPHONE MASQUÉ]',
    )
  })
  it('ne laisse aucune donnée originale dans le texte masqué', () => {
    const t = 'M. Martin, 5 rue Neuve, 44000 Nantes, 1 85 05 78 006 084 36, FR76 3000 6000 0112 3456 7890 189'
    const r = redact(t)
    for (const f of r.findings) expect(r.text).not.toContain(f.original)
    expect(r.text).not.toMatch(/\d{5}/)
  })
  it('est idempotent', () => {
    const once = redact('12 rue de la Paix, 75002 Paris').text
    expect(redact(once).text).toBe(once)
  })
})

describe('téléphone fictif, code postal, identifiants, noms', () => {
  it('masque le téléphone fictif 00 00 00 00 00', () => {
    expect(redact('Téléphone : 00 00 00 00 00').text).toBe('Téléphone : [TÉLÉPHONE MASQUÉ]')
  })
  it('masque un code postal + ville seul sur sa ligne', () => {
    expect(redact('Madame X\n12345 Villeneuve\nSuite').text).toContain('[ADRESSE MASQUÉE]')
    expect(redact('12345 Euros').findings).toEqual([])
  })
  it('masque les identifiants en conservant le libellé', () => {
    expect(redact('N° allocataire : 1234567').text).toBe('N° allocataire : [IDENTIFIANT MASQUÉ]')
    expect(redact('Contrat n° AB-123456').text).toBe('Contrat n° [IDENTIFIANT MASQUÉ]')
    expect(redact('Référence de l’avis : 24 12 345 678 901 2').text).toContain('Référence de l’avis : [')
    expect(redact('numéro de contravention 1234567890\nVous devez').text).toBe(
      'numéro de contravention [IDENTIFIANT MASQUÉ]\nVous devez',
    )
    expect(redact('SIRET : 123 456 789 00012').text).toBe('SIRET : [IDENTIFIANT MASQUÉ]')
  })
  it('masque les noms après civilité ou en ligne destinataire', () => {
    expect(redact('Bonjour Madame Dupont-Martin, voici').text).toBe('Bonjour Madame [NOM MASQUÉ], voici')
    expect(redact('M. Jean Durand').text).toBe('M. [NOM MASQUÉ]')
    expect(redact('Jean DURAND\n3 rue X').text).toContain('[NOM MASQUÉ]\n')
  })
  it('ne masque pas les organismes ni les formules', () => {
    const t = 'La CAF\nURSSAF Exemple-Région\nDGFiP\nMadame, Monsieur,\nCordialement,'
    expect(redact(t).text).toBe(t)
  })
  for (const f of FIXTURES) {
    it(`fixture ${f.id} : aucun élément personnel ne subsiste`, () => {
      expect(f.personal.length).toBeGreaterThan(0)
      const out = redact(f.texte).text
      for (const p of f.personal) expect(out, p).not.toContain(p)
    })
  }
})

describe('noms sans civilité (lot 9)', () => {
  const masked = (t: string) => redact(t).text
  const cases: Array<[string, string]> = [
    ['Le dossier de Jean Dupont est en cours.', 'Le dossier de [NOM MASQUÉ] est en cours.'],
    ['Courrier adressé à Sophie MARTIN hier.', 'Courrier adressé à [NOM MASQUÉ] hier.'],
    ['Votre conseiller Jean-Pierre Lefebvre vous répondra.', 'Votre conseiller [NOM MASQUÉ] vous répondra.'],
    ['Merci de contacter Marie-Claire DUBOIS-LEROY demain.', 'Merci de contacter [NOM MASQUÉ] demain.'],
    ['Signé Hélène Moreau, directrice.', 'Signé [NOM MASQUÉ], directrice.'],
    ['Signé Helene Moreau, directrice.', 'Signé [NOM MASQUÉ], directrice.'],
    ['Le locataire Paul de La Fontaine doit payer.', 'Le locataire [NOM MASQUÉ] doit payer.'],
    ['Votre voisin Luc Le Gall a écrit.', 'Votre voisin [NOM MASQUÉ] a écrit.'],
    ['Le bailleur Pierre du Pont est informé.', 'Le bailleur [NOM MASQUÉ] est informé.'],
    ['Titulaire du compte : Zoltan KOVACS.', 'Titulaire du compte : [NOM MASQUÉ].'],
    ['DUPONT Jean a reçu ce courrier.', '[NOM MASQUÉ] a reçu ce courrier.'],
    ['Pierre d’Arcy est cité.', '[NOM MASQUÉ] est cité.'],
  ]
  for (const [input, expected] of cases) {
    it(`masque : ${input}`, () => {
      expect(masked(input)).toBe(expected)
    })
  }
})

describe('identifiants sans libellé (lot 9)', () => {
  it('masque une suite alphanumérique groupée', () => {
    expect(redact('Votre code : 7A2B 993 1145 à conserver').text).toBe('Votre code : [IDENTIFIANT MASQUÉ] à conserver')
  })
  it('masque 11 chiffres collés', () => {
    expect(types('12345678901')).toEqual(['identifiant'])
  })
  it('masque un identifiant alphanumérique sans espace', () => {
    expect(types('Référence interne AB1234567C')).toEqual(['identifiant'])
  })
  it('ne masque pas un identifiant trop court ou avec trop peu de chiffres', () => {
    expect(types('Code 1234567')).toEqual([])
    expect(types('Code ABCD1234')).toEqual([])
  })
  it('ne touche pas aux montants', () => {
    for (const t of ['Total 1 234,56 €', 'Somme : 12 345 678,90 €', 'Reste 12345678 euros', 'Montant 1.234.567,89 EUR']) {
      expect(redact(t).findings, t).toEqual([])
    }
  })
  it('ne touche pas aux dates ni aux années', () => {
    for (const t of ['avant le 03.03.2027', 'le 03/03/2027', 'le 1er février 2027', 'en 2026 2027', 'le 10 12 2026']) {
      expect(redact(t).findings, t).toEqual([])
    }
  })
  it('ne touche pas aux numéros d’articles de loi', () => {
    for (const t of ['article L. 262-46 du code', 'selon R.  123-4 du code', 'articles L 262 46', 'loi n° 2023-1234 du 5 mai']) {
      expect(redact(t).findings, t).toEqual([])
    }
  })
  it('laisse le code postal à la règle d’adresse', () => {
    expect(types('75002 Paris')).toEqual(['adresse'])
  })
})

describe('identifiants avec séparateurs internes', () => {
  it.each([
    ['Dossier suivi : 2023-456789-01 merci', 'Dossier suivi : [IDENTIFIANT MASQUÉ] merci'],
    ['Pièce AB/2024/00123 jointe', 'Pièce [IDENTIFIANT MASQUÉ] jointe'],
    ['Numéro 75.123.456.789 enregistré', 'Numéro [IDENTIFIANT MASQUÉ] enregistré'],
    ['Code X-12345-Y-6789.', 'Code [IDENTIFIANT MASQUÉ].'],
    ['Total 12345678', 'Total [IDENTIFIANT MASQUÉ]'],
  ])('masque %j', (input, expected) => {
    expect(redact(input).text).toBe(expected)
  })

  it.each([
    '03/03/2027', '2027-03-03', '03.03.2027', '03-03-27', '03/03/27', '2027/03/03',
    'à 12:30 et 12h30', '1.234,56 €', '12.345.678,90', 'L. 262-46', 'R.123-4', 'R.123-45-678', 'L.262-46-12',
    'loi n° 2023-1234', 'décret n° 2019-1234', 'article L. 262-46', 'Montant 1.234.567,89 EUR',
  ])('ne touche pas : %s', (t) => {
    expect(redact(t).findings, t).toEqual([])
  })

  it('un téléphone reste classé téléphone', () => {
    expect(types('01-23-45-67-89')).toEqual(['telephone'])
    expect(types('01.23.45.67.89')).toEqual(['telephone'])
  })
})

describe('faux positifs « Prénom Nom » (lot 9)', () => {
  for (const t of [
    'Service Contentieux',
    'Pôle Emploi',
    'Direction Régionale',
    'Objet Rappel',
    'Madame Monsieur',
    'Caisse Primaire',
    'Mairie de Paris',
    'Paris, le 5 mars 2027',
    'Les services de la Direction Générale vous répondent.',
  ]) {
    it(`ne masque pas : ${t}`, () => {
      expect(redact(t).text).toBe(t)
    })
  }
  it('masque en revanche une ligne destinataire au prénom connu', () => {
    expect(redact('Camille Exemple\nsuite').text).toBe('[NOM MASQUÉ]\nsuite')
  })
  it('masque une ligne destinataire dont le second mot est en capitales', () => {
    expect(redact('Zoltan KOVACS\nsuite').text).toBe('[NOM MASQUÉ]\nsuite')
  })
  it('ne masque pas une ligne « Mot Mot » sans prénom connu ni capitales', () => {
    expect(redact('Bureau Central\nsuite').text).toBe('Bureau Central\nsuite')
  })
})
