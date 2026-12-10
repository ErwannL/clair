/**
 * Courriers FICTIFS pour la démo et les tests.
 * Les noms, numéros et adresses sont inventés (« Camille Exemple », numéros en 0000…).
 * Toute ressemblance avec une personne réelle serait fortuite.
 */
import type { Categorie } from '../lib/explain/types'

export interface Fixture {
  id: string
  categorie: Exclude<Categorie, 'autre'>
  titre: string
  texte: string
  /** Valeurs attendues par les tests. */
  dateLimiteIso: string
  montant: number | null
  /** Éléments personnels (fictifs) qui ne doivent plus apparaître après redact(). */
  personal: string[]
}

export const FIXTURES: Fixture[] = [
  {
    id: 'caf',
    categorie: 'caf',
    titre: 'CAF : pièces justificatives manquantes',
    dateLimiteIso: '2027-01-15',
    montant: null,
    personal: ["Camille Exemple", "10 rue de l'Exemple", "00000 Exempleville", "0000000", "00 00 00 00 00"],
    texte: `Caisse d'allocations familiales de Exempleville
Paris, le 2 décembre 2026

Camille Exemple
10 rue de l'Exemple
00000 Exempleville

N° allocataire : 0000000
Téléphone : 00 00 00 00 00

Objet : pièces justificatives manquantes

Madame, Monsieur,

Nous examinons votre droit aux allocations logement (APL) et à la prime d'activité.
Votre dossier est incomplet. Il nous manque votre dernier avis de situation et un justificatif de domicile.

Merci de nous envoyer ces documents avant le 15 janvier 2027 depuis votre espace personnel sur caf.fr.
Sans ces pièces, le versement de vos allocations pourra être suspendu.

Cordialement,
La CAF`,
  },
  {
    id: 'impots',
    categorie: 'impots',
    titre: 'Impôts : avis de taxe foncière',
    dateLimiteIso: '2027-02-15',
    montant: 1234.56,
    personal: ["Camille Exemple", "10 rue de l'Exemple", "00000 Exempleville", "00 00 000 000 000"],
    texte: `Direction générale des Finances publiques - DGFiP
Service des impôts des particuliers de Exempleville

AVIS D'IMPÔT - TAXE FONCIÈRE 2026
Date d'établissement : 20/11/2026

Camille Exemple
10 rue de l'Exemple, 00000 Exempleville
Numéro fiscal : 00 00 000 000 000

Montant à payer : 1 234,56 €
Date limite de paiement : 15/02/2027

Vous pouvez payer sur impots.gouv.fr ou par prélèvement.
À défaut de paiement à cette date, une majoration de 10 % sera appliquée.
Vous pouvez présenter une réclamation avant le 31 décembre 2027.`,
  },
  {
    id: 'urssaf',
    categorie: 'urssaf',
    titre: 'URSSAF : cotisations à régler',
    dateLimiteIso: '2027-01-31',
    montant: 486.2,
    personal: ["Camille Exemple", "000 000 000 00000", "camille@exemple.invalid"],
    texte: `URSSAF Exemple-Région
Exempleville, le 5 décembre 2026

Camille Exemple - micro-entrepreneur
SIRET : 000 000 000 00000
Email : camille@exemple.invalid

Objet : appel de cotisations sociales, 4e trimestre 2026

Le montant des cotisations dues pour la période est de 486,20 €.
Merci de régler cette somme au plus tard le 31 janvier 2027 sur urssaf.fr.
En cas de retard, des majorations pourront s'appliquer.`,
  },
  {
    id: 'assurance',
    categorie: 'assurance',
    titre: 'Assurance : sinistre, pièces à fournir',
    dateLimiteIso: '2027-01-10',
    montant: 300,
    personal: ["Camille Exemple", "0000000000", "0000-0000"],
    texte: `Assurances Exemple Mutuelle
Exempleville, le 1er décembre 2026

Camille Exemple
Contrat n° 0000000000
Dossier sinistre n° 0000-0000

Objet : dégât des eaux du 20 novembre 2026

Madame, Monsieur,

Nous avons bien enregistré votre déclaration de sinistre.
Pour poursuivre l'étude de votre dossier, merci de nous transmettre un devis de réparation et trois photos des dégâts avant le 10 janvier 2027.
Une franchise de 300 € restera à votre charge.

Sans réponse de votre part, votre dossier ne pourra pas être traité.`,
  },
  {
    id: 'bail',
    categorie: 'bail',
    titre: 'Bail : loyer impayé, délai de 30 jours',
    dateLimiteIso: '2027-01-08',
    montant: 650,
    personal: ["Camille Exemple", "0000"],
    texte: `Agence Exemple Immobilier
Exempleville, le 9 décembre 2026

Camille Exemple, locataire
Lot n° 0000

Objet : retard de paiement de loyer

Madame, Monsieur,

Selon nos comptes, le loyer du mois de novembre 2026 n'a pas été réglé.
Le solde restant dû est de 650,00 €.
Nous vous demandons de régler cette somme dans un délai de 30 jours à compter de ce courrier.
À défaut, le propriétaire pourrait engager d'autres démarches prévues par le bail.

Votre dépôt de garantie reste inchangé.`,
  },
  {
    id: 'amende',
    categorie: 'amende',
    titre: 'Amende : avis de contravention',
    dateLimiteIso: '2027-01-20',
    montant: 68,
    personal: ["Camille Exemple", "AA-000-AA"],
    texte: `ANTAI - Agence nationale de traitement automatisé des infractions
AVIS DE CONTRAVENTION

Camille Exemple
Véhicule immatriculé AA-000-AA
Infraction constatée le 12 novembre 2026 : excès de vitesse inférieur à 20 km/h

Montant de l'amende forfaitaire : 68 €
Vous devez payer avant le 20 janvier 2027 sur amendes.gouv.fr.
Au-delà de 45 jours, l'amende forfaitaire sera majorée.
Vous pouvez contester cette contravention dans le même délai.`,
  },
]
